#!/usr/bin/env python3
"""Print a copy of a QX profile with only mapped img-url options changed."""
import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MAP = json.loads((ROOT / "map.json").read_text(encoding="utf-8"))
OPTION = re.compile(r"(?P<prefix>,[ \t]*img-url[ \t]*=[ \t]*)[^,\r\n]*", re.I)
TAG = re.compile(r",[ \t]*tag[ \t]*=[ \t]*([^,\r\n]+)", re.I)
STATIC_NAMES = {"static", "available", "round-robin", "ssid", "dest-hash", "url-latency-benchmark"}


def apply(source, base):
    section = None
    hits = {key: set() for key in ("policy", "filter_remote")}
    output = []
    for full in source.splitlines(keepends=True):
        line = full.rstrip("\r\n")
        tail = full[len(line):]
        body = line.strip(" \t\ufeff")
        if re.fullmatch(r"\[[a-z_]+\]", body, re.I):
            section = body[1:-1].lower()
        elif body and body[0] not in "#;" and section in hits:
            name = None
            if section == "policy":
                kind, sep, rest = body.partition("=")
                if sep and kind.strip().lower() in STATIC_NAMES:
                    name = rest.split(",", 1)[0].strip()
            elif body.startswith(("https://", "http://")):
                match = TAG.search(body)
                if match:
                    name = match.group(1).strip()
            ident = MAP[section].get(name)
            if ident:
                hits[section].add(name)
                replacement = f"{base}/{ident}.png"
                options = list(OPTION.finditer(line))
                if len(options) > 1:
                    raise ValueError(f"{section}: 同一列重複宣告 img-url（{name}）")
                if options:
                    opt = options[0]
                    value_start = opt.end("prefix")
                    value_end = len(line[: opt.end()].rstrip(" \t"))
                    line = line[:value_start] + replacement + line[max(value_start, value_end):]
                else:
                    end = len(line.rstrip(" \t"))
                    line = line[:end] + ", img-url=" + replacement + line[end:]
        output.append(line + tail)
    return "".join(output), hits


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("profile", type=Path)
    parser.add_argument("--base-url", required=True, help="Public GitHub Raw HTTPS directory containing the PNGs")
    args = parser.parse_args()
    base = args.base_url.rstrip("/")
    if not re.fullmatch(r"https://raw\.githubusercontent\.com/[A-Za-z0-9_./-]+", base):
        parser.error("--base-url must be a GitHub Raw HTTPS directory (without query or fragment)")
    try:
        output, hits = apply(args.profile.read_bytes().decode("utf-8"), base)
        if not any(hits.values()):
            parser.error("沒有找到可套用的策略組或遠端規則")
    except (OSError, ValueError) as err:
        parser.error(str(err))
    sys.stdout.buffer.write(output.encode("utf-8"))
    print(f"圖示對照：{len(hits['policy'])} 個策略組、{len(hits['filter_remote'])} 個遠端標籤", file=sys.stderr)


if __name__ == "__main__":
    main()
