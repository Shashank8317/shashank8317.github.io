"""Synthetic workload with a controlled 1,000-request window."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path

FAULT = Path("/tmp/lab-failures")


def response(path, failed, release):
    path = path.partition("?")[0]
    if path == "/healthz":
        return 200, "ready"
    if path == "/version":
        return 200, release
    if path == "/metrics":
        return 200, (f"# TYPE lab_window_requests gauge\nlab_window_requests 1000\n"
                     f"# TYPE lab_window_errors gauge\nlab_window_errors {failed}")
    if path == "/sample":
        return (503, "simulated failure") if failed else (200, "ok")
    return 404, "unknown route"


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        try:
            failed = int(FAULT.read_text())
        except (FileNotFoundError, ValueError):
            failed = 0
        code, text = response(self.path, failed, os.environ.get("RELEASE", "v1"))
        body = (text + "\n").encode()
        self.send_response(code)
        self.send_header("Content-Type", "text/plain; version=0.0.4; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 8080), Handler).serve_forever()
