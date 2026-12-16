#!/usr/bin/env python3
"""Generate Mineral Clear (iOS 12 flat frameless transparent-background) SVG & 128x128 RGBA PNG icons."""
from pathlib import Path
import json
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
TOOLS = ROOT / "tools"
SHARED_RENDER = ROOT.parent / "cloisonne-enamel" / "tools" / "render-chrome.mjs"

# iOS 12 inspired clean 2-stop vertical gradients calibrated for BOTH #FFFFFF and #1C1C1E
TONES = {
    "jade":       ("#20C2A4", "#0E8574", "#F4B844"),
    "blue":       ("#3592FF", "#0E68E6", "#8CC4FF"),
    "indigo":     ("#7664F0", "#4F3CD1", "#F5BE4F"),
    "terracotta": ("#F28246", "#CE4E1D", "#F9C75E"),
    "red":        ("#FF5852", "#D92B2F", "#FFB45C"),
    "rose":       ("#F75992", "#CE2A68", "#FFD188"),
    "green":      ("#32CC76", "#169650", "#9EF0C0"),
    "amber":      ("#F7AA2C", "#D6770C", "#FFE182"),
    "titanium":   ("#9DA5B4", "#646D7D", "#22B89A"),
}

# Crisp iOS 12 geometric monograms (width ~10, height 16)
LETTERS = {
    "G": "M9.4 3.4C8.3 1.0 5.4 0.3 3.0 1.4C1.1 2.4 0.5 4.8 0.5 8.0C0.5 11.4 1.3 14.3 3.8 15.2C6.6 16.2 9.5 14.6 9.6 11.4V8.5H5.5",
    "H": "M0.6 0.6V15.4M9.4 0.6V15.4M0.6 8H9.4",
    "J": "M8.8 0.6V11.2A4.2 4.2 0 0 1 0.8 12.6",
    "K": "M1 0.6V15.4M9.4 0.6L1.8 8.2L9.6 15.4",
    "P": "M1 15.4V0.6H5.8A4.1 4.1 0 0 1 5.8 8.7H1",
    "R": "M1 15.4V0.6H5.8A4.1 4.1 0 0 1 5.8 8.7H1M5.6 8.7L9.5 15.4",
    "S": "M9.2 3.2C8.2 0.4 1.3 0.4 1.3 4.3C1.3 8.1 9.5 7.4 9.5 11.7C9.5 15.8 1.7 16.0 0.8 12.7",
    "T": "M0.2 0.6H9.8M5 0.6V15.4",
    "U": "M1 0.6V10.6A4.1 4.1 0 0 0 9.2 10.6V0.6",
    "W": "M0.4 0.6L2.4 15.4L5.0 7.0L7.6 15.4L9.6 0.6",
}


def frameless_glyph(name, accent):
    """Return crisp iOS 12 flat frameless vector artwork on a transparent 64x64 canvas."""
    g = "url(#g)"

    if name == "globe":
        return (
            f'<circle cx="32" cy="32" r="24" fill="{g}" fill-opacity=".14"/>'
            f'<circle cx="32" cy="32" r="24" fill="none" stroke="{g}" stroke-width="4.4"/>'
            f'<ellipse cx="32" cy="32" rx="11" ry="24" fill="none" stroke="{g}" stroke-width="3.6"/>'
            f'<path d="M9 32h46M13 20.5h38M13 43.5h38" fill="none" stroke="{g}" stroke-width="3.2" stroke-linecap="round"/>'
            f'<circle cx="49" cy="15" r="4.6" fill="{accent}"/>'
        )

    if name == "cross":
        return (
            f'<path d="M10 21h41m-10-9 10 9-10 9M54 43H13m10-9-10 9 10 9" fill="none" stroke="{g}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="M32 26.8 37.2 32 32 37.2 26.8 32Z" fill="{accent}"/>'
        )

    if name == "latency":
        return (
            f'<path d="M9 45a23.5 23.5 0 1 1 46 0" fill="none" stroke="{g}" stroke-width="5" stroke-linecap="round"/>'
            f'<path d="M16 30l3.5 2.5M32 18v4.5M48 30l-3.5 2.5" fill="none" stroke="{g}" stroke-width="3.2" stroke-linecap="round" opacity=".6"/>'
            f'<path d="M32 43.5 46 27" fill="none" stroke="#F5A524" stroke-width="5" stroke-linecap="round"/>'
            f'<circle cx="32" cy="43.5" r="5" fill="{g}"/>'
        )

    if name == "all":
        return (
            f'<rect x="8.5" y="39" width="9" height="16" rx="4.5" fill="{g}" opacity=".45"/>'
            f'<rect x="21" y="29" width="9" height="26" rx="4.5" fill="{g}" opacity=".68"/>'
            f'<rect x="33.5" y="19" width="9" height="36" rx="4.5" fill="{g}" opacity=".88"/>'
            f'<rect x="46" y="9" width="9" height="46" rx="4.5" fill="{g}"/>'
        )

    if name == "ai":
        return (
            f'<path d="M32 7c2.1 15.2 9.8 22.9 25 25-15.2 2.1-22.9 9.8-25 25-2.1-15.2-9.8-22.9-25-25 15.2-2.1 22.9-9.8 25-25Z" fill="{g}"/>'
            f'<path d="M32 23.5 40.5 32 32 40.5 23.5 32Z" fill="{accent}"/>'
            f'<circle cx="52.5" cy="13.5" r="3.6" fill="{accent}"/>'
        )

    if name == "shield":
        return (
            f'<path d="M32 7 53 15v15.5c0 13.5-8.8 22.5-21 27.5-12.2-5-21-14-21-27.5V15Z" fill="{g}"/>'
            f'<path d="M22.5 32.5 29.2 39.2 43 24.5" fill="none" stroke="#FFFFFF" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>'
        )

    if name == "block":
        return (
            f'<path d="M22.5 8.5h19L55.5 22.5v19L41.5 55.5h-19L8.5 41.5v-19Z" fill="{g}" fill-opacity=".14" stroke="{g}" stroke-width="4.8" stroke-linejoin="round"/>'
            f'<path d="M19.5 44.5 44.5 19.5" fill="none" stroke="{g}" stroke-width="5.4" stroke-linecap="round"/>'
        )

    if name == "privacy":
        return (
            f'<path d="M32 7 53 15v15.5c0 13.5-8.8 22.5-21 27.5-12.2-5-21-14-21-27.5V15Z" fill="{g}" fill-opacity=".14" stroke="{g}" stroke-width="4.6" stroke-linejoin="round"/>'
            f'<path d="M20.5 32h23" fill="none" stroke="{g}" stroke-width="5.6" stroke-linecap="round"/>'
        )

    if name == "music":
        return (
            f'<circle cx="32" cy="32" r="24.5" fill="{g}"/>'
            f'<path d="M18 24.2c9.2-3.2 20.4-2.4 28.4 2.2M20.2 33.4c7.6-2.5 16.8-1.9 23.6 1.8M22.8 42c5.8-1.9 12.8-1.4 18.2 1.4" fill="none" stroke="#FFFFFF" stroke-width="4.3" stroke-linecap="round"/>'
        )

    if name == "bili":
        return (
            f'<path d="M18.5 10 27 19M45.5 10 37 19" fill="none" stroke="{g}" stroke-width="4.6" stroke-linecap="round"/>'
            f'<rect x="6.5" y="19" width="51" height="36" rx="10" fill="{g}"/>'
            f'<rect x="18.5" y="30.5" width="6" height="9" rx="3" fill="#FFFFFF"/>'
            f'<rect x="39.5" y="30.5" width="6" height="9" rx="3" fill="#FFFFFF"/>'
            f'<path d="M27 44q2.5 3 5 0q2.5 3 5 0" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'
        )

    if name == "video":
        return (
            f'<rect x="7" y="14" width="48" height="35" rx="9" fill="{g}"/>'
            f'<path d="M25.5 23.5v16L40 31.5Z" fill="#FFFFFF"/>'
            f'<circle cx="49" cy="48.5" r="9.5" fill="#18A37E"/>'
            f'<path d="M44.5 48.6 47.6 51.7 53.6 45.4" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'
        )

    if name == "pcdn":
        return (
            f'<circle cx="32" cy="14" r="6" fill="{g}"/>'
            f'<circle cx="15" cy="46" r="6" fill="{g}"/>'
            f'<circle cx="49" cy="46" r="6" fill="{g}"/>'
            f'<path d="M28.8 19.5 18 40.5M35.2 19.5 46 40.5M21 46h22" fill="none" stroke="{g}" stroke-width="3.6" opacity=".65"/>'
            f'<path d="M10 54 54 10" fill="none" stroke="{g}" stroke-width="5.6" stroke-linecap="round"/>'
        )

    if name == "social":
        return (
            f'<path d="M7 17.5a6.5 6.5 0 0 1 6.5-6.5h27a6.5 6.5 0 0 1 6.5 6.5v18a6.5 6.5 0 0 1-6.5 6.5H23l-10 7.5V42h-.5A5.5 5.5 0 0 1 7 36.5Z" fill="{g}"/>'
            f'<path d="M50 26h2a5 5 0 0 1 5 5v15a5 5 0 0 1-5 5h-2v6l-8.5-6H30a4.5 4.5 0 0 1-4.5-4.5V44" fill="{g}" fill-opacity=".22" stroke="{g}" stroke-width="3.4" stroke-linejoin="round"/>'
            f'<circle cx="19" cy="26.5" r="2.8" fill="#FFFFFF"/>'
            f'<circle cx="27" cy="26.5" r="2.8" fill="#FFFFFF"/>'
            f'<circle cx="35" cy="26.5" r="2.8" fill="#FFFFFF"/>'
        )

    if name == "media":
        return (
            f'<rect x="10" y="9" width="44" height="46" rx="7" fill="{g}" fill-opacity=".14" stroke="{g}" stroke-width="4.2"/>'
            f'<rect x="17" y="16" width="30" height="9" rx="2.5" fill="{g}"/>'
            f'<path d="M17.5 33h15M17.5 40.5h24M17.5 47.5h17" fill="none" stroke="{g}" stroke-width="3.8" stroke-linecap="round"/>'
            f'<rect x="37.5" y="30.5" width="9" height="9" rx="2" fill="{accent}"/>'
        )

    if name == "search":
        return (
            f'<circle cx="27.5" cy="27.5" r="17" fill="{g}" fill-opacity=".14" stroke="{g}" stroke-width="5.2"/>'
            f'<path d="M40.5 40.5 54 54" fill="none" stroke="{g}" stroke-width="6.2" stroke-linecap="round"/>'
            f'<path d="M20 21.5a10.5 10.5 0 0 1 11.5-2.8" fill="none" stroke="#F5A524" stroke-width="3.6" stroke-linecap="round"/>'
        )

    if name == "bing":
        return (
            f'<path d="M17 8v40.5l13 7.5 21-12.5V30.5l-18-6 5.5 13-9.5 5.5V14Z" fill="{g}" stroke="{g}" stroke-width="1.5" stroke-linejoin="round"/>'
            f'<path d="M33 24.5l18 6-9 5.3Z" fill="{accent}"/>'
        )

    if name == "window":
        return (
            f'<rect x="9" y="9" width="21" height="21" rx="4.2" fill="{g}"/>'
            f'<rect x="34" y="9" width="21" height="21" rx="4.2" fill="{g}" opacity=".80"/>'
            f'<rect x="9" y="34" width="21" height="21" rx="4.2" fill="{g}" opacity=".80"/>'
            f'<rect x="34" y="34" width="21" height="21" rx="4.2" fill="{g}" opacity=".55"/>'
        )

    if name == "git":
        return (
            f'<path d="M20 19v28M20 35h11a13 13 0 0 0 13-13v-3" fill="none" stroke="{g}" stroke-width="5.4" stroke-linecap="round"/>'
            f'<circle cx="20" cy="14.5" r="7" fill="{g}"/>'
            f'<circle cx="20" cy="49.5" r="7" fill="{g}"/>'
            f'<circle cx="44" cy="16" r="7" fill="{g}"/>'
            f'<circle cx="20" cy="14.5" r="2.8" fill="#FFFFFF"/>'
            f'<circle cx="20" cy="49.5" r="2.8" fill="#FFFFFF"/>'
            f'<circle cx="44" cy="16" r="2.8" fill="#FFFFFF"/>'
        )

    if name == "pages":
        return (
            f'<path d="M15 8h22l14 14v32a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4Z" fill="{g}" fill-opacity=".14" stroke="{g}" stroke-width="4.2" stroke-linejoin="round"/>'
            f'<path d="M37 8v14h14Z" fill="{g}"/>'
            f'<path d="M20 32h22M20 41h22M20 49.5h13" fill="none" stroke="{g}" stroke-width="3.8" stroke-linecap="round"/>'
        )

    if name == "tv":
        return (
            f'<rect x="7" y="13" width="50" height="35" rx="8" fill="{g}"/>'
            f'<path d="M26.5 22.5v16L41 30.5Z" fill="#FFFFFF"/>'
            f'<path d="M21 55h22" fill="none" stroke="{g}" stroke-width="4.6" stroke-linecap="round"/>'
        )

    if name == "apple":
        return (
            f'<path d="M32 21.8c-5.8-3.6-13.5-3-17.8 2.6-5 6.5-3.6 18.6 2.5 26.5 3 4 6.5 6.1 10.2 4.7 2.9-1.1 4.4-1.1 5.1-1.1s2.2 0 5.1 1.1c3.7 1.4 7.2-.7 10.2-4.7 2.2-2.9 3.7-6.2 4.6-9.5-5.4-2.1-7.7-8.5-4.7-13.5 1.4-2.2 3.2-3.6 4.8-4.4-2.9-3.4-7.2-5-11.6-3.9-3 .8-5.6 2.2-8.4 2.2Z" fill="{g}"/>'
            f'<path d="M32.5 17.8c.3-6.4 4.8-11 10.8-11.4-.3 6.2-4.6 11.2-10.8 11.4Z" fill="{accent}"/>'
        )

    if name == "apple_update":
        return (
            f'<path d="M52 32a20 20 0 1 1-6-14.2" fill="none" stroke="{g}" stroke-width="4.8" stroke-linecap="round"/>'
            f'<path d="M49.5 9.5v10.5H39" fill="none" stroke="{g}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="M32 42V24m-6.8 6.8L32 24l6.8 6.8" fill="none" stroke="{accent}" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/>'
        )

    if name == "play":
        return (
            f'<rect x="6" y="14" width="52" height="36" rx="11" fill="{g}"/>'
            f'<path d="M27 23.2v17.6L43 32Z" fill="#FFFFFF"/>'
        )

    if name == "openai":
        return (
            f'<path d="M32 7.5 53.5 20v24L32 56.5 10.5 44V20Z" fill="{g}" fill-opacity=".14" stroke="{g}" stroke-width="4.6" stroke-linejoin="round"/>'
            f'<path d="M10.5 20 32 32l21.5-12M32 32v24.5" fill="none" stroke="{g}" stroke-width="4" stroke-linejoin="round"/>'
            f'<circle cx="32" cy="32" r="4.8" fill="{accent}"/>'
        )

    if name == "claude":
        return (
            f'<g stroke="{g}" stroke-width="5.6" stroke-linecap="round">'
            f'<path d="M32 7v50M7 32h50M14.3 14.3l35.4 35.4M49.7 14.3 14.3 49.7"/>'
            f'</g>'
            f'<circle cx="32" cy="32" r="6" fill="{accent}"/>'
        )

    if name == "gemini":
        return (
            f'<path d="M26.5 9c1.7 13.5 8.5 20.3 22 22-13.5 1.7-20.3 8.5-22 22-1.7-13.5-8.5-20.3-22-22 13.5-1.7 20.3-8.5 22-22Z" fill="{g}"/>'
            f'<path d="M50 8c.8 6 3.5 8.7 9.5 9.5-6 .8-8.7 3.5-9.5 9.5-.8-6-3.5-8.7-9.5-9.5 6-.8 8.7-3.5 9.5-9.5Z" fill="{accent}"/>'
        )

    if name == "grok":
        return (
            f'<path d="M45 13.5a21.5 21.5 0 1 0 7.5 22.5" fill="none" stroke="{g}" stroke-width="5.4" stroke-linecap="round"/>'
            f'<path d="M14 51 52 12" fill="none" stroke="#F5A524" stroke-width="5.8" stroke-linecap="round"/>'
        )

    if name == "anti":
        return (
            f'<path d="M32 8 52 42H41L32 25.5 23 42H12Z" fill="{g}" stroke="{g}" stroke-width="1.4" stroke-linejoin="round"/>'
            f'<path d="M19 49q13-4.8 26 0" fill="none" stroke="{accent}" stroke-width="4.4" stroke-linecap="round"/>'
            f'<circle cx="32" cy="55.5" r="3.4" fill="{accent}"/>'
        )

    if name == "ai_update":
        return (
            f'<path d="M52 32a20 20 0 1 1-6-14.2" fill="none" stroke="{g}" stroke-width="4.8" stroke-linecap="round"/>'
            f'<path d="M49.5 9.5v10.5H39" fill="none" stroke="{g}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="M32 21c1.1 6.8 4.2 9.9 11 11-6.8 1.1-9.9 4.2-11 11-1.1-6.8-4.2-9.9-11-11 6.8-1.1 9.9-4.2 11-11Z" fill="{accent}"/>'
        )

    if name == "direct":
        return (
            f'<path d="M10 46h16L50 18M35 18h15v15" fill="none" stroke="{g}" stroke-width="5.8" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<circle cx="11.5" cy="46" r="4.4" fill="{accent}"/>'
        )

    if name == "wechat":
        return (
            f'<ellipse cx="24.5" cy="25.5" rx="17" ry="14" fill="{g}"/>'
            f'<path d="M13 37 9.5 44.5 18.5 40.5Z" fill="{g}"/>'
            f'<ellipse cx="42.5" cy="39" rx="14.5" ry="12" fill="#4AD98C"/>'
            f'<path d="M50.5 48.5 54.5 55 45.5 51.5Z" fill="#4AD98C"/>'
            f'<circle cx="19" cy="24.5" r="2.4" fill="#FFFFFF"/>'
            f'<circle cx="30" cy="24.5" r="2.4" fill="#FFFFFF"/>'
            f'<circle cx="38" cy="38.5" r="2.1" fill="#FFFFFF"/>'
            f'<circle cx="47" cy="38.5" r="2.1" fill="#FFFFFF"/>'
        )

    if name == "vercel":
        return (
            f'<path d="M32 10 56 50H8Z" fill="{g}"/>'
            f'<path d="M16 56h32" fill="none" stroke="{accent}" stroke-width="3.6" stroke-linecap="round"/>'
        )

    if name == "docker":
        return (
            f'<rect x="16" y="23" width="8.5" height="8" rx="1.6" fill="{g}"/>'
            f'<rect x="27" y="23" width="8.5" height="8" rx="1.6" fill="{g}"/>'
            f'<rect x="38" y="23" width="8.5" height="8" rx="1.6" fill="{g}" opacity=".75"/>'
            f'<rect x="27" y="13" width="8.5" height="8" rx="1.6" fill="{g}" opacity=".75"/>'
            f'<path d="M7.5 34.5h49c-2 13-10.5 20-25.5 20-14.5 0-21.8-6.5-23.5-20Z" fill="{g}"/>'
            f'<circle cx="19" cy="43.5" r="2.6" fill="#FFFFFF"/>'
        )

    if name == "steam":
        return (
            f'<path d="M19 20h26c4.5 0 7.8 2.8 9 7.2l3.4 13.5c1.5 6.2-4 11-9.5 7.4L40.5 43h-17l-7.4 5.1c-5.5 3.6-11-1.2-9.5-7.4L10 27.2C11.2 22.8 14.5 20 19 20Z" fill="{g}"/>'
            f'<path d="M16.5 31.5h10M21.5 26.5v10" fill="none" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round"/>'
            f'<circle cx="43.5" cy="29.2" r="2.7" fill="#FFFFFF"/>'
            f'<circle cx="48.5" cy="34.2" r="2.7" fill="#FFFFFF"/>'
        )

    if name == "steam_direct":
        return (
            f'<path d="M18 17h25c4.2 0 7.4 2.6 8.5 6.8l2.8 11.2c1.4 5.8-3.7 10.2-8.8 6.8L39 37.2H22l-6.5 4.6c-5.1 3.4-10.2-1-8.8-6.8l2.8-11.2C10.6 19.6 13.8 17 18 17Z" fill="{g}"/>'
            f'<path d="M15.8 28h9M20.3 23.5v9" fill="none" stroke="#FFFFFF" stroke-width="3.3" stroke-linecap="round"/>'
            f'<circle cx="41.5" cy="26" r="2.4" fill="#FFFFFF"/>'
            f'<circle cx="46" cy="30.5" r="2.4" fill="#FFFFFF"/>'
            f'<circle cx="49" cy="48.5" r="9.5" fill="#18A37E"/>'
            f'<path d="M44.5 48.6 47.6 51.7 53.6 45.4" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'
        )

    if name == "brew":
        return (
            f'<path d="M12 24h31v18.5A11.5 11.5 0 0 1 31.5 54h-8A11.5 11.5 0 0 1 12 42.5Z" fill="{g}"/>'
            f'<path d="M43 27.5h6.5a6.5 6.5 0 0 1 0 13H43" fill="none" stroke="{g}" stroke-width="5" stroke-linecap="round"/>'
            f'<path d="M11 24a7 7 0 0 1 9-7.2 8 8 0 0 1 15 0 7 7 0 0 1 9 7.2Z" fill="{accent}"/>'
            f'<path d="M21.5 31.5v13.5M33.5 31.5v13.5" fill="none" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round"/>'
        )

    raise ValueError(f"Unknown glyph: {name}")


def build_svg(ident, meta):
    c1, c2, accent = TONES[meta["tone"]]
    emblem = meta["glyph"]

    if emblem.startswith("region:"):
        _, code, mode = emblem.split(":")
        ch1, ch2 = code[0], code[1]
        monogram = (
            f'<g fill="none" stroke="url(#g)" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round">'
            f'<path transform="translate(11.5 9.0) scale(1.48 1.48)" d="{LETTERS[ch1]}"/>'
            f'<path transform="translate(34.5 9.0) scale(1.48 1.48)" d="{LETTERS[ch2]}"/>'
            f'</g>'
        )
        if mode == "health":
            badge = (
                '<rect x="33" y="41.5" width="23" height="16.5" rx="8.25" fill="#18A37E"/>'
                '<path d="M39.5 50 43.2 53.5 50.2 46.2" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'
            )
        else:
            badge = (
                '<rect x="33" y="41.5" width="23" height="16.5" rx="8.25" fill="#EB9316"/>'
                '<path d="M46.2 43.8 41 50.2h4.2l-1.8 5.6 5.6-6.8h-4.1Z" fill="#FFFFFF"/>'
            )
        content = monogram + badge
    else:
        content = frameless_glyph(emblem, accent)

    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
<defs>
  <linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="6" x2="0" y2="58">
    <stop offset="0%" stop-color="{c1}"/>
    <stop offset="100%" stop-color="{c2}"/>
  </linearGradient>
</defs>
{content}
</svg>
'''


def main():
    pack = json.loads((ROOT / "map.json").read_text(encoding="utf-8"))
    spec = pack["icons"]
    svg_dir = ROOT / "svg"
    png_dir = ROOT / "png"
    svg_dir.mkdir(exist_ok=True)
    png_dir.mkdir(exist_ok=True)

    for ident, meta in spec.items():
        (svg_dir / f"{ident}.svg").write_text(build_svg(ident, meta), encoding="utf-8")

    node = shutil.which("node")
    render_script = TOOLS / "render-chrome.mjs"
    if not render_script.exists():
        render_script = SHARED_RENDER
    if node and render_script.exists():
        subprocess.run(
            [node, str(render_script), "svg", str(svg_dir), str(png_dir)],
            check=True,
        )
        return

    inkscape = shutil.which("inkscape")
    if inkscape:
        for ident in spec:
            subprocess.run(
                [
                    inkscape,
                    str(svg_dir / f"{ident}.svg"),
                    "--export-width=128",
                    "--export-height=128",
                    "--export-filename=" + str(png_dir / f"{ident}.png"),
                ],
                check=True,
            )
        return

    sys.exit("Need Chrome + Node 22+ or Inkscape CLI to rasterize PNGs.")


if __name__ == "__main__":
    main()
