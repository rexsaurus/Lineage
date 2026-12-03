#!/usr/bin/env python3
"""Lineage Explorer: a local console for the prompt index, the skills and your family data.

Run from the repo root:  python3 serve.py  [--port 8787] [--no-open]
Serves only on 127.0.0.1. Standard library only.

Every POST (and every /api/ request) must come from this console: the Host and Origin must be this server,
the body JSON, and the request must carry the per-process token the console's page was served with.
"""
import argparse
import hmac
import json
import mimetypes
import os
import re
import secrets
import shutil
import signal
import subprocess
import sys
import threading
import time
import urllib.parse
import webbrowser
from concurrent.futures import ThreadPoolExecutor
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SKILLS = ROOT / ".claude" / "skills"
RUNS = ROOT / "data" / "runs"
CUSTOM = ROOT / "prompts" / "custom.json"
CONFIG_DIR = Path(os.path.expanduser(os.environ.get("LX_CONFIG_DIR") or "~/.config/lineage-explorer"))
PUBLIC = {"/prompts/": ROOT / "prompts", "/data/": ROOT / "data", "/docs/": ROOT / "docs", "/.claude/skills/": SKILLS}

TOKEN = secrets.token_urlsafe(32)
PORT = 8787
SKILL_ID = re.compile(r"^[a-z0-9-]{1,60}$")
RUN_NAME = re.compile(r"^\d{8}-\d{6}-[a-z0-9-]{1,60}\.log$")
MAX_BODY = 2_000_000
custom_lock = threading.Lock()
run_lock = threading.Lock()
RUN = {"proc": None, "name": None, "id": None, "stopped": False}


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


def read_custom():
    try:
        c = json.loads(CUSTOM.read_text())
        return c if isinstance(c, dict) else {}
    except (OSError, ValueError):
        return {}


def write_custom(c):
    CUSTOM.write_text(json.dumps(c, indent=2, ensure_ascii=False) + "\n")


def git(*args, timeout=10):
    """Run git in the repo (argv list, never a shell). Returns (returncode, stdout)."""
    if not shutil.which("git"):
        return 1, ""
    try:
        p = subprocess.run(["git", "-C", str(ROOT), *args], capture_output=True, text=True, timeout=timeout)
        return p.returncode, p.stdout
    except (OSError, subprocess.TimeoutExpired):
        return 1, ""


def in_git_repo():
    return git("rev-parse", "--is-inside-work-tree")[0] == 0


def skill_path(sid):
    """The SKILL.md for an id, or None if the id is invalid or would leave .claude/skills/."""
    if not isinstance(sid, str) or not SKILL_ID.match(sid):
        return None
    p = SKILLS / sid / "SKILL.md"
    if p.parent.exists() and not inside(p.parent.resolve(), SKILLS.resolve()):
        return None
    return p


def valid_frontmatter(text):
    if not text.startswith("---\n"):
        return False
    end = text.find("\n---", 4)
    if end < 0:
        return False
    head = text[4:end]
    return bool(re.search(r"^name:\s*\S", head, re.M) and re.search(r"^description:\s*\S", head, re.M))


def yaml_value(s):
    s = " ".join(str(s).split())
    return json.dumps(s, ensure_ascii=False) if (": " in s or " #" in s or s[:1] in "\"'{[&*!|>%@`-?,") else s


# ---------- connections (existence and exit codes only; never a secret) ----------
def cli_ok(argv, timeout):
    if not shutil.which(argv[0]):
        return "not connected", f"{argv[0]} is not installed"
    try:
        p = subprocess.run(argv, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=timeout)
        return ("connected", f"{' '.join(argv)} succeeded") if p.returncode == 0 else ("not connected", f"{' '.join(argv)} says you're not signed in")
    except subprocess.TimeoutExpired:
        return "unknown", f"{' '.join(argv)} took too long"
    except OSError:
        return "unknown", f"couldn't run {argv[0]}"


def file_ok(name, what, missing=None):
    if (CONFIG_DIR / name).is_file():
        return "connected", f"{what} found in ~/.config/lineage-explorer/"
    return "not connected", missing or f"no {what} in ~/.config/lineage-explorer/ yet"


CHECKS = {
    "google-cloud": lambda: file_ok("credentials.json", "OAuth client (credentials.json)"),
    "drive": lambda: file_ok("drive-token.json", "Drive sign-in (drive-token.json)"),
    "gmail": lambda: file_ok("gmail-token.json", "Gmail sign-in (gmail-token.json)",
                             "no gmail-token.json yet (a Gmail MCP server in Claude Code works too, but isn't visible here)"),
    "google-photos": lambda: ("unknown", "optional: a Takeout export needs no connection"),
    "github": lambda: cli_ok(["gh", "auth", "status"], 6),
    "vercel": lambda: cli_ok(["vercel", "whoami"], 8),
    "claude": lambda: ("connected", "claude is on your PATH") if shutil.which("claude") else ("not connected", "claude isn't on your PATH"),
}


def connection_status(only=None):
    ids = [only] if only in CHECKS else list(CHECKS)
    with ThreadPoolExecutor(max_workers=len(ids)) as ex:
        results = dict(zip(ids, ex.map(lambda i: CHECKS[i](), ids)))
    return {i: {"status": s, "detail": d} for i, (s, d) in results.items()}


# ---------- runs: only ever `claude -p <prompt> --permission-mode acceptEdits`, one at a time ----------
# Claude streams JSON events (--output-format stream-json); pump() turns each into a readable log line as it
# arrives, so the page shows the run live instead of all at once at the end.
def describe(event):
    kind = event.get("type")
    if kind == "assistant":
        out = []
        for block in (event.get("message") or {}).get("content") or []:
            if block.get("type") == "text" and block.get("text", "").strip():
                out.append(block["text"].strip())
            elif block.get("type") == "tool_use":
                arg = block.get("input") or {}
                hint = arg.get("file_path") or arg.get("path") or arg.get("pattern") or arg.get("url") or arg.get("command") or arg.get("description") or ""
                out.append(f"→ {block.get('name')}" + (f": {str(hint)[:160]}" if hint else ""))
        return "\n".join(out)
    if kind == "result":
        cost = event.get("total_cost_usd")
        tail = f" (${cost:.2f})" if isinstance(cost, (int, float)) else ""
        return f"\n— Done{tail}. —"
    return ""


def pump(proc, path):
    with open(path, "a", encoding="utf-8") as log:
        for raw in proc.stdout:
            line = raw.decode("utf-8", "replace").rstrip("\n")
            try:
                text = describe(json.loads(line))
            except ValueError:
                text = line  # not JSON: write it as it came
            if text:
                log.write(text + "\n")
                log.flush()

def run_state():
    proc = RUN["proc"]
    return {"name": RUN["name"], "id": RUN["id"], "running": bool(proc and proc.poll() is None)}


def start_run(prompt, rid):
    claude = shutil.which("claude")
    if not claude:
        return 424, {"error": "claude isn't installed", "install": "https://docs.claude.com/en/docs/claude-code/setup"}
    with run_lock:
        if RUN["proc"] and RUN["proc"].poll() is None:
            return 409, {"error": "Another run is still going. Stop it first.", "name": RUN["name"]}
        RUNS.mkdir(parents=True, exist_ok=True)
        name = f"{time.strftime('%Y%m%d-%H%M%S')}-{rid}.log"
        log = open(RUNS / name, "w", encoding="utf-8")
        log.write(f"Started {time.strftime('%Y-%m-%d %H:%M:%S')}: claude -p <prompt> --permission-mode acceptEdits\n\n")
        log.flush()
        kw = {"start_new_session": True} if os.name == "posix" else {}
        try:
            proc = subprocess.Popen([claude, "-p", prompt, "--permission-mode", "acceptEdits",
                                     "--output-format", "stream-json", "--verbose"], cwd=str(ROOT),
                                    stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, **kw)
        except OSError:
            log.write("Couldn't start claude.\n")
            log.close()
            return 500, {"error": "Couldn't start claude"}
        log.close()
        threading.Thread(target=pump, args=(proc, RUNS / name), daemon=True).start()
        RUN.update(proc=proc, name=name, id=rid, stopped=False)
        return 200, {"ok": True, "name": name}


def stop_run(name=None):
    with run_lock:
        proc = RUN["proc"]
        if not proc or proc.poll() is not None or (name and name != RUN["name"]):
            return 200, {"ok": True, "running": False}
        try:
            if os.name == "posix":
                os.killpg(proc.pid, signal.SIGTERM)
            else:
                proc.terminate()
            proc.wait(timeout=5)
        except (OSError, subprocess.TimeoutExpired):
            proc.kill()
        RUN["stopped"] = True
        with open(RUNS / RUN["name"], "a", encoding="utf-8") as log:
            log.write("\n[Stopped by you]\n")
        return 200, {"ok": True, "running": False}


def deployed_link():
    """The public address from data/deploy.json (Step 9), if there is one."""
    try:
        url = json.loads((ROOT / "data" / "deploy.json").read_text(encoding="utf-8")).get("url", "")
    except (OSError, ValueError, AttributeError):
        return ""
    if not re.match(r"^https://[\w.-]+(/[\w./-]*)?$", url or ""):
        return ""
    return f'<p>It is also published at <a href="{url}">{url}</a>.</p>'


SITE_PLACEHOLDER = """<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>My Lineage</title>
<link rel="icon" href="/logo.svg" type="image/svg+xml">
<style>body{margin:0;background:#F7F3EC;color:#1C1A17;font:17px/1.6 'Public Sans',system-ui,sans-serif}
main{max-width:640px;margin:12vh auto;padding:0 20px}h1{font:600 34px/1.2 Fraunces,Georgia,serif;margin:0 0 12px}
a{color:#C96F4A}code{background:#fff;border:1px solid #E0D9CC;border-radius:6px;padding:1px 6px}</style></head>
<body><main><h1>Your Lineage site isn't built yet</h1>
<p>This tab is your family's Lineage site, hosted locally at <code>http://localhost:8787/site/</code>. It appears here
as soon as there is a site in <code>data/site/</code>.</p>
<p>To build it, run <a href="/#/steps/deploy">Step 9</a> in the console. Its first part builds the site from everything
in <code>data/</code> (the tree, the Familypedia pages, the gallery, the book and the updates), and you can stop there
if you only want it on this computer.</p>{deployed}
<p><a href="/#/steps">Back to the console</a></p></main></body></html>"""


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT / "web"), **kw)

    def log_message(self, fmt, *args):
        pass

    # ----- helpers -----
    def send_json(self, obj, status=200):
        data = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def deny(self, why="Forbidden"):
        self.send_json({"error": why}, 403)

    def allowed_hosts(self):
        return {f"localhost:{PORT}", f"127.0.0.1:{PORT}"}

    def host_ok(self):
        """Refuse requests addressed to any other host name (stops DNS-rebinding pages)."""
        return (self.headers.get("Host") or "") in self.allowed_hosts()

    def token_ok(self):
        return hmac.compare_digest((self.headers.get("X-LX-Token") or "").encode(), TOKEN.encode())

    def origin_ok(self):
        origins = {f"http://{h}" for h in self.allowed_hosts()}
        origin = self.headers.get("Origin")
        if origin is not None:
            return origin in origins
        ref = self.headers.get("Referer") or ""
        return any(ref == o or ref.startswith(o + "/") for o in origins)

    def read_json(self, limit=MAX_BODY):
        ctype = (self.headers.get("Content-Type") or "").split(";")[0].strip().lower()
        if ctype != "application/json":
            return None, (415, "Expected Content-Type: application/json")
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            return None, (400, "Bad Content-Length")
        if length > limit:
            return None, (413, "Too large")
        try:
            body = json.loads(self.rfile.read(length) or b"{}")
        except ValueError:
            return None, (400, "Expected a JSON object")
        if not isinstance(body, dict):
            return None, (400, "Expected a JSON object")
        return body, None

    def send_file(self, path: Path):
        if path.is_dir():
            # A folder answers with the list of its files, so the console can show "12 files".
            files = sorted(str(p.relative_to(path)) for p in path.rglob("*") if p.is_file() and not p.name.startswith("."))
            return self.send_json({"files": files})
        if not path.is_file():
            self.send_error(404)
            return
        ctype = mimetypes.guess_type(str(path))[0] or "application/octet-stream"
        if path.suffix == ".md":
            ctype = "text/plain; charset=utf-8"
        data = path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(data)

    def send_index(self):
        html = (ROOT / "web" / "index.html").read_text(encoding="utf-8")
        html = html.replace('<meta name="lx-token" content="">', f'<meta name="lx-token" content="{TOKEN}">')
        data = html.encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        self.wfile.write(data)

    def send_site(self, route):
        """Your Lineage site, hosted locally: data/site/ (built by Step 9) at /site/."""
        if route == "/site":
            self.send_response(301)
            self.send_header("Location", "/site/")
            self.end_headers()
            return
        base = (ROOT / "data" / "site").resolve()
        if not (base / "index.html").is_file():
            return self.send_html(SITE_PLACEHOLDER.replace("{deployed}", deployed_link()))
        target = (base / route[len("/site/"):]).resolve()
        if not inside(target, base):
            self.send_error(403)
            return
        if target.is_dir():
            target = target / "index.html"
        return self.send_file(target)

    def send_html(self, html):
        data = html.encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    # ----- POST -----
    def do_POST(self):
        route = urllib.parse.urlparse(self.path).path
        if not (self.host_ok() and self.origin_ok() and self.token_ok()):
            return self.deny("This request didn't come from the Lineage Explorer console.")
        limits = {"/api/run": 200_000, "/api/skill": 300_000, "/api/skill/new": 300_000}
        body, err = self.read_json(limits.get(route, MAX_BODY))
        if err:
            return self.send_json({"error": err[1]}, err[0])
        handler = {
            "/api/custom": self.post_custom, "/api/skill": self.post_skill, "/api/skill/reset": self.post_skill_reset,
            "/api/skill/new": self.post_skill_new, "/api/skill/delete": self.post_skill_delete,
            "/api/run": self.post_run, "/api/run/stop": self.post_run_stop,
        }.get(route)
        if not handler:
            return self.send_json({"error": "Not found"}, 404)
        handler(body)

    def post_custom(self, body):
        """The user's own prompt edits and additions, in prompts/custom.json. Custom skills are kept as they are."""
        edits, added = body.get("edits") or {}, body.get("added") or {}
        if not isinstance(edits, dict) or not isinstance(added, dict):
            return self.send_json({"error": "edits and added must be objects"}, 400)
        with custom_lock:
            c = read_custom()
            c.update(edits=edits, added=added)
            write_custom(c)
        self.send_json({"ok": True})

    def post_skill(self, body):
        sid, text = body.get("id"), body.get("text")
        p = skill_path(sid)
        if not p or not p.is_file():
            return self.send_json({"error": "No such skill"}, 404)
        if not isinstance(text, str):
            return self.send_json({"error": "text must be a string"}, 400)
        text = text.replace("\r\n", "\n")
        if not valid_frontmatter(text):
            return self.send_json({"error": "Keep the frontmatter at the top: ---, name: …, description: …, ---"}, 400)
        p.write_text(text if text.endswith("\n") else text + "\n", encoding="utf-8")
        self.send_json({"ok": True})

    def post_skill_reset(self, body):
        p = skill_path(body.get("id"))
        if not p or not p.is_file():
            return self.send_json({"error": "No such skill"}, 404)
        code, text = git("show", f"HEAD:./.claude/skills/{body['id']}/SKILL.md")
        if code != 0 or not text:
            return self.send_json({"error": "No original in git for this skill"}, 404)
        p.write_text(text, encoding="utf-8")
        self.send_json({"ok": True, "text": text})

    def post_skill_new(self, body):
        name = " ".join(str(body.get("name") or "").split())
        desc = " ".join(str(body.get("description") or "").split())
        instr = str(body.get("instructions") or "").replace("\r\n", "\n").strip()
        sid = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:50].strip("-")
        if not sid or not desc or not instr:
            return self.send_json({"error": "Give it a name, a description and instructions."}, 400)
        p = skill_path(sid)
        try:
            builtin = json.loads((ROOT / "prompts" / "skills.json").read_text()).get("skills", [])
        except (OSError, ValueError):
            builtin = []
        if not p or p.parent.exists() or any(s.get("id") == sid for s in builtin):
            return self.send_json({"error": f"A skill called {sid} already exists."}, 409)
        p.parent.mkdir(parents=True)
        p.write_text(f"---\nname: {sid}\ndescription: {yaml_value(desc)}\n---\n\n# {name}\n\n{instr}\n", encoding="utf-8")
        with custom_lock:
            c = read_custom()
            c["skills"] = [s for s in c.get("skills", []) if s.get("id") != sid] + [{
                "id": sid, "name": name, "summary": desc, "when": desc, "inputs": [],
                "trigger": f"Use the {sid} skill.", "steps": []}]
            write_custom(c)
        self.send_json({"ok": True, "id": sid})

    def post_skill_delete(self, body):
        sid = body.get("id")
        with custom_lock:
            c = read_custom()
            if not any(s.get("id") == sid for s in c.get("skills", [])):
                return self.send_json({"error": "Only your own skills can be deleted."}, 403)
            p = skill_path(sid)
            if p and p.parent.exists() and not p.parent.is_symlink():
                shutil.rmtree(p.parent)
            c["skills"] = [s for s in c["skills"] if s.get("id") != sid]
            write_custom(c)
        self.send_json({"ok": True})

    def post_run(self, body):
        prompt, rid = body.get("prompt"), str(body.get("id") or "run")
        if not isinstance(prompt, str) or not prompt.strip():
            return self.send_json({"error": "Nothing to run"}, 400)
        if not SKILL_ID.match(rid):
            rid = "run"
        status, obj = start_run(prompt, rid)
        self.send_json(obj, status)

    def post_run_stop(self, body):
        status, obj = stop_run(body.get("name"))
        self.send_json(obj, status)

    # ----- GET -----
    def get_api(self, route, query):
        if not self.token_ok():
            return self.deny("This request didn't come from the Lineage Explorer console.")
        if route == "/api/status":
            return self.send_json({"claude": bool(shutil.which("claude")), "git": in_git_repo(), "run": run_state()})
        if route == "/api/skills":
            git_ok = in_git_repo()
            tracked = set(git("ls-tree", "-r", "--name-only", "HEAD", ".claude/skills")[1].split()) if git_ok else set()
            changed = set(git("diff", "--name-only", "--relative", "HEAD", "--", ".claude/skills")[1].split()) if git_ok else set()
            out = {}
            if SKILLS.is_dir():
                for d in sorted(SKILLS.iterdir()):
                    rel = f".claude/skills/{d.name}/SKILL.md"
                    if SKILL_ID.match(d.name) and (d / "SKILL.md").is_file():
                        out[d.name] = {"in_git": rel in tracked, "edited": rel in changed}
            return self.send_json({"git": git_ok, "skills": out})
        if route == "/api/connections/status":
            return self.send_json(connection_status(query.get("id", [None])[0]))
        if route.startswith("/api/runs/"):
            name = route[len("/api/runs/"):]
            if not RUN_NAME.match(name) or not (RUNS / name).is_file():
                return self.send_json({"error": "No such run"}, 404)
            text = (RUNS / name).read_text(encoding="utf-8", errors="replace")
            st = run_state()
            done = not (st["running"] and st["name"] == name)
            return self.send_json({"name": name, "log": text[-200_000:], "done": done,
                                   "stopped": RUN["stopped"] and RUN["name"] == name})
        return self.send_json({"error": "Not found"}, 404)

    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        route = urllib.parse.unquote(url.path)
        if not self.host_ok():
            return self.deny("Open the console at http://localhost:%d" % PORT)
        if route.startswith("/api/"):
            return self.get_api(route, urllib.parse.parse_qs(url.query))
        if route in ("/", "/index.html"):
            return self.send_index()
        if route == "/files":
            raw = urllib.parse.parse_qs(url.query).get("path", [""])[0]
            target = Path(os.path.expanduser(raw)).resolve()
            data_dir = (ROOT / "data").resolve()
            if inside(target, data_dir) or any(inside(target, r) for r in material_roots()):
                return self.send_file(target)
            self.send_error(403, "Add this folder to material_folders in config.json to open its files here.")
            return
        if route == "/site" or route.startswith("/site/"):
            return self.send_site(route)
        for prefix, base in PUBLIC.items():
            if route.startswith(prefix):
                target = (base / route[len(prefix):]).resolve()
                if inside(target, base.resolve()):
                    return self.send_file(target)
                self.send_error(403)
                return
        return super().do_GET()


def main():
    global PORT
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8787)
    ap.add_argument("--no-open", action="store_true")
    args = ap.parse_args()
    PORT = args.port
    (ROOT / "data").mkdir(exist_ok=True)
    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    server.daemon_threads = True
    url = f"http://localhost:{args.port}"
    print(f"Lineage Explorer running at {url}  (Ctrl+C to stop)")
    sys.stdout.flush()
    if not args.no_open:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        stop_run()


if __name__ == "__main__":
    main()
