#!/usr/bin/env python3
"""Study check.

- Each case-studies/<slug>/study.json validates against SCHEMA.json.
- slug matches the folder name; the stub's <title> ends with " · Vardaan Gupta" and is 60 characters or fewer.
- data/studies.json has an entry per study folder, with matching slug, status,
  number, title, role, take and headline. Live entries must have a folder.
- A live study has a headline and at least one finding. A coming-soon study carries no results.
- A sample study (made-up numbers, dev only) is noindex.
- Figure, story and chart paths exist, and story steps only show series the chart defines.
- Every sql / python / notebook / evidence / image path exists.

Needs jsonschema (dev only): .venv/bin/python tools/check_studies.py
"""
import json
import html
import re
import sys
from pathlib import Path

try:
    from jsonschema import Draft202012Validator
except ImportError:
    sys.exit("jsonschema is missing. Run: python3 -m venv .venv && .venv/bin/pip install jsonschema, "
             "then .venv/bin/python tools/check_studies.py")

ROOT = Path(__file__).resolve().parent.parent
CARD_FIELDS = ("slug", "status", "number", "title", "role", "take", "headline", "tag")


def main():
    errors = []
    schema = json.loads((ROOT / "SCHEMA.json").read_text(encoding="utf-8"))
    validator = Draft202012Validator(schema)
    index = json.loads((ROOT / "data" / "studies.json").read_text(encoding="utf-8"))
    cards = {c["slug"]: c for c in index}

    numbers = [c["number"] for c in index]
    if len(numbers) != len(set(numbers)):
        errors.append("data/studies.json: duplicate study numbers")

    folders = sorted(p.parent for p in (ROOT / "case-studies").glob("*/study.json"))
    for folder in folders:
        rel = folder.relative_to(ROOT)
        d = json.loads((folder / "study.json").read_text(encoding="utf-8"))

        for e in sorted(validator.iter_errors(d), key=lambda e: list(e.path)):
            where = "/".join(str(p) for p in e.path) or "(root)"
            errors.append(f"{rel}/study.json {where}: {e.message}")

        if d.get("slug") != folder.name:
            errors.append(f"{rel}/study.json: slug {d.get('slug')!r} does not match the folder name")

        stub = folder / "index.html"
        if not stub.exists():
            errors.append(f"{rel}: index.html stub is missing")
        else:
            m = re.search(r"<title>(.*?)</title>", stub.read_text(encoding="utf-8"), re.S)
            t = html.unescape(m.group(1).strip()) if m else ""
            if not t.endswith(" · Vardaan Gupta") or len(t) > 60:
                errors.append(f"{rel}/index.html: <title> must end with \" · Vardaan Gupta\" and be 60 characters or fewer")

        card = cards.get(folder.name)
        is_hidden_noindex = stub.exists() and 'name="robots" content="noindex"' in stub.read_text(encoding="utf-8")
        if not card and not is_hidden_noindex:
            errors.append(f"data/studies.json: no entry for {folder.name}")
        elif card:
            for k in CARD_FIELDS:
                if card.get(k) != d.get(k):
                    errors.append(f"data/studies.json {folder.name}.{k}: {card.get(k)!r} != study.json {d.get(k)!r}")

        if d.get("status") == "live":
            if not d.get("headline"):
                errors.append(f"{rel}: live study has no headline")
            if not d.get("findings"):
                errors.append(f"{rel}: live study has no findings")
        if d.get("status") == "coming-soon" and (d.get("findings") or d.get("figures") or d.get("story")):
            errors.append(f"{rel}: coming-soon study must not carry results (figures, story or findings)")
        if d.get("status") == "sample" and 'name="robots" content="noindex"' not in (folder / "index.html").read_text(encoding="utf-8"):
            errors.append(f"{rel}/index.html: sample study page must be noindex")

        paths = [x["file"] for x in d.get("sql", []) + d.get("python", [])]
        paths += [x["notebook"] for x in d.get("python", []) if x.get("notebook")]
        paths += [f["evidence"] for f in d.get("findings", [])]
        paths += [f["evidence"] for f in d.get("figures", [])]
        paths += [s["evidence"] for s in d.get("story", [])]
        if d.get("chart"):
            paths.append(d["chart"]["file"])
        keys = {s["key"] for s in d.get("chart", {}).get("series", [])}
        for s in d.get("story", []):
            for k in s["show"]:
                if k not in keys:
                    errors.append(f"{rel}: story step shows unknown series {k!r}")
        dash = d.get("dashboards") or {}
        if dash.get("tableau"):
            paths.append(dash["tableau"]["mobileImage"])
        if dash.get("powerbi"):
            pb = dash["powerbi"]
            if pb.get("mobileImage"):
                paths.append(pb["mobileImage"])
            if pb.get("screenshots"):
                paths += pb["screenshots"]
            if pb.get("file"):
                paths.append(pb["file"])
        for p in paths:
            if not (folder / p).exists():
                errors.append(f"{rel}: {p} does not exist")

    folder_names = {f.name for f in folders}
    for slug, card in cards.items():
        if card.get("status") == "live" and slug not in folder_names:
            errors.append(f"data/studies.json: {slug} is live but case-studies/{slug}/ does not exist")

    if errors:
        print(f"Study check failed: {len(errors)} problem(s)")
        for e in errors:
            print(f"  {e}")
        sys.exit(1)
    print(f"Study check passed: {len(folders)} study folder(s), {len(index)} card(s).")


if __name__ == "__main__":
    main()
