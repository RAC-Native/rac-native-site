#!/usr/bin/env python3
"""Checks every link and file of index.html as a logged-out visitor.

check-links.py              the links shown before the release (js/config.js on false)
check-links.py --released   also the ones that appear on release day: run it before turning the switch on
"""
import pathlib, re, sys, urllib.request

root = pathlib.Path(__file__).resolve().parent.parent
html = (root / "index.html").read_text()
urls = set(re.findall(r'(?<!-)\bhref="(https://[^"]+)"', html))
if "--released" in sys.argv:
    urls |= set(re.findall(r'data-href="([^"]+)"', html))
    urls |= set(re.findall(r'<code[^>]*>curl -fsSL (\S+)', html))
bad = 0
for u in sorted(urls):
    if u.startswith("https://rac-native.github.io/"):
        continue  # this site itself
    try:
        with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "link-check"}), timeout=20) as r:
            state = f"{r.status} {r.url if r.url != u else ''}"
    except Exception as e:
        state, bad = f"FAILED {e}", bad + 1
    print(state.strip(), u, sep="  ")
files = set(re.findall(r'(?<![-\w])(?:src|href)="((?:img|js|css|fonts)/[^"]+)"', html))
files |= {p for s in re.findall(r'srcset="([^"]+)"', html) for p in re.findall(r'(img/\S+)', s)}
for f in sorted(files):
    if not (root / f).is_file():
        print("MISSING", f); bad += 1
ids = set(re.findall(r'\bid="([^"]+)"', html))
for a in re.findall(r'href="#([^"]+)"', html):
    if a not in ids:
        print("NO SUCH ANCHOR", a); bad += 1
sys.exit(1 if bad else 0)
