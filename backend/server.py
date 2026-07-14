#!/usr/bin/env python3
"""Druckzentrum – a CUPS-backed print center for Linux.

Pure standard-library HTTP server: serves the static frontend from ``web/``
and a small JSON API backed by CUPS (``cups_ipp``) and SANE (``scan``).
No third-party Python packages are required.
"""

from __future__ import annotations

import json
import os
import re
import sys
import tempfile
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import config          # noqa: E402
import cups_ipp        # noqa: E402
import scan            # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB_DIR = os.path.join(ROOT, "web")

_MIME = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".ico": "image/x-icon",
    ".json": "application/json; charset=utf-8",
    ".pdf": "application/pdf",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".tiff": "image/tiff",
}
_MAX_UPLOAD = 200 * 1024 * 1024  # 200 MB


class Handler(BaseHTTPRequestHandler):
    server_version = "Druckzentrum/1.0"
    protocol_version = "HTTP/1.1"

    # ---- helpers -------------------------------------------------------- #
    def _send_json(self, obj, status=200):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _send_bytes(self, data: bytes, ctype: str, status=200, extra=None):
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(data)

    def _read_body(self, limit=_MAX_UPLOAD) -> bytes:
        length = int(self.headers.get("Content-Length", 0) or 0)
        if length <= 0:
            return b""
        if length > limit:
            raise ValueError("Upload too large")
        return self.rfile.read(length)

    def _read_json(self) -> dict:
        try:
            return json.loads(self._read_body(2 * 1024 * 1024) or b"{}")
        except ValueError:
            return {}

    def log_message(self, fmt, *args):  # quieter console
        if "--verbose" in sys.argv:
            super().log_message(fmt, *args)

    # ---- routing -------------------------------------------------------- #
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        try:
            if path.startswith("/api/"):
                return self._api_get(path, urllib.parse.parse_qs(parsed.query))
            return self._static(path)
        except BrokenPipeError:
            pass
        except Exception as exc:  # noqa: BLE001
            self._send_json({"error": str(exc)}, 500)

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        try:
            self._api_post(parsed.path, urllib.parse.parse_qs(parsed.query))
        except BrokenPipeError:
            pass
        except Exception as exc:  # noqa: BLE001
            self._send_json({"error": str(exc)}, 500)

    # ---- static files --------------------------------------------------- #
    def _static(self, path):
        if path in ("/", ""):
            path = "/index.html"
        rel = os.path.normpath(path).lstrip("/")
        full = os.path.join(WEB_DIR, rel)
        if not full.startswith(WEB_DIR) or not os.path.isfile(full):
            return self._send_bytes(b"Not found", "text/plain; charset=utf-8", 404)
        with open(full, "rb") as fh:
            data = fh.read()
        ext = os.path.splitext(full)[1].lower()
        if os.path.basename(full) == "index.html":
            # Inline the current state so the first paint already has live data
            # (no flash of the "CUPS unreachable" placeholder).
            try:
                inline = ("<script>window.__DZ_STATE__=" +
                          json.dumps(self._state()) + ";</script>\n  ")
                data = data.replace(b'<script src="/app.js"></script>',
                                    (inline + '<script src="/app.js"></script>').encode("utf-8"))
            except Exception:
                pass
        self._send_bytes(data, _MIME.get(ext, "application/octet-stream"))

    # ---- API: GET ------------------------------------------------------- #
    def _api_get(self, path, qs):
        if path == "/api/state":
            return self._send_json(self._state())
        if path == "/api/printers":
            return self._send_json({"printers": cups_ipp.list_printers()})
        if path == "/api/jobs":
            return self._send_json({"jobs": cups_ipp.list_jobs()})
        if path == "/api/discover":
            return self._send_json({"devices": cups_ipp.discover_devices()})
        if path == "/api/settings":
            return self._send_json({"settings": config.load()})
        if path == "/api/scan/devices":
            return self._send_json({"devices": scan.list_devices()})
        if path == "/api/scan/status":
            return self._send_json(scan.status())
        m = re.match(r"^/api/scan/file/(.+)$", path)
        if m:
            name = urllib.parse.unquote(m.group(1))
            full = scan.path_for(name)
            if not full:
                return self._send_json({"error": "File not found"}, 404)
            with open(full, "rb") as fh:
                data = fh.read()
            ext = os.path.splitext(full)[1].lower()
            disp = f'inline; filename="{os.path.basename(full)}"'
            return self._send_bytes(data, _MIME.get(ext, "application/octet-stream"),
                                    extra={"Content-Disposition": disp})
        return self._send_json({"error": "unknown endpoint"}, 404)

    def _state(self):
        return {
            "printers": cups_ipp.list_printers(),
            "jobs": cups_ipp.list_jobs(),
            "defaultPrinter": cups_ipp.get_default_printer(),
            "settings": config.load(),
            "scan": {"available": scan.available(), "devices": scan.list_devices()},
            "server": {
                "cupsRunning": cups_ipp.cups_running(),
                "host": cups_ipp.CUPS_HOST,
                "canManage": cups_ipp.have("lpadmin"),
            },
        }

    # ---- API: POST ------------------------------------------------------ #
    def _api_post(self, path, qs):
        if path == "/api/print":
            return self._do_print(qs)

        m = re.match(r"^/api/jobs/(\d+)/(cancel|hold|release)$", path)
        if m:
            jid, action = int(m.group(1)), m.group(2)
            fn = {"cancel": cups_ipp.cancel_job, "hold": cups_ipp.hold_job,
                  "release": cups_ipp.release_job}[action]
            ok, err = fn(jid)
            return self._send_json({"ok": ok, "error": err}, 200 if ok else 400)

        if path == "/api/jobs/clear-completed":
            ok, err = cups_ipp.clear_completed()
            return self._send_json({"ok": ok, "error": err})

        m = re.match(r"^/api/printers/([^/]+)/(default|enable|disable)$", path)
        if m:
            name = urllib.parse.unquote(m.group(1))
            action = m.group(2)
            if action == "default":
                ok, err = cups_ipp.set_default_printer(name)
            else:
                ok, err = cups_ipp.set_printer_enabled(name, action == "enable")
            return self._send_json({"ok": ok, "error": err}, 200 if ok else 400)

        if path == "/api/printers/add":
            body = self._read_json()
            ok, res = cups_ipp.add_printer(
                body.get("name", ""), body.get("uri", ""),
                info=body.get("info", ""), location=body.get("location", ""))
            return self._send_json(
                {"ok": ok, "name": res if ok else None, "error": "" if ok else res},
                200 if ok else 400)

        if path == "/api/settings":
            return self._send_json({"settings": config.save(self._read_json())})

        if path == "/api/scan/start":
            body = self._read_json()
            ok, err = scan.start(
                device=body.get("device") or None,
                resolution=body.get("resolution", 300),
                fmt=body.get("format", "png"),
                source=body.get("source") or None)
            return self._send_json({"ok": ok, "error": err}, 200 if ok else 400)

        if path == "/api/scan/reset":
            scan.reset()
            return self._send_json({"ok": True})

        return self._send_json({"error": "unknown endpoint"}, 404)

    def _do_print(self, qs):
        def q(name, default=""):
            v = qs.get(name)
            return v[0] if v else default
        printer = q("printer")
        if not printer:
            return self._send_json({"ok": False, "error": "No printer selected"}, 400)
        filename = urllib.parse.unquote(q("filename", "Dokument"))
        try:
            data = self._read_body()
        except ValueError as exc:
            return self._send_json({"ok": False, "error": str(exc)}, 413)
        if not data:
            return self._send_json({"ok": False, "error": "No file received"}, 400)
        suffix = os.path.splitext(filename)[1] or ".bin"
        fd, tmp = tempfile.mkstemp(suffix=suffix, prefix="dz_")
        try:
            with os.fdopen(fd, "wb") as fh:
                fh.write(data)
            job_id, err = cups_ipp.print_file(
                tmp, printer=printer,
                copies=int(q("copies", "1") or 1),
                orientation=q("orientation", "portrait"),
                color=q("color", "color"),
                sides=q("sides", "single"),
                paper=q("paper", "A4"),
                title=filename)
        finally:
            try:
                os.unlink(tmp)
            except OSError:
                pass
        if err:
            return self._send_json({"ok": False, "error": err}, 400)
        return self._send_json({"ok": True, "jobId": job_id})


def main():
    host = os.environ.get("DZ_HOST", "127.0.0.1")
    port = int(os.environ.get("DZ_PORT", "8091"))
    for arg in sys.argv[1:]:
        if arg.startswith("--port="):
            port = int(arg.split("=", 1)[1])
        elif arg.startswith("--host="):
            host = arg.split("=", 1)[1]
    httpd = ThreadingHTTPServer((host, port), Handler)
    url = f"http://{host}:{port}"
    print(f"Druckzentrum running at {url}")
    print("Press Ctrl+C to stop")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
        httpd.server_close()


if __name__ == "__main__":
    main()
