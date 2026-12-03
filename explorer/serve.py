#!/usr/bin/env python3
"""Lineage Explorer: a local console for the prompt index and your family data.

Run from the repo root:  python3 serve.py  [--port 8787] [--no-open]
Serves only on 127.0.0.1. Standard library only.
"""
import argparse
import json
import mimetypes
import os
import urllib.parse
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PUBLIC = {"/prompts/": ROOT / "prompts", "/data/": ROOT / "data", "/docs/": ROOT / "docs"}


def material_roots():
    """Folders whose files the console may open (the Sources tab's local links)."""
    cfg = ROOT / "config.json"
    roots = []
    if cfg.exists():
        try:
            roots = json.loads(cfg.read_text()).get("material_folders", [])
        except ValueError:
            pass
    return [Path(os.path.expanduser(r)).resolve() for r in roots]


def inside(path: Path, base: Path) -> bool:
    try:
        path.relative_to(base)
        return True
    except ValueError:
        return False


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT / "web"), **kw)

    def log_message(self, fmt, *args):
        pass

    def send_file(self, path: Path):
        if path.is_dir():
            # A folder answers with the list of its files, so the console can show "12 files".
            files = sorted(str(p.relative_to(path)) for p in path.rglob("*") if p.is_file() and not p.name.startswith("."))
            data = json.dumps({"files": files}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)
            return
        if not path.is_file():
            self.send_error(404)
            return
        ctype = mimetypes.guess_type(str(path))[0] or "application/octet-stream"
        data = path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        """Save the user's own prompt edits and additions to prompts/custom.json (local only)."""
        if urllib.parse.urlparse(self.path).path != "/api/custom":
            self.send_error(404)
            return
        length = int(self.headers.get("Content-Length") or 0)
        if length > 2_000_000:
            self.send_error(413)
            return
        try:
            body = json.loads(self.rfile.read(length) or b"{}")
            if not isinstance(body, dict):
                raise ValueError
        except ValueError:
            self.send_error(400, "Expected a JSON object")
            return
        custom = {"edits": body.get("edits") or {}, "added": body.get("added") or {}}
        (ROOT / "prompts" / "custom.json").write_text(json.dumps(custom, indent=2, ensure_ascii=False) + "\n")
        data = b'{"ok": true}'
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        route = urllib.parse.unquote(url.path)
        if route == "/files":
            raw = urllib.parse.parse_qs(url.query).get("path", [""])[0]
            target = Path(os.path.expanduser(raw)).resolve()
            data_dir = (ROOT / "data").resolve()
            if inside(target, data_dir) or any(inside(target, r) for r in material_roots()):
                return self.send_file(target)
            self.send_error(403, "Add this folder to material_folders in config.json to open its files here.")
            return
        for prefix, base in PUBLIC.items():
            if route.startswith(prefix):
                target = (base / route[len(prefix):]).resolve()
                if inside(target, base.resolve()):
                    return self.send_file(target)
                self.send_error(403)
                return
        return super().do_GET()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8787)
    ap.add_argument("--no-open", action="store_true")
    args = ap.parse_args()
    (ROOT / "data").mkdir(exist_ok=True)
    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    url = f"http://localhost:{args.port}"
    print(f"Lineage Explorer running at {url}  (Ctrl+C to stop)")
    if not args.no_open:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
