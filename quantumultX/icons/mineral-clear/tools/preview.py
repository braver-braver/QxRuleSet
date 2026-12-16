#!/usr/bin/env python3
"""Render a 2x Retina showcase preview.png for Mineral Clear via Chrome CDP."""
import base64
import html
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TOOLS = ROOT / "tools"


def data_uri(png_path: Path) -> str:
    b64 = base64.b64encode(png_path.read_bytes()).decode("ascii")
    return f"data:image/png;base64,{b64}"


def main():
    icons = json.loads((ROOT / "map.json").read_text(encoding="utf-8"))["icons"]
    cards = []
    for ident, meta in icons.items():
        uri = data_uri(ROOT / "png" / f"{ident}.png")
        label = html.escape(meta["label"])
        cards.append(
            f'<div class="card"><img src="{uri}" width="46" height="46" alt="{label}">'
            f'<div class="label">{label}</div></div>'
        )

    sample_ids = ["global", "ai-safe", "claude", "apple", "bilibili", "tw-health", "tw-latency", "adblock"]
    light_strip = "".join(
        f'<div class="mini"><img src="{data_uri(ROOT / "png" / f"{i}.png")}" width="24" height="24"><span>{html.escape(icons[i]["label"])}</span></div>'
        for i in sample_ids
    )
    dark_strip = "".join(
        f'<div class="mini dark"><img src="{data_uri(ROOT / "png" / f"{i}.png")}" width="24" height="24"><span>{html.escape(icons[i]["label"])}</span></div>'
        for i in sample_ids
    )

    doc = f"""<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{
    width: 1020px;
    height: 820px;
    background: #14171D;
    color: #F4EFE4;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", sans-serif;
    padding: 32px 36px 28px;
    overflow: hidden;
  }}
  .eyebrow {{
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    letter-spacing: 0.16em;
    color: #5AC8FA;
    font-weight: 600;
    margin-bottom: 6px;
  }}
  .head-row {{
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding-bottom: 16px;
    border-bottom: 1px solid rgba(244, 239, 228, 0.12);
    margin-bottom: 20px;
  }}
  h1 {{
    font-size: 36px;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #FAF6ED;
  }}
  .subtitle {{
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11.5px;
    letter-spacing: 0.08em;
    color: #9FA6B4;
  }}
  .grid {{
    display: grid;
    grid-template-columns: repeat(10, 1fr);
    gap: 10px;
    margin-bottom: 20px;
  }}
  .card {{
    background: #1B2029;
    border: 1px solid rgba(255, 255, 255, 0.07);
    border-radius: 12px;
    padding: 11px 4px 8px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 7px;
  }}
  .card img {{
    width: 46px;
    height: 46px;
    display: block;
  }}
  .label {{
    font-size: 9.5px;
    font-weight: 500;
    color: #D9D5CC;
    text-align: center;
    white-space: nowrap;
  }}
  .strips {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }}
  .strip {{
    border-radius: 14px;
    padding: 14px 16px 16px;
  }}
  .strip.light {{
    background: #FFFFFF;
    color: #1C1C1E;
    border: 1px solid #DFDDD6;
  }}
  .strip.dark {{
    background: #1C1C1E;
    color: #F2F2F7;
    border: 1px solid rgba(255, 255, 255, 0.08);
  }}
  .strip-title {{
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.12em;
    opacity: 0.65;
    margin-bottom: 12px;
  }}
  .strip-row {{
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 10px 8px;
  }}
  .mini {{
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 10.5px;
    font-weight: 500;
    white-space: nowrap;
  }}
  .mini img {{
    width: 24px;
    height: 24px;
    flex-shrink: 0;
  }}
</style>
</head>
<body>
  <div class="eyebrow">QX / ICON LIBRARY · 03</div>
  <div class="head-row">
    <h1>Mineral Clear</h1>
    <div class="subtitle">IOS 12 FRAMELESS TRANSPARENT  ·  50 ICONS  ·  128PX RGBA</div>
  </div>
  <div class="grid">
    {"".join(cards)}
  </div>
  <div class="strips">
    <div class="strip light">
      <div class="strip-title">LIGHT UI / 24 PX</div>
      <div class="strip-row">{light_strip}</div>
    </div>
    <div class="strip dark">
      <div class="strip-title">DARK UI / 24 PX</div>
      <div class="strip-row">{dark_strip}</div>
    </div>
  </div>
</body>
</html>
"""
    node = shutil.which("node")
    if not node:
        raise RuntimeError("Node 22+ is required to render preview.png")

    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as tmp:
        tmp.write(doc)
        tmp_path = Path(tmp.name)
    try:
        subprocess.run(
            [node, str(TOOLS / "render-chrome.mjs"), "html", str(tmp_path), str(ROOT / "preview.png"), "1020", "820", "2"],
            check=True,
        )
    finally:
        tmp_path.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
