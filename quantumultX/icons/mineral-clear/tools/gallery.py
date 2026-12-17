#!/usr/bin/env python3
"""Generate an importable Quantumult X gallery from the Mineral Clear source map."""
import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GALLERY = ROOT / "gallery.json"
RAW = "https://raw.githubusercontent.com/braver-braver/QxRuleSet"


def render(ref="main"):
    """Return the canonical gallery JSON; release exports may pin a full SHA."""
    if not re.fullmatch(r"main|[a-f0-9]{40}", ref):
        raise ValueError("ref must be main or a full lowercase commit SHA")
    mapping = json.loads((ROOT / "map.json").read_text(encoding="utf-8"))
    icons = []
    for ident, metadata in mapping["icons"].items():
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", ident):
            raise ValueError(f"invalid icon id: {ident}")
        if not (ROOT / "png" / f"{ident}.png").is_file():
            raise ValueError(f"missing PNG: {ident}")
        icons.append({
            "name": metadata["label"],
            "url": f"{RAW}/{ref}/quantumultX/icons/mineral-clear/png/{ident}.png",
        })
    if len({icon["name"] for icon in icons}) != len(icons):
        raise ValueError("gallery names must be unique")
    gallery = {
        "name": "QxRuleSet · Mineral Clear",
        "description": "QxRuleSet 原創彩色圖標 · 透明底 · macOS / iOS",
        "icons": icons,
    }
    return json.dumps(gallery, ensure_ascii=False, indent=2) + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--check", action="store_true")
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--stdout", action="store_true")
    parser.add_argument("--ref", default="main", help="main or a full commit SHA")
    args = parser.parse_args()
    if (args.check or args.write) and args.ref != "main":
        parser.error("pinned exports use --stdout; the checked-in gallery follows main")
    data = render(args.ref)
    if args.check:
        if not GALLERY.is_file() or GALLERY.read_bytes() != data.encode("utf-8"):
            parser.exit(1, "gallery.json is stale; run gallery.py --write\n")
    elif args.write:
        GALLERY.write_bytes(data.encode("utf-8"))
    else:
        print(data, end="")


if __name__ == "__main__":
    main()
