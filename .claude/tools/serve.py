#!/usr/bin/env python3
"""Local preview of the portfolio: python3 .claude/tools/serve.py [port]

Always serves this repository, wherever it is checked out. Unlike
`python3 -m http.server` it answers Range requests, which Safari needs to
play video, and tells the browser not to cache, so a reload shows the edit.
"""
import os
import re
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8150


class Handler(SimpleHTTPRequestHandler):
    left = None  # bytes still to send for a Range request

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    def send_head(self):
        self.left = None
        want = re.fullmatch(r"bytes=(\d*)-(\d*)", self.headers.get("Range", ""))
        path = self.translate_path(self.path)
        if not want or not any(want.groups()) or not os.path.isfile(path):
            return super().send_head()
        size = os.path.getsize(path)
        first, last = want.groups()
        if first:
            start, end = int(first), min(int(last or size - 1), size - 1)
        else:
            start, end = max(size - int(last), 0), size - 1
        if start > end:
            self.send_response(416)
            self.send_header("Content-Range", f"bytes */{size}")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None
        self.left = end - start + 1
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(self.left))
        self.end_headers()
        f = open(path, "rb")
        f.seek(start)
        return f

    def copyfile(self, source, outputfile):
        try:
            if self.left is None:
                return super().copyfile(source, outputfile)
            while self.left > 0:
                chunk = source.read(min(self.left, 65536))
                if not chunk:
                    break
                outputfile.write(chunk)
                self.left -= len(chunk)
        except (BrokenPipeError, ConnectionResetError):
            pass  # the browser stopped loading a video


if __name__ == "__main__":
    print(f"Portfolio: http://localhost:{PORT}/", flush=True)
    try:
        ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
    except KeyboardInterrupt:
        pass
