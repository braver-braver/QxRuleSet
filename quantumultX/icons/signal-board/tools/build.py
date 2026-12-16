#!/usr/bin/env python3
"""Regenerate QX Signal icon artwork. Requires Inkscape; no network or fonts."""
from pathlib import Path
import json, re, subprocess
ROOT = Path(__file__).resolve().parents[1]
palette = {'mint':'#84efce','cyan':'#87dfff','lilac':'#c7b7ff','peach':'#ffb6a2','amber':'#ffd479','rose':'#ffa5c8'}
# Original pictograms on a 64-unit canvas. Bare strings are stroke paths.
art = {
'globe':'<circle cx="32" cy="31" r="16"/><ellipse cx="32" cy="31" rx="7" ry="16"/><path d="M17 31h30"/>',
'cross':'M15 24h30l-6-6 M49 38H19l6 6 M45 24l-6 6 M19 38l6-6',
'latency':'M15 38a17 17 0 0 1 34 0 M32 36l9-10 M19 29l3 2 M32 22v3 M43 31l3-2',
'all':'M15 41V31m11 10V25m11 16V20m11 21V15',
'ai':'M32 14c1 11 6 16 17 17-11 1-16 6-17 17-1-11-6-16-17-17 11-1 16-6 17-17Z',
'shield':'M32 14l14 6v11c0 8-6 14-14 17-8-3-14-9-14-17V20Z M25 31l5 5 9-10',
'block':'M25 15h14l9 9v14l-9 9H25l-9-9V24Z M23 40l18-18',
'music':'M27 41V22l17-5v19 M27 40c-2-5-12-3-12 2s12 5 12-2Zm17-5c-2-5-12-3-12 2s12 5 12-2Z',
'bili':'<rect x="15" y="23" width="34" height="22" rx="5"/><path d="m23 16 6 7m12-7-6 7m-11 12 4-3m12 3-4-3m-5 7h2"/>',
'video':'<rect x="15" y="20" width="34" height="24" rx="5"/><path d="m29 26 10 6-10 6Z"/>',
'social':'M15 18h24v17H27l-7 6v-6h-5Z M42 26h7v17h-5v5l-7-5h-9v-4 M21 26h12',
'media':'M19 18v28h26V18Z M19 25h26m-26 14h26m-18-8h10m-10 4h6',
'search':'<circle cx="28" cy="27" r="12"/><path d="m37 36 10 10"/>',
'bing':'M16 19h15m-15 8h10m-10 8h8 <circle cx="36" cy="32" r="9"/>',
'window':'M16 16h32v30H16Z M32 16v30 M16 31h32',
'git':'M25 21v20m0-10h8a8 8 0 0 0 8-8 <circle cx="25" cy="18" r="3"/><circle cx="25" cy="44" r="3"/><circle cx="41" cy="20" r="3"/>',
'apple':'M32 23c-10-8-19 0-15 12 3 9 8 12 15 8 7 4 12 1 15-8 4-12-5-20-15-12Zm0-1c0-6 3-9 9-10',
'tv':'<rect x="16" y="20" width="32" height="23" rx="4"/><path d="M25 48h14 M28 27v8l9-4Z"/>',
'play':'M22 17v30l25-15Z',
'openai':'M32 15l15 8v17l-15 8-15-8V23Z M17 23l15 9 15-9m-15 9v16',
'claude':'M32 14v8m0 19v8m-18-17h8m20 0h8m-31-13 6 6m14 14 6 6m0-26-6 6m-14 14-6 6 M32 25v14m-7-7h14',
'gemini':'M26 15c0 9 6 15 15 15-9 0-15 6-15 15 0-9-6-15-15-15 9 0 15-6 15-15Z M46 18v12m-6-6h12',
'grok':'M21 44l22-24 M39 16a15 15 0 0 0-22 17 M26 47a15 15 0 0 0 21-17',
'anti':'M32 14l13 21H19Z M24 40l-4 7m12-7v9m8-9 4 7',
'update':'M18 34a14 14 0 1 1 5 8 M18 23v11h10 M32 24v9l6 4',
'pages':'M21 15h15l8 8v24H21Z M36 15v8h8 M27 31h11m-11 7h11',
'direct':'M15 42h12l17-19 M35 23h9v9',
'wechat':'<ellipse cx="24" cy="27" rx="10" ry="8"/><ellipse cx="39" cy="35" rx="10" ry="8"/><path d="m17 33-3 4m30 5 4 4"/>',
'vercel':'M16 40l16-25 16 25Z M23 47h18',
'docker':'M15 32h33c-2 9-7 13-17 13-11 0-15-4-16-13Z M21 32v-7h7v7m0 0V18h7v14m0 0v-7h7v7',
'steam':'M22 24h20l6 15c2 6-3 9-8 5l-4-5h-8l-4 5c-5 4-10 1-8-5Z M21 32h8m-4-4v8m13-4h1m4 3h1',
'cdn':'<circle cx="32" cy="21" r="5"/><circle cx="20" cy="41" r="5"/><circle cx="44" cy="41" r="5"/><path d="m29 26-7 10m13-10 7 10m-17 5h14"/>',
'pcdn':'M17 18h30v28H17Z M17 31h30m-20-7h11m-11 15h11 M16 48l32-32',
'brew':'M18 23h24v10a11 11 0 0 1-11 11h-2a11 11 0 0 1-11-11Z M42 25h3a5 5 0 0 1 0 10h-3 M25 17l2-4m8 4 2-4 M15 48h34',
'privacy':'M32 15l14 6v10c0 7-5 13-14 17-9-4-14-10-14-17V21Z M25 32h14'
}
# Region codes drawn as vector lettering so SVGs need no platform fonts.
letters={
'A':'M0 16L4 0l4 16M2 10h4','G':'M8 2Q0-3 0 8t8 6V8H5','H':'M0 0v16M8 0v16M0 8h8','J':'M8 0v12q0 6-7 2','K':'M0 0v16M8 0 0 9l8 7','P':'M0 16V0h4a4 4 0 0 1 0 8H0','R':'M0 16V0h4a4 4 0 0 1 0 8H0m3 0 5 8','S':'M8 2Q0-3 0 4c0 5 8 3 8 8q0 7-8 2','T':'M0 0h8M4 0v16','U':'M0 0v11q0 5 4 5t4-5V0','W':'M0 0l1 16 3-8 3 8L8 0'}
pack = json.loads((ROOT/'map.json').read_text())
spec = pack['icons']
for subdir in ('svg', 'png'):
    (ROOT / subdir).mkdir(exist_ok=True)
for ident,d in spec.items():
    c=palette[d['color']]
    emblem=d['glyph']
    if emblem.startswith('region:'):
        _, code, mode = emblem.split(':')
        glyph=''.join(f'<path transform="translate({x} 22) scale(1.18 1)" d="{letters[ch]}"/>' for x,ch in zip((20,34),code))
        lamp=('<path d="m45 44-3 5h4l-3 5" fill="none" stroke="#ffd479" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' if mode=='latency' else '<path d="m42 49 2 2 4-5" fill="none" stroke="#84efce" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>')
        weight=2.8
    else:
        raw=art[emblem]
        # Path + embedded primitives, or a path by itself.
        prefix,sep,tail=raw.partition('<')
        glyph=(f'<path d="{prefix.strip()}"/>' if prefix.strip() else '')+(sep+tail)
        if ident in {'steam-direct','bilibili-video'}:
            lamp='<path d="m42 49 2 2 4-5" fill="none" stroke="#84efce" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>'
        else:
            lamp=f'<circle cx="45" cy="49" r="2.2" fill="{c}"/>'
        weight=3.3
    out=f'''<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
<rect x="2" y="2" width="60" height="60" rx="15" fill="#090f1a"/>
<rect x="3" y="3" width="58" height="58" rx="14" fill="none" stroke="{c}" stroke-width="1.4" stroke-opacity=".52"/>
<path d="M15 53h19m-19-3h9" fill="none" stroke="{c}" stroke-opacity=".35" stroke-width="1.5" stroke-linecap="round"/>
<g fill="none" stroke="{c}" stroke-width="{weight}" stroke-linecap="round" stroke-linejoin="round">{glyph}</g>
{lamp}
</svg>
'''
    src=ROOT/'svg'/f'{ident}.svg'
    dest=ROOT/'png'/f'{ident}.png'
    src.write_text(out)
    subprocess.run(["inkscape", str(src), "--export-width=128", "--export-height=128", "--export-filename="+str(dest)], check=True)
