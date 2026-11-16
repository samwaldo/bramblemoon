"""List or download a public Google Drive folder, the way Quaternius shares its older packs.

    python3 tools/drive_fetch.py <folder id> <output dir> --list
    python3 tools/drive_fetch.py <folder id> <output dir> [--only obj,mtl,txt,jpg]

The folder id is the last part of the pack's Drive address. Listing walks Drive's embedded folder
view and needs no account; add --ids to print each file's id beside its name.

Downloading without an account is usually refused from the cloud sandbox ("too many users have
viewed or downloaded this file"). When that happens, list with --ids and fetch the files one at a
time through the Google Drive connector (download_file_content with the file id), which uses
Sam's sign-in and saves each file to disk. Keep downloads in assets/incoming/, never in main.
"""
import html
import os
import re
import subprocess
import sys

UA = "Mozilla/5.0"
ENTRY = re.compile(
    r'<div class="flip-entry" id="entry-([^"]+)".*?<a href="([^"]+)".*?flip-entry-title">([^<]*)<',
    re.S,
)


def curl(args):
    return subprocess.run(["curl", "-sS", "-L", "-A", UA, "--retry", "3"] + args,
                          capture_output=True)


def listing(folder):
    out = curl(["https://drive.google.com/embeddedfolderview?id=%s" % folder]).stdout
    text = out.decode("utf8", "ignore")
    for m in ENTRY.finditer(text):
        yield m.group(1), "/folders/" in m.group(2), html.unescape(m.group(3))


def safe(name):
    return re.sub(r"[^A-Za-z0-9._ -]", "_", name).strip(". ") or "unnamed"


def walk(folder, rel, only, files):
    for fid, is_dir, name in listing(folder):
        name = safe(name)
        if is_dir:
            walk(fid, os.path.join(rel, name), only, files)
        elif not only or name.rsplit(".", 1)[-1].lower() in only:
            files.append((fid, os.path.join(rel, name)))


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    folder, out = args[0], args[1]
    only = None
    for i, a in enumerate(sys.argv):
        if a == "--only":
            only = set(sys.argv[i + 1].lower().split(","))
    files = []
    walk(folder, "", only, files)
    print("%d files" % len(files))
    if "--list" in sys.argv:
        for fid, p in files:
            print(" ", (fid + " ") if "--ids" in sys.argv else "", p, sep="")
        return
    total = 0
    for fid, rel in files:
        dest = os.path.join(out, rel)
        os.makedirs(os.path.dirname(dest) or ".", exist_ok=True)
        if os.path.exists(dest) and os.path.getsize(dest) > 0:
            total += os.path.getsize(dest)
            continue
        r = curl(["-o", dest,
                  "https://drive.usercontent.google.com/download?id=%s&export=download&confirm=t" % fid])
        size = os.path.getsize(dest) if os.path.exists(dest) else 0
        if r.returncode or size == 0:
            print("  FAILED", rel, r.stderr.decode()[:120])
            continue
        with open(dest, "rb") as f:
            head = f.read(64)
        if head.lstrip().lower().startswith(b"<!doctype html") and not rel.lower().endswith(".html"):
            print("  GOT A WEB PAGE INSTEAD OF", rel)
            os.remove(dest)
            continue
        total += size
    print("saved to %s, %.1f MB" % (out, total / 1e6))


main()
