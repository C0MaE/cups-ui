"""SANE scanning for Druckzentrum via the ``scanimage`` CLI.

A single scan runs at a time in a background thread; the frontend polls
``status()`` for live progress and, when finished, downloads the file.
"""

from __future__ import annotations

import os
import re
import shutil
import subprocess
import threading
import time

_XDG_DATA = os.environ.get("XDG_DATA_HOME") or os.path.expanduser("~/.local/share")
SCAN_DIR = os.path.join(_XDG_DATA, "druckzentrum", "scans")

_PROGRESS_RE = re.compile(rb"([0-9]+(?:\.[0-9]+)?)%")

_lock = threading.Lock()
_state = {
    "status": "idle",   # idle | scanning | done | error
    "progress": 0,
    "file": None,        # basename of the produced file
    "error": None,
    "startedAt": 0,
}


def available() -> bool:
    return shutil.which("scanimage") is not None


def list_devices() -> list[dict]:
    if not available():
        return []
    try:
        res = subprocess.run(["scanimage", "-L"], capture_output=True, timeout=25)
    except Exception:
        return []
    devices = []
    for line in res.stdout.decode("utf-8", "replace").splitlines():
        # device `net:1.2.3.4:foo' is a HP ...
        m = re.match(r"device `([^']+)' is a (.+)", line.strip())
        if m:
            devices.append({"id": m.group(1), "name": m.group(2)})
    return devices


def status() -> dict:
    with _lock:
        return dict(_state)


def _set(**kw):
    with _lock:
        _state.update(kw)


def start(*, device: str | None, resolution: int, fmt: str, source: str | None) -> tuple[bool, str]:
    with _lock:
        if _state["status"] == "scanning":
            return False, "A scan is already running"
    if not available():
        return False, "scanimage (SANE) not available"
    fmt = (fmt or "png").lower()
    thread = threading.Thread(
        target=_worker, kwargs={
            "device": device, "resolution": int(resolution or 300),
            "fmt": fmt, "source": source,
        }, daemon=True)
    _set(status="scanning", progress=0, file=None, error=None,
         startedAt=int(time.time()))
    thread.start()
    return True, ""


def reset():
    _set(status="idle", progress=0, file=None, error=None)


def path_for(name: str) -> str | None:
    safe = os.path.basename(name)
    full = os.path.join(SCAN_DIR, safe)
    return full if os.path.isfile(full) else None


def _worker(*, device, resolution, fmt, source):
    os.makedirs(SCAN_DIR, exist_ok=True)
    stamp = time.strftime("%Y%m%d-%H%M%S")
    want_pdf = fmt == "pdf"
    raw_fmt = "png" if want_pdf else fmt
    raw_name = f"scan_{stamp}.{raw_fmt}"
    raw_path = os.path.join(SCAN_DIR, raw_name)

    cmd = ["scanimage", "--progress", f"--format={raw_fmt}",
           "--resolution", str(resolution)]
    if device:
        cmd += ["-d", device]
    if source:
        cmd += ["--source", source]

    try:
        with open(raw_path, "wb") as out:
            proc = subprocess.Popen(cmd, stdout=out, stderr=subprocess.PIPE)
            for line in iter(proc.stderr.readline, b""):
                m = _PROGRESS_RE.search(line)
                if m:
                    try:
                        _set(progress=int(float(m.group(1))))
                    except ValueError:
                        pass
            proc.wait(timeout=300)
    except Exception as exc:  # noqa: BLE001
        _set(status="error", error=str(exc))
        return

    if proc.returncode != 0 or not os.path.getsize(raw_path):
        err = ""
        try:
            err = proc.stderr.read().decode("utf-8", "replace")  # type: ignore
        except Exception:
            pass
        _set(status="error",
             error=err.strip() or "Scan failed (no device / no original?)")
        _cleanup(raw_path)
        return

    final_name = raw_name
    if want_pdf:
        pdf_name = f"scan_{stamp}.pdf"
        pdf_path = os.path.join(SCAN_DIR, pdf_name)
        if _to_pdf(raw_path, pdf_path):
            _cleanup(raw_path)
            final_name = pdf_name
        # else: keep the PNG and report that instead

    _set(status="done", progress=100, file=final_name)


def _to_pdf(src: str, dst: str) -> bool:
    if shutil.which("img2pdf"):
        r = subprocess.run(["img2pdf", src, "-o", dst], capture_output=True)
        if r.returncode == 0:
            return True
    for conv in ("magick", "convert"):
        if shutil.which(conv):
            base = [conv] if conv == "magick" else []
            r = subprocess.run([conv, *base[1:], src, dst], capture_output=True)
            if r.returncode == 0 and os.path.isfile(dst):
                return True
    return False


def _cleanup(path: str):
    try:
        os.unlink(path)
    except OSError:
        pass
