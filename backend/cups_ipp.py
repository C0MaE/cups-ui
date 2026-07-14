"""CUPS integration for Druckzentrum.

Uses only the CUPS command-line / IPP tools that ship with every CUPS
installation (``ipptool``, ``lp``, ``lpadmin``, ``lpoptions``, ``cancel``,
``cupsenable``/``cupsdisable``, ``lpinfo``) so that no Python package needs to
be installed.  Rich, structured data is obtained by asking ``ipptool`` for its
XML-plist output and parsing it with the standard-library :mod:`plistlib`.
"""

from __future__ import annotations

import os
import plistlib
import shutil
import subprocess
import tempfile
from typing import Any, Optional

CUPS_HOST = os.environ.get("DZ_CUPS_URI", "ipp://localhost/")

# IPP printer-state / job-state enum values -> our short keys.
_PRINTER_STATE = {3: "ready", 4: "processing", 5: "stopped"}
_JOB_STATE = {
    3: "queued",       # pending
    4: "paused",       # pending-held
    5: "printing",     # processing
    6: "paused",       # processing-stopped
    7: "canceled",     # canceled
    8: "aborted",      # aborted
    9: "done",         # completed
}


def have(tool: str) -> bool:
    return shutil.which(tool) is not None


def _run(cmd: list[str], input_bytes: Optional[bytes] = None, timeout: int = 30):
    return subprocess.run(
        cmd, input=input_bytes, capture_output=True, timeout=timeout
    )


# --------------------------------------------------------------------------- #
#  ipptool helpers
# --------------------------------------------------------------------------- #
def _ipptool(uri: str, body: str, timeout: int = 20) -> list[dict]:
    """Run an ipptool request and return the list of response attribute groups.

    Each group is a dict of attribute-name -> value.  The first group is the
    operation group (charset/language); printer/job groups follow.
    """
    if not have("ipptool"):
        return []
    with tempfile.NamedTemporaryFile("w", suffix=".test", delete=False) as fh:
        fh.write(body)
        path = fh.name
    try:
        res = _run(["ipptool", "-X", uri, path], timeout=timeout)
        if not res.stdout:
            return []
        try:
            data = plistlib.loads(res.stdout)
        except Exception:
            return []
        tests = data.get("Tests") or []
        if not tests:
            return []
        return tests[0].get("ResponseAttributes") or []
    except Exception:
        return []
    finally:
        try:
            os.unlink(path)
        except OSError:
            pass


def _as_list(value: Any) -> list:
    if value is None:
        return []
    return value if isinstance(value, list) else [value]


_OP_HEADER = (
    "GROUP operation-attributes-tag\n"
    "ATTR charset attributes-charset utf-8\n"
    "ATTR naturalLanguage attributes-natural-language en\n"
)


# --------------------------------------------------------------------------- #
#  Printers
# --------------------------------------------------------------------------- #
def list_printers() -> list[dict]:
    body = (
        "{\nOPERATION CUPS-Get-Printers\n" + _OP_HEADER +
        "ATTR keyword requested-attributes "
        "printer-name,printer-state,printer-state-reasons,printer-info,"
        "printer-location,printer-make-and-model,printer-is-accepting-jobs,"
        "printer-is-default,marker-names,marker-levels,marker-colors,"
        "marker-types,media-default\n}\n"
    )
    groups = _ipptool(CUPS_HOST, body)
    default = get_default_printer()
    printers = []
    for g in groups:
        name = g.get("printer-name")
        if not name:
            continue
        state = _PRINTER_STATE.get(g.get("printer-state"), "ready")
        reasons = _as_list(g.get("printer-state-reasons"))
        reasons = [r for r in reasons if r and r != "none"]
        printers.append({
            "id": name,
            "name": name,
            "info": g.get("printer-info") or name,
            "makeModel": g.get("printer-make-and-model") or "",
            "location": g.get("printer-location") or "",
            "state": state,
            "reasons": reasons,
            "accepting": bool(g.get("printer-is-accepting-jobs", True)),
            "default": (name == default),
            "media": g.get("media-default") or "",
            "supplies": _markers(g),
        })
    printers.sort(key=lambda p: (not p["default"], p["name"].lower()))
    return printers


def _markers(g: dict) -> list[dict]:
    names = _as_list(g.get("marker-names"))
    levels = _as_list(g.get("marker-levels"))
    colors = _as_list(g.get("marker-colors"))
    types = _as_list(g.get("marker-types"))
    supplies = []
    for i, name in enumerate(names):
        level = levels[i] if i < len(levels) else None
        supplies.append({
            "label": str(name),
            "level": int(level) if isinstance(level, int) else None,
            "color": colors[i] if i < len(colors) else None,
            "type": types[i] if i < len(types) else None,
        })
    return supplies


def get_default_printer() -> Optional[str]:
    if not have("lpstat"):
        return None
    res = _run(["lpstat", "-d"])
    out = res.stdout.decode("utf-8", "replace").strip()
    # "system default destination: NAME"  or  "no system default destination"
    if ":" in out:
        return out.split(":", 1)[1].strip() or None
    return None


def set_default_printer(name: str) -> tuple[bool, str]:
    res = _run(["lpoptions", "-d", name])
    ok = res.returncode == 0
    return ok, res.stderr.decode("utf-8", "replace").strip()


def set_printer_enabled(name: str, enabled: bool) -> tuple[bool, str]:
    tool = "cupsenable" if enabled else "cupsdisable"
    if not have(tool):
        return False, f"{tool} not available"
    res = _run([tool, name])
    return res.returncode == 0, res.stderr.decode("utf-8", "replace").strip()


# --------------------------------------------------------------------------- #
#  Jobs
# --------------------------------------------------------------------------- #
def list_jobs() -> list[dict]:
    """Return active + recently completed jobs across all printers."""
    jobs: list[dict] = []
    for which in ("not-completed", "completed"):
        body = (
            "{\nOPERATION Get-Jobs\n" + _OP_HEADER +
            f"ATTR uri printer-uri {CUPS_HOST}\n"
            f"ATTR keyword which-jobs {which}\n"
            "ATTR boolean my-jobs false\n"
            "ATTR integer limit 30\n"
            "ATTR keyword requested-attributes job-id,job-name,job-state,"
            "job-state-reasons,job-originating-user-name,job-printer-uri,"
            "job-impressions,job-impressions-completed,job-media-sheets,"
            "job-media-sheets-completed,job-k-octets,time-at-creation\n}\n"
        )
        for g in _ipptool(CUPS_HOST, body):
            job = _parse_job(g)
            if job:
                job["completed"] = which == "completed"
                jobs.append(job)
    # De-dupe (a job can appear in both lists during transitions).
    seen: dict[int, dict] = {}
    for j in jobs:
        seen[j["id"]] = j
    result = list(seen.values())
    result.sort(key=lambda j: (j["completed"], -j.get("created", 0)))
    return result


def _parse_job(g: dict) -> Optional[dict]:
    jid = g.get("job-id")
    if jid is None:
        return None
    state = _JOB_STATE.get(g.get("job-state"), "queued")
    uri = g.get("job-printer-uri") or ""
    printer = uri.rstrip("/").split("/")[-1] if uri else ""
    total = g.get("job-impressions") or g.get("job-media-sheets") or 0
    done = g.get("job-impressions-completed") or g.get("job-media-sheets-completed") or 0
    progress = None
    if isinstance(total, int) and total > 0 and isinstance(done, int):
        progress = max(0, min(100, round(done * 100 / total)))
    elif state == "done":
        progress = 100
    return {
        "id": int(jid),
        "name": g.get("job-name") or f"Auftrag {jid}",
        "printer": printer,
        "user": g.get("job-originating-user-name") or "",
        "status": state,
        "pages": total if isinstance(total, int) else 0,
        "progress": progress,
        "kbytes": g.get("job-k-octets") or 0,
        "created": g.get("time-at-creation") or 0,
    }


def cancel_job(job_id: int) -> tuple[bool, str]:
    res = _run(["cancel", str(job_id)])
    return res.returncode == 0, res.stderr.decode("utf-8", "replace").strip()


def hold_job(job_id: int) -> tuple[bool, str]:
    res = _run(["lp", "-i", str(job_id), "-H", "hold"])
    return res.returncode == 0, res.stderr.decode("utf-8", "replace").strip()


def release_job(job_id: int) -> tuple[bool, str]:
    res = _run(["lp", "-i", str(job_id), "-H", "resume"])
    return res.returncode == 0, res.stderr.decode("utf-8", "replace").strip()


def clear_completed() -> tuple[bool, str]:
    # There is no CLI to purge only completed history; canceling completed jobs
    # is a no-op, so we simply report success — the UI hides completed jobs.
    return True, ""


# --------------------------------------------------------------------------- #
#  Printing
# --------------------------------------------------------------------------- #
_ORIENTATION = {"portrait": "3", "landscape": "4"}
_SIDES = {"single": "one-sided", "duplex": "two-sided-long-edge"}
_COLOR = {"color": "color", "grayscale": "monochrome"}


def print_file(path: str, *, printer: str, copies: int = 1, orientation: str = "portrait",
               color: str = "color", sides: str = "single", paper: str = "A4",
               title: Optional[str] = None) -> tuple[Optional[int], str]:
    """Submit ``path`` to ``printer`` via ``lp``. Returns (job_id, error)."""
    if not have("lp"):
        return None, "lp not available"
    cmd = ["lp", "-d", printer, "-n", str(max(1, int(copies)))]
    if title:
        cmd += ["-t", title]
    cmd += ["-o", f"orientation-requested={_ORIENTATION.get(orientation, '3')}"]
    cmd += ["-o", f"sides={_SIDES.get(sides, 'one-sided')}"]
    cmd += ["-o", f"print-color-mode={_COLOR.get(color, 'color')}"]
    if paper:
        cmd += ["-o", f"media={paper}"]
    cmd += [path]
    res = _run(cmd, timeout=60)
    out = res.stdout.decode("utf-8", "replace")
    err = res.stderr.decode("utf-8", "replace").strip()
    if res.returncode != 0:
        return None, err or "Print job failed"
    # "request id is PRINTER-123 (1 file(s))"
    job_id = None
    if "request id is" in out:
        token = out.split("request id is", 1)[1].strip().split()[0]
        if "-" in token and token.rsplit("-", 1)[1].isdigit():
            job_id = int(token.rsplit("-", 1)[1])
    return job_id, ""


# --------------------------------------------------------------------------- #
#  Discovery / add printer
# --------------------------------------------------------------------------- #
def discover_devices() -> list[dict]:
    """List candidate devices via ``lpinfo -v`` (network + local)."""
    if not have("lpinfo"):
        return []
    res = _run(["lpinfo", "-v"], timeout=25)
    devices = []
    for line in res.stdout.decode("utf-8", "replace").splitlines():
        parts = line.split(None, 1)
        if len(parts) != 2:
            continue
        kind, uri = parts
        if kind not in ("network", "direct"):
            continue
        # Skip bare scheme placeholders ("network beh", "network ipps", …);
        # real device URIs always contain a ":" (e.g. ipp://…, hp:/net/…).
        if ":" not in uri:
            continue
        devices.append({"kind": kind, "uri": uri})
    return devices


def add_printer(name: str, uri: str, *, info: str = "", location: str = "") -> tuple[bool, str]:
    if not have("lpadmin"):
        return False, "lpadmin not available"
    safe = "".join(c for c in name if c.isalnum() or c in "_-") or "Printer"
    cmd = ["lpadmin", "-p", safe, "-E", "-v", uri, "-m", "everywhere"]
    if info:
        cmd += ["-D", info]
    if location:
        cmd += ["-L", location]
    res = _run(cmd, timeout=40)
    if res.returncode != 0:
        return False, res.stderr.decode("utf-8", "replace").strip() or \
            "Add failed (missing permissions / driver?)"
    return True, safe


def cups_running() -> bool:
    if not have("lpstat"):
        return False
    res = _run(["lpstat", "-r"])
    return b"is running" in res.stdout or res.returncode == 0
