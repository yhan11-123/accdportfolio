#!/usr/bin/env python3
"""Check the site's own files: python3 .claude/tools/check.py

Lists links and images that point at a missing file (exit code 1), then
files over 5 MB and files that no page seems to use. "Unused" is a hint: a
name put together in JavaScript is not seen, so look before deleting.
"""
import os
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[2]
BIG = 5_000_000
EXT = r"\.(?:html|css|js|json|webp|png|jpe?g|gif|svg|mp4|vtt|otf|ttf|wav|pdf)"
# An attribute or url() is certainly a path. A quoted name in a script may not be.
SURE = re.compile(r"""(?:href|src|srcset|poster|data-[\w-]+)\s*=\s*(?:"([^"]+)"|'([^']+)')|url\(\s*["']?([^"')]+)""", re.I)
MAYBE = re.compile(rf"""["'`]([^"'`<>\n]+?{EXT})(?:\?[^"'`]*)?["'`]""", re.I)
SKIP = re.compile(r"(?:[a-z][a-z0-9+.-]*:|//|#)", re.I)

files = {f for f in subprocess.check_output(
    ["git", "-C", str(ROOT), "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    text=True).split("\0") if f and (ROOT / f).is_file()}
used, missing = set(), set()


def resolve(page, ref):
    ref = unquote(re.split(r"[?#]", ref.strip())[0])
    if ref.startswith("/"):
        tries = [ref.lstrip("/")]
    else:
        tries = [os.path.join(os.path.dirname(page), ref)]
        if page.endswith(".js"):  # paths in a script are relative to the page
            tries.append(ref)
    for t in map(os.path.normpath, tries):
        for hit in (t, os.path.normpath(os.path.join(t, "index.html"))):
            if hit in files:
                return hit
    return None


for page in sorted(files):
    # wellchosen-app/js is the exported app build, with its own loader
    if not page.endswith((".html", ".css", ".js")) or page.startswith(("wellchosen-app/js/", ".claude/")):
        continue
    text = (ROOT / page).read_text(errors="ignore")
    for m in SURE.finditer(text):
        raw = next(g for g in m.groups() if g)
        parts = [p.split()[0] for p in raw.split(",") if p.split()] if m.group(0).lower().startswith("srcset") else [raw]
        for ref in parts:
            if SKIP.match(ref):
                continue
            hit = resolve(page, ref)
            if hit:
                used.add(hit)
            elif re.search(EXT + r"$", re.split(r"[?#]", ref)[0], re.I) and "${" not in ref:
                missing.add((page, ref))
    for m in MAYBE.finditer(text):
        hit = None if SKIP.match(m.group(1)) else resolve(page, m.group(1))
        if hit:
            used.add(hit)

print(f"Missing files: {len(missing)}")
for page, ref in sorted(missing):
    print(f"  {page} -> {ref}")

def listing(title, names):
    names = sorted(names, key=lambda f: -(ROOT / f).stat().st_size)
    print(f"\n{title}: {len(names)}, {sum((ROOT / f).stat().st_size for f in names) / 1e6:.1f} MB")
    for f in names:
        print(f"  {(ROOT / f).stat().st_size / 1e6:6.2f} MB  {f}")

listing("Over 5 MB", [f for f in files if (ROOT / f).stat().st_size > BIG])
listing("Maybe unused", [f for f in files - used if not f.endswith(".DS_Store") and f.startswith(("assets/", "css/", "js/", "playground/"))])
sys.exit(bool(missing))
