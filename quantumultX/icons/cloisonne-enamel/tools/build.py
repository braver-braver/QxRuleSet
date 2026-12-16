#!/usr/bin/env python3
"""Generate Cloisonné Enamel SVG & 128x128 RGBA PNG icons for Quantumult X.
Uses headless Chrome (via tools/render-chrome.mjs) by default, or Inkscape if installed.
"""
from pathlib import Path
import json
import os
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
TOOLS = ROOT / "tools"

# Curated mineral kiln glazes: (top_left, mid, bottom_right, outer_rim, inner_wire, fg, accent, is_light)
GLAZES = {
    "jade":       ("#24A48E", "#13786B", "#0A4E48", "#073632", "#A7F3D0", "#FCF9F2", "#9BF2D4", False),
    "cobalt":     ("#3F80EC", "#2457BA", "#15357A", "#0D2354", "#BFDBFE", "#FCF9F2", "#9ED0FF", False),
    "indigo":     ("#6A56DE", "#4635A8", "#271C6C", "#1A124C", "#DDD6FE", "#FCF9F2", "#F6D48B", False),
    "terracotta": ("#EB824B", "#C8582B", "#8D3515", "#63220B", "#FED7AA", "#FFFBF4", "#FDE68A", False),
    "vermilion":  ("#ED5F4E", "#C6332D", "#891D1F", "#5F1114", "#FECACA", "#FFFBF5", "#FFD29D", False),
    "camellia":   ("#E55A8E", "#B63165", "#7B1A43", "#540F2D", "#FBCFE8", "#FFF9FC", "#FDE0A6", False),
    "emerald":    ("#2EB278", "#188254", "#0E5236", "#083724", "#A7F3D0", "#FCF9F2", "#A9F5D0", False),
    "amber":      ("#EDA436", "#C77419", "#8B4A0D", "#603107", "#FEF08A", "#FFFDF7", "#FEF08A", False),
    "obsidian":   ("#3F475A", "#242A37", "#12161F", "#0A0D13", "#E2E8F0", "#F8F6F0", "#FF8674", False),
    "porcelain":  ("#FFFDF8", "#F4EFE2", "#E3DAC5", "#C2B8A1", "#C6A464", "#1D2330", "#17826E", True),
}

# Crisp geometric vector monograms (width ~10, height 16) so SVGs need zero system fonts.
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


def glyph_art(name, fg, accent, is_light):
    """Return (shadow_markup, main_markup) centered on 64x64 canvas."""
    soft = "rgba(29,35,48,0.14)" if is_light else "rgba(255,255,255,0.20)"
    cutout = "#F1EBD9" if is_light else "#182030"

    if name == "globe":
        base = (
            f'<circle cx="32" cy="32" r="16.5" fill="{soft}"/>'
            f'<circle cx="32" cy="32" r="16.5" fill="none" stroke="{fg}" stroke-width="3"/>'
            f'<ellipse cx="32" cy="32" rx="7.6" ry="16.5" fill="none" stroke="{fg}" stroke-width="2.6"/>'
            f'<path d="M16 32h32M18.8 23.5h26.4M18.8 40.5h26.4" fill="none" stroke="{fg}" stroke-width="2.2" stroke-linecap="round"/>'
        )
        hi = f'<circle cx="44" cy="21" r="3" fill="{accent}"/>'
        return base, base + hi

    if name == "cross":
        base = (
            f'<path d="M16 24h29m-7-6 7 6-7 6M48 40H19m7-6-7 6 7 6" fill="none" stroke="{fg}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>'
        )
        hi = f'<path d="M32 28.2 35.8 32 32 35.8 28.2 32Z" fill="{accent}"/>'
        return base, base + hi

    if name == "latency":
        base = (
            f'<path d="M16 41a17 17 0 1 1 32 0" fill="none" stroke="{fg}" stroke-width="3.6" stroke-linecap="round"/>'
            f'<path d="M21 30l2.5 1.8M32 21v3M43 30l-2.5 1.8" fill="none" stroke="{fg}" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>'
            f'<path d="M32 40l10-12" fill="none" stroke="{accent}" stroke-width="3.6" stroke-linecap="round"/>'
            f'<circle cx="32" cy="40" r="3.6" fill="{fg}"/>'
        )
        return base, base

    if name == "all":
        base = (
            f'<rect x="15.5" y="36" width="6.2" height="12" rx="3.1" fill="{fg}" opacity=".68"/>'
            f'<rect x="24.5" y="29" width="6.2" height="19" rx="3.1" fill="{fg}" opacity=".82"/>'
            f'<rect x="33.5" y="22" width="6.2" height="26" rx="3.1" fill="{fg}" opacity=".94"/>'
            f'<rect x="42.5" y="15" width="6.2" height="33" rx="3.1" fill="{accent}"/>'
        )
        return base, base

    if name == "ai":
        base = (
            f'<path d="M32 13c1.6 11.4 7.6 17.4 19 19-11.4 1.6-17.4 7.6-19 19-1.6-11.4-7.6-17.4-19-19 11.4-1.6 17.4-7.6 19-19Z" fill="{fg}"/>'
        )
        hi = (
            f'<path d="M32 25.5 38.5 32 32 38.5 25.5 32Z" fill="{accent}"/>'
            f'<circle cx="47.5" cy="17.5" r="2.6" fill="{accent}"/>'
        )
        return base, base + hi

    if name == "shield":
        base = (
            f'<path d="M32 13.5 47.5 19.5v11.5c0 10-6.6 16.5-15.5 20-8.9-3.5-15.5-10-15.5-20V19.5Z" fill="{soft}" stroke="{fg}" stroke-width="3.2" stroke-linejoin="round"/>'
        )
        hi = f'<path d="M24.8 32.2 29.8 37.2 40.2 26.2" fill="none" stroke="{accent}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>'
        return base, base + hi

    if name == "block":
        base = (
            f'<path d="M25 14.5h14l10.5 10.5v14L39 49.5H25L14.5 39V25Z" fill="{soft}" stroke="{fg}" stroke-width="3.2" stroke-linejoin="round"/>'
        )
        hi = f'<path d="M22.5 41.5 41.5 22.5" fill="none" stroke="{accent}" stroke-width="4.2" stroke-linecap="round"/>'
        return base, base + hi

    if name == "privacy":
        base = (
            f'<path d="M32 13.5 47.5 19.5v11.5c0 10-6.6 16.5-15.5 20-8.9-3.5-15.5-10-15.5-20V19.5Z" fill="{soft}" stroke="{fg}" stroke-width="3.2" stroke-linejoin="round"/>'
        )
        hi = f'<path d="M23.5 32h17" fill="none" stroke="{accent}" stroke-width="4.2" stroke-linecap="round"/>'
        return base, base + hi

    if name == "music":
        base = (
            f'<circle cx="32" cy="32" r="17.5" fill="{soft}" stroke="{fg}" stroke-width="2.6"/>'
            f'<path d="M21.5 26.2c6.8-2.4 15.2-1.8 21.2 1.6M23.2 33c5.6-1.9 12.6-1.4 17.6 1.4M25.2 39.4c4.3-1.4 9.6-1 13.6 1.1" fill="none" stroke="{fg}" stroke-width="3.3" stroke-linecap="round"/>'
        )
        hi = f'<path d="M21.5 26.2c6.8-2.4 15.2-1.8 21.2 1.6" fill="none" stroke="{accent}" stroke-width="3.3" stroke-linecap="round"/>'
        return base, base + hi

    if name == "bili":
        base = (
            f'<path d="M22.5 16 28.5 22.5M41.5 16 35.5 22.5" fill="none" stroke="{fg}" stroke-width="3.2" stroke-linecap="round"/>'
            f'<rect x="14.5" y="22.5" width="35" height="24.5" rx="6.5" fill="{fg}"/>'
        )
        hi = (
            f'<rect x="22.5" y="30.5" width="4.2" height="6.2" rx="2.1" fill="#9D2455"/>'
            f'<rect x="37.3" y="30.5" width="4.2" height="6.2" rx="2.1" fill="#9D2455"/>'
            f'<path d="M28.5 39.8q1.7 2 3.5 0q1.8 2 3.5 0" fill="none" stroke="#9D2455" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>'
        )
        return base, base + hi

    if name == "video":
        base = (
            f'<rect x="14" y="19" width="35" height="25.5" rx="6.5" fill="{soft}" stroke="{fg}" stroke-width="3.2"/>'
            f'<path d="M27.5 26v11.5L38.2 31.8Z" fill="{fg}"/>'
        )
        hi = (
            f'<circle cx="45.5" cy="45.5" r="6.6" fill="#0F6B5E" stroke="{fg}" stroke-width="1.7"/>'
            f'<path d="M42.6 45.6 44.6 47.6 48.6 43.4" fill="none" stroke="#9BF2D4" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>'
        )
        return base, base + hi

    if name == "pcdn":
        base = (
            f'<circle cx="32" cy="19.5" r="4.5" fill="{fg}"/>'
            f'<circle cx="19.5" cy="42.5" r="4.5" fill="{fg}"/>'
            f'<circle cx="44.5" cy="42.5" r="4.5" fill="{fg}"/>'
            f'<path d="M29.5 23.5 22 38.5M34.5 23.5 42 38.5M24 42.5h16" fill="none" stroke="{fg}" stroke-width="2.6" opacity=".75"/>'
        )
        hi = f'<path d="M16 48 48 16" fill="none" stroke="{accent}" stroke-width="4.2" stroke-linecap="round"/>'
        return base, base + hi

    if name == "social":
        base = (
            f'<path d="M14.5 20.5a4.5 4.5 0 0 1 4.5-4.5h20a4.5 4.5 0 0 1 4.5 4.5v13a4.5 4.5 0 0 1-4.5 4.5H26l-7.5 5.5V38h-.5a3.5 3.5 0 0 1-3.5-3.5Z" fill="{fg}"/>'
            f'<path d="M46 27h1.5a3.5 3.5 0 0 1 3.5 3.5v11a3.5 3.5 0 0 1-3.5 3.5H46v4.5L39.5 45H31a3 3 0 0 1-3-3v-1.5" fill="{soft}" stroke="{fg}" stroke-width="2.6" stroke-linejoin="round"/>'
        )
        hi = (
            f'<circle cx="23.5" cy="27" r="2" fill="#A8285C"/>'
            f'<circle cx="29" cy="27" r="2" fill="#A8285C"/>'
            f'<circle cx="34.5" cy="27" r="2" fill="#A8285C"/>'
        )
        return base, base + hi

    if name == "media":
        base = (
            f'<rect x="16.5" y="15.5" width="31" height="33" rx="4.5" fill="{soft}" stroke="{fg}" stroke-width="3"/>'
            f'<rect x="21.5" y="20.5" width="21" height="6.5" rx="1.8" fill="{fg}"/>'
            f'<path d="M22 33h11M22 38.5h18M22 43.5h13" fill="none" stroke="{fg}" stroke-width="2.8" stroke-linecap="round"/>'
        )
        hi = f'<rect x="36" y="31.5" width="6.5" height="6.5" rx="1.5" fill="{accent}"/>'
        return base, base + hi

    if name == "search":
        base = (
            f'<circle cx="29" cy="29" r="12.5" fill="{soft}" stroke="{fg}" stroke-width="3.8"/>'
            f'<path d="M38.5 38.5 48 48" fill="none" stroke="{fg}" stroke-width="4.4" stroke-linecap="round"/>'
        )
        hi = f'<path d="M23.5 24.5a7.5 7.5 0 0 1 8.5-2" fill="none" stroke="{accent}" stroke-width="2.6" stroke-linecap="round"/>'
        return base, base + hi

    if name == "bing":
        base = (
            f'<path d="M21 14.5v29.5l9.5 5.5 15.5-9v-9.5l-13-4.5 4 9.5-7 4V19Z" fill="{fg}" stroke="{fg}" stroke-width="1.2" stroke-linejoin="round"/>'
        )
        hi = f'<path d="M33 26.5l13 4.5-6.5 3.8Z" fill="{accent}"/>'
        return base, base + hi

    if name == "window":
        base = (
            f'<rect x="16" y="16" width="14.5" height="14.5" rx="2.8" fill="{fg}"/>'
            f'<rect x="33.5" y="16" width="14.5" height="14.5" rx="2.8" fill="{fg}" opacity=".85"/>'
            f'<rect x="16" y="33.5" width="14.5" height="14.5" rx="2.8" fill="{fg}" opacity=".85"/>'
            f'<rect x="33.5" y="33.5" width="14.5" height="14.5" rx="2.8" fill="{accent}"/>'
        )
        return base, base

    if name == "git":
        base = (
            f'<path d="M23.5 21.5v21M23.5 33.5h8.5a9.5 9.5 0 0 0 9.5-9.5v-2.5" fill="none" stroke="{fg}" stroke-width="3.8" stroke-linecap="round"/>'
            f'<circle cx="23.5" cy="18.5" r="4.5" fill="{fg}"/>'
            f'<circle cx="23.5" cy="45.5" r="4.5" fill="{fg}"/>'
            f'<circle cx="41.5" cy="19.5" r="4.5" fill="{accent}"/>'
        )
        hi = (
            f'<circle cx="23.5" cy="18.5" r="1.8" fill="#A65E14"/>'
            f'<circle cx="23.5" cy="45.5" r="1.8" fill="#A65E14"/>'
            f'<circle cx="41.5" cy="19.5" r="1.8" fill="#A65E14"/>'
        )
        return base, base + hi

    if name == "pages":
        base = (
            f'<path d="M19 14.5h17l10 10v25a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3v-32a3 3 0 0 1 3-3Z" fill="{soft}" stroke="{fg}" stroke-width="3" stroke-linejoin="round"/>'
            f'<path d="M36 14.5v10h10" fill="none" stroke="{fg}" stroke-width="3" stroke-linejoin="round"/>'
            f'<path d="M23.5 31.5h15M23.5 38.5h15M23.5 45h9" fill="none" stroke="{fg}" stroke-width="2.8" stroke-linecap="round"/>'
        )
        hi = f'<path d="M36 14.5v10h10Z" fill="{accent}" opacity=".85"/>'
        return base, base + hi

    if name == "tv":
        base = (
            f'<rect x="14.5" y="17.5" width="35" height="24.5" rx="5.5" fill="{soft}" stroke="{fg}" stroke-width="3.2"/>'
            f'<path d="M28.5 24.2v11L39 29.7Z" fill="{fg}"/>'
        )
        hi = f'<path d="M24 47.5h16" fill="none" stroke="#F2C97D" stroke-width="3.4" stroke-linecap="round"/>'
        return base, base + hi

    if name == "apple":
        base = (
            f'<path d="M32 23.8c-4.2-2.6-9.8-2.2-12.9 1.9-3.6 4.7-2.6 13.5 1.8 19.2 2.2 2.9 4.7 4.4 7.4 3.4 2.1-.8 3.2-.8 3.7-.8s1.6 0 3.7.8c2.7 1 5.2-.5 7.4-3.4 1.6-2.1 2.7-4.5 3.3-6.9-3.9-1.5-5.6-6.2-3.4-9.8 1-1.6 2.3-2.6 3.5-3.2-2.1-2.5-5.2-3.6-8.4-2.8-2.2.6-4.1 1.6-6.1 1.6Z" fill="{fg}"/>'
        )
        hi = f'<path d="M32.4 20.8c.2-4.6 3.5-8 7.8-8.3-.2 4.5-3.3 8.1-7.8 8.3Z" fill="{accent}"/>'
        return base, base + hi

    if name == "apple_update":
        base = (
            f'<path d="M46.5 32a14.5 14.5 0 1 1-4.3-10.3" fill="none" stroke="{fg}" stroke-width="3.4" stroke-linecap="round"/>'
            f'<path d="M44.5 15.5v7.8h-7.8" fill="none" stroke="{fg}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'
        )
        hi = f'<path d="M32 39V26.5m-4.8 4.8L32 26.5l4.8 4.8" fill="none" stroke="{accent}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>'
        return base, base + hi

    if name == "play":
        base = (
            f'<rect x="13.5" y="19" width="37" height="26" rx="7.5" fill="{fg}"/>'
        )
        hi = f'<path d="M28.5 25.8v12.4L39.8 32Z" fill="#B82C28"/>'
        return base, base + hi

    if name == "openai":
        base = (
            f'<path d="M32 14 47.5 23v18L32 50 16.5 41V23Z" fill="{soft}" stroke="{fg}" stroke-width="3.2" stroke-linejoin="round"/>'
            f'<path d="M16.5 23 32 32l15.5-9M32 32v18" fill="none" stroke="{fg}" stroke-width="2.8" stroke-linejoin="round"/>'
        )
        hi = f'<circle cx="32" cy="32" r="3.4" fill="{accent}"/>'
        return base, base + hi

    if name == "claude":
        base = (
            f'<path d="M32 14.5v35M14.5 32h35M19.6 19.6l24.8 24.8M44.4 19.6 19.6 44.4" fill="none" stroke="{fg}" stroke-width="3.8" stroke-linecap="round"/>'
        )
        hi = f'<circle cx="32" cy="32" r="4.2" fill="{accent}"/>'
        return base, base + hi

    if name == "gemini":
        base = (
            f'<path d="M27 14.5c1.3 10.2 6.3 15.2 16.5 16.5-10.2 1.3-15.2 6.3-16.5 16.5-1.3-10.2-6.3-15.2-16.5-16.5 10.2-1.3 15.2-6.3 16.5-16.5Z" fill="{fg}"/>'
        )
        hi = f'<path d="M46.5 15c.6 4.4 2.6 6.4 7 7-4.4.6-6.4 2.6-7 7-.6-4.4-2.6-6.4-7-7 4.4-.6 6.4-2.6 7-7Z" fill="{accent}"/>'
        return base, base + hi

    if name == "grok":
        base = (
            f'<path d="M41.5 18.2a15.5 15.5 0 1 0 5.5 16.3" fill="none" stroke="{fg}" stroke-width="4" stroke-linecap="round"/>'
        )
        hi = f'<path d="M20 46 46 18" fill="none" stroke="#F6D48B" stroke-width="4.2" stroke-linecap="round"/>'
        return base, base + hi

    if name == "anti":
        base = (
            f'<path d="M32 14.5 46.5 39H38.5L32 27.2 25.5 39H17.5Z" fill="{fg}" stroke="{fg}" stroke-width="1.2" stroke-linejoin="round"/>'
        )
        hi = (
            f'<path d="M22.5 44.5q9.5-3.5 19 0" fill="none" stroke="{accent}" stroke-width="3.2" stroke-linecap="round"/>'
            f'<circle cx="32" cy="49" r="2.4" fill="{accent}"/>'
        )
        return base, base + hi

    if name == "ai_update":
        base = (
            f'<path d="M46.5 32a14.5 14.5 0 1 1-4.3-10.3" fill="none" stroke="{fg}" stroke-width="3.4" stroke-linecap="round"/>'
            f'<path d="M44.5 15.5v7.8h-7.8" fill="none" stroke="{fg}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'
        )
        hi = f'<path d="M32 24.5c.8 4.8 2.7 6.7 7.5 7.5-4.8.8-6.7 2.7-7.5 7.5-.8-4.8-2.7-6.7-7.5-7.5 4.8-.8 6.7-2.7 7.5-7.5Z" fill="{accent}"/>'
        return base, base + hi

    if name == "direct":
        base = (
            f'<path d="M16 42h11.5L45 22.5M34.5 22.5H45V33" fill="none" stroke="{fg}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>'
        )
        hi = f'<circle cx="17" cy="42" r="3" fill="{accent}"/>'
        return base, base + hi

    if name == "wechat":
        base = (
            f'<ellipse cx="26" cy="27.2" rx="11.8" ry="9.6" fill="{fg}"/>'
            f'<path d="M18.2 35.2 15.8 40.5l6.2-2.5Z" fill="{fg}"/>'
            f'<ellipse cx="39.2" cy="36.6" rx="10" ry="8.2" fill="#CCF8E0" stroke="#136F48" stroke-width="1.3"/>'
            f'<path d="M44.6 43 47.4 47.5 41.2 45Z" fill="#CCF8E0"/>'
        )
        hi = (
            f'<circle cx="22.2" cy="26.4" r="1.7" fill="#136F48"/>'
            f'<circle cx="29.8" cy="26.4" r="1.7" fill="#136F48"/>'
            f'<circle cx="36" cy="36" r="1.5" fill="#136F48"/>'
            f'<circle cx="42.4" cy="36" r="1.5" fill="#136F48"/>'
        )
        return base, base + hi

    if name == "vercel":
        base = f'<path d="M32 16 49.5 45.5H14.5Z" fill="{fg}"/>'
        hi = f'<path d="M21 50.5h22" fill="none" stroke="#C6A464" stroke-width="2.6" stroke-linecap="round"/>'
        return base, base + hi

    if name == "docker":
        base = (
            f'<rect x="20" y="25" width="6.2" height="5.8" rx="1.2" fill="{fg}"/>'
            f'<rect x="27.8" y="25" width="6.2" height="5.8" rx="1.2" fill="{fg}"/>'
            f'<rect x="35.6" y="25" width="6.2" height="5.8" rx="1.2" fill="{accent}"/>'
            f'<rect x="27.8" y="17.8" width="6.2" height="5.8" rx="1.2" fill="{accent}"/>'
            f'<path d="M14.5 33.2h35c-1.5 9.5-7.6 14.3-18.3 14.3-10.5 0-15.6-4.5-16.7-14.3Z" fill="{fg}"/>'
        )
        hi = f'<circle cx="22.5" cy="39.5" r="1.8" fill="#1D4B9E"/>'
        return base, base + hi

    if name == "steam":
        base = (
            f'<path d="M22.5 23.5h19c3.2 0 5.6 2 6.5 5.2l2.4 9.5c1.1 4.4-2.9 7.8-6.8 5.2l-5.2-3.7H25.6l-5.2 3.7c-3.9 2.6-7.9-.8-6.8-5.2l2.4-9.5c.9-3.2 3.3-5.2 6.5-5.2Z" fill="{fg}"/>'
        )
        hi = (
            f'<path d="M21 31.5h7.2M24.6 27.9v7.2" fill="none" stroke="#1B499B" stroke-width="2.6" stroke-linecap="round"/>'
            f'<circle cx="40.2" cy="29.8" r="2" fill="#1B499B"/>'
            f'<circle cx="43.8" cy="33.4" r="2" fill="#1B499B"/>'
        )
        return base, base + hi

    if name == "steam_direct":
        base = (
            f'<path d="M21.5 22h18c3 0 5.3 1.9 6.1 4.9l2 8c1 4.1-2.7 7.2-6.3 4.8l-4.6-3.2H24.3l-4.6 3.2c-3.6 2.4-7.3-.7-6.3-4.8l2-8c.8-3 3.1-4.9 6.1-4.9Z" fill="{fg}"/>'
        )
        hi = (
            f'<path d="M20 29.8h6.4M23.2 26.6v6.4" fill="none" stroke="#10695C" stroke-width="2.4" stroke-linecap="round"/>'
            f'<circle cx="38.3" cy="28.4" r="1.8" fill="#10695C"/>'
            f'<circle cx="41.5" cy="31.5" r="1.8" fill="#10695C"/>'
            f'<circle cx="45.5" cy="45.5" r="6.6" fill="#0B4F49" stroke="{fg}" stroke-width="1.7"/>'
            f'<path d="M42.6 45.6 44.6 47.6 48.6 43.4" fill="none" stroke="#9BF2D4" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>'
        )
        return base, base + hi

    if name == "brew":
        base = (
            f'<path d="M18 26.5h22v13a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8Z" fill="{fg}" opacity=".90"/>'
            f'<path d="M40 29h4.6a4.4 4.4 0 0 1 0 8.8H40" fill="none" stroke="{fg}" stroke-width="3.4" stroke-linecap="round"/>'
            f'<path d="M17.2 26.5a5 5 0 0 1 6.4-5.2 5.8 5.8 0 0 1 10.8 0 5 5 0 0 1 6.4 5.2Z" fill="#FFFDF8"/>'
        )
        hi = f'<path d="M24.8 32v9.5M33.2 32v9.5" fill="none" stroke="#B76917" stroke-width="2.6" stroke-linecap="round"/>'
        return base, base + hi

    raise ValueError(f"Unknown glyph: {name}")


def build_svg(ident, meta):
    glaze = meta["glaze"]
    c1, c2, c3, outer_rim, inner_wire, fg, accent, is_light = GLAZES[glaze]
    emblem = meta["glyph"]

    wire_opacity = "0.42" if is_light else "0.24"
    spec_opacity = "0.45" if is_light else "0.20"
    rim_opacity = "0.75" if is_light else "0.50"

    if emblem.startswith("region:"):
        _, code, mode = emblem.split(":")
        # Crisp bold vector monogram centered in upper-middle band
        ch1, ch2 = code[0], code[1]
        monogram = (
            f'<g fill="none" stroke="{fg}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">'
            f'<path transform="translate(17.0 16.5) scale(1.12 1.12)" d="{LETTERS[ch1]}"/>'
            f'<path transform="translate(34.2 16.5) scale(1.12 1.12)" d="{LETTERS[ch2]}"/>'
            f'</g>'
        )
        shadow = f'<g transform="translate(0 1.5)" opacity="0.22">{monogram.replace(fg, "#000000")}</g>'

        # Distinct bottom bar: left register lines + right jewel status badge (health=mint check, latency=gold bolt)
        if mode == "health":
            badge = (
                f'<path d="M15 47.5h13" fill="none" stroke="{fg}" stroke-opacity="0.45" stroke-width="2.2" stroke-linecap="round"/>'
                f'<rect x="34" y="40.5" width="16" height="13.5" rx="6.75" fill="#0A1818" fill-opacity="0.48" stroke="#8CF2CE" stroke-opacity="0.65" stroke-width="1.2"/>'
                f'<path d="M38.6 47.4 41.1 49.9 45.8 44.8" fill="none" stroke="#8CF2CE" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'
            )
        else:
            badge = (
                f'<path d="M15 49.5v-3.5M19.5 49.5v-5.5M24 49.5v-7.5" fill="none" stroke="{fg}" stroke-opacity="0.52" stroke-width="2.1" stroke-linecap="round"/>'
                f'<rect x="34" y="40.5" width="16" height="13.5" rx="6.75" fill="#1D1508" fill-opacity="0.52" stroke="#FFD873" stroke-opacity="0.72" stroke-width="1.2"/>'
                f'<path d="M43.2 42.6 39.4 47.5h3.2l-1.4 4.4 4.2-5.2h-3.1Z" fill="#FFD873"/>'
            )
        content = shadow + monogram + badge
    else:
        sh_raw, main_raw = glyph_art(emblem, fg, accent, is_light)
        sh_opacity = "0.10" if is_light else "0.22"
        shadow = f'<g transform="translate(0 1.4)" opacity="{sh_opacity}">{sh_raw}</g>'
        content = shadow + main_raw

    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
<defs>
  <linearGradient id="bg" x1="12%" y1="6%" x2="88%" y2="94%">
    <stop offset="0%" stop-color="{c1}"/>
    <stop offset="52%" stop-color="{c2}"/>
    <stop offset="100%" stop-color="{c3}"/>
  </linearGradient>
  <radialGradient id="sheen" cx="28%" cy="14%" r="64%">
    <stop offset="0%" stop-color="#ffffff" stop-opacity="{spec_opacity}"/>
    <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
  </radialGradient>
</defs>
<rect x="2" y="2" width="60" height="60" rx="15" fill="url(#bg)"/>
<rect x="2" y="2" width="60" height="60" rx="15" fill="url(#sheen)"/>
<rect x="2.6" y="2.6" width="58.8" height="58.8" rx="14.4" fill="none" stroke="{outer_rim}" stroke-width="1.2" stroke-opacity="{rim_opacity}"/>
<rect x="5" y="5" width="54" height="54" rx="12" fill="none" stroke="{inner_wire}" stroke-width="1" stroke-opacity="{wire_opacity}"/>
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

    # Rasterize to 128x128 transparent RGBA PNG via Chrome CDP (preferred) or Inkscape fallback
    node = shutil.which("node")
    if node and (TOOLS / "render-chrome.mjs").exists():
        try:
            subprocess.run(
                [node, str(TOOLS / "render-chrome.mjs"), "svg", str(svg_dir), str(png_dir)],
                check=True,
            )
            return
        except subprocess.CalledProcessError:
            pass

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

    sys.exit("Need Chrome + Node 22+ (render-chrome.mjs) or Inkscape CLI to rasterize PNGs.")


if __name__ == "__main__":
    main()
