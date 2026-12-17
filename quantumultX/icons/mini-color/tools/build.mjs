#!/usr/bin/env node
// Build custom Mini Color companion SVGs -> 108x108 RGBA PNGs, gallery.json, and preview.png.
// Uses headless Chrome CDP (zero npm dependencies).
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..");
const SVG_DIR = join(ROOT, "svg");
const PNG_DIR = join(ROOT, "png");
const MAP = JSON.parse(readFileSync(join(ROOT, "map.json"), "utf8"));
const BASE_URL = "https://raw.githubusercontent.com/braver-braver/QxRuleSet/main/quantumultX/icons/mini-color/png";

const svgWrap = (defs, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108" width="108" height="108">\n<defs>${defs}</defs>\n${body}\n</svg>\n`;

const linGrad = (id, c1, c2, c3, coords = 'x1="0%" y1="0%" x2="100%" y2="100%"') =>
  `<linearGradient id="${id}" ${coords}>` +
  `<stop offset="0%" stop-color="${c1}"/>` +
  (c3 ? `<stop offset="52%" stop-color="${c2}"/><stop offset="100%" stop-color="${c3}"/>` : `<stop offset="100%" stop-color="${c2}"/>`) +
  `</linearGradient>`;

function buildClaudeSvg() {
  // Authentic Anthropic/Claude 12-spoke organic sunburst in warm peach-terracotta gradient
  const spokes = [];
  const count = 12;
  for (let i = 0; i < count; i++) {
    const angle = i * (360 / count) + 12;
    const len = i % 2 === 0 ? 48 : 42;
    const tipW = i % 2 === 0 ? 5.0 : 4.2;
    const baseW = 2.6;
    spokes.push(
      `<path d="M ${-baseW} -9 L ${-tipW} ${-len + 5} Q 0 ${-len - 2} ${tipW} ${-len + 5} L ${baseW} -9 Z" transform="translate(54 54) rotate(${angle.toFixed(1)})"/>`
    );
  }
  return svgWrap(
    linGrad("g", "#FBB380", "#E87A48", "#D05628"),
    `<g fill="url(#g)">\n<circle cx="54" cy="54" r="13"/>\n${spokes.join("\n")}\n</g>`
  );
}

const CUSTOM_SVGS = {
  claude: buildClaudeSvg(),

  gemini: svgWrap(
    linGrad("g", "#38C8FF", "#6366F1", "#A855F7", 'x1="8%" y1="8%" x2="92%" y2="92%"'),
    `<path fill="url(#g)" d="M54 4 C54 34 74 54 104 54 C74 54 54 74 54 104 C54 74 34 54 4 54 C34 54 54 34 54 4 Z"/>`
  ),

  antigravity: svgWrap(
    linGrad("g", "#22D3EE", "#5B6CF9", "#9333EA", 'x1="10%" y1="5%" x2="90%" y2="95%"') +
    linGrad("dot", "#67E8F9", "#38BDF8"),
    `<path fill="url(#g)" d="M54 8 C59.5 8 63.5 11.5 66 17 L97 86 C99.5 91.5 96.8 97 91 98.5 C86 99.8 81.5 97 79 92 L67 66 C63 57 59 53 54 53 C49 53 45 57 41 66 L29 92 C26.5 97 22 99.8 17 98.5 C11.2 97 8.5 91.5 11 86 L42 17 C44.5 11.5 48.5 8 54 8 Z"/>` +
    `<circle cx="54" cy="83" r="10.5" fill="url(#dot)"/>`
  ),

  grok: svgWrap(
    linGrad("g", "#9CAAB8", "#64748B", "#3B4656", 'x1="10%" y1="10%" x2="90%" y2="90%"'),
    // Authentic bold orbital ring with dynamic diagonal slash (xAI Grok style)
    `<path fill="url(#g)" fill-rule="evenodd" d="M54 10 C78.3 10 98 29.7 98 54 C98 78.3 78.3 98 54 98 C29.7 98 10 78.3 10 54 C10 29.7 29.7 10 54 10 Z M54 24 C37.4 24 24 37.4 24 54 C24 70.6 37.4 84 54 84 C70.6 84 84 70.6 84 54 C84 37.4 70.6 24 54 24 Z"/>` +
    `<path fill="url(#g)" d="M97 9 C100.5 12.5 100.5 18 97 21.5 L21.5 97 C18 100.5 12.5 100.5 9 97 C5.5 93.5 5.5 88 9 84.5 L84.5 9 C88 5.5 93.5 5.5 97 9 Z"/>`
  ),

  "ai-safe": svgWrap(
    linGrad("g", "#6366F1", "#3B82F6", "#06B6D4", 'x1="10%" y1="5%" x2="90%" y2="95%"'),
    `<path fill="url(#g)" d="M54 6 L94 21 C96.5 22 98 24.4 98 27 L98 54 C98 78.5 79.5 95.5 56.2 102.3 C54.8 102.7 53.2 102.7 51.8 102.3 C28.5 95.5 10 78.5 10 54 L10 27 C10 24.4 11.5 22 14 21 Z"/>` +
    `<path fill="#FFFFFF" d="M54 27 C54 42 64 52 79 52 C64 52 54 62 54 77 C54 62 44 52 29 52 C44 52 54 42 54 27 Z"/>`
  ),

  "ai-update": svgWrap(
    linGrad("g", "#9354F7", "#5B7CFA", "#22B8CF", 'x1="5%" y1="5%" x2="95%" y2="95%"'),
    `<path fill="none" stroke="url(#g)" stroke-width="12" stroke-linecap="round" d="M89.5 34 A41 41 0 1 0 94.5 60"/>` +
    `<path fill="url(#g)" d="M97 16 L97 41 L72 37 Z"/>` +
    `<path fill="url(#g)" d="M54 31 C54 44 63 53 76 53 C63 53 54 62 54 75 C54 62 45 53 32 53 C45 53 54 44 54 31 Z"/>`
  ),

  github: svgWrap(
    linGrad("g", "#A2B0C4", "#6D7D94", "#475569", 'x1="10%" y1="5%" x2="90%" y2="95%"'),
    // Authentic GitHub Octocat circle cutout on transparent RGBA
    `<path fill="url(#g)" fill-rule="evenodd" d="M54 4 C26.4 4 4 26.4 4 54 C4 76.1 18.3 94.8 38.2 101.4 C40.7 101.9 41.6 100.3 41.6 99 C41.6 97.8 41.5 93.8 41.5 89.5 C27.6 92.5 24.7 83.6 24.7 83.6 C22.4 77.9 19.1 76.3 19.1 76.3 C14.6 73.2 19.4 73.3 19.4 73.3 C24.4 73.7 27.1 78.5 27.1 78.5 C31.6 86.2 38.9 84 41.8 82.7 C42.2 79.4 43.5 77.2 44.9 75.9 C33.8 74.6 22.1 70.3 22.1 51.2 C22.1 45.8 24 41.3 27.2 37.9 C26.7 36.6 25 31.6 27.7 24.7 C27.7 24.7 31.9 23.4 41.5 29.9 C45.5 28.8 49.8 28.2 54 28.2 C58.2 28.2 62.5 28.8 66.5 29.9 C76.1 23.4 80.3 24.7 80.3 24.7 C83 31.6 81.3 36.6 80.8 37.9 C84 41.3 85.9 45.8 85.9 51.2 C85.9 70.4 74.2 74.6 63.1 75.9 C64.9 77.4 66.5 80.5 66.5 85.2 C66.5 91.9 66.4 97.3 66.4 99 C66.4 100.3 67.3 101.9 69.9 101.4 C89.7 94.8 104 76.1 104 54 C104 26.4 81.6 4 54 4 Z"/>`
  ),

  "github-pages": svgWrap(
    linGrad("g", "#A2B0C4", "#6D7D94", "#475569", 'x1="10%" y1="5%" x2="90%" y2="95%"') +
    linGrad("b", "#FBBF24", "#F97316", null, 'x1="0%" y1="0%" x2="100%" y2="100%"') +
    `<mask id="cut"><rect width="108" height="108" fill="white"/><circle cx="82" cy="82" r="26" fill="black"/></mask>`,
    `<g mask="url(#cut)"><path fill="url(#g)" fill-rule="evenodd" d="M51 6 C25.6 6 5 26.6 5 52 C5 72.3 18.2 89.5 36.5 95.6 C38.8 96.1 39.6 94.6 39.6 93.4 C39.6 92.3 39.5 88.6 39.5 84.7 C26.7 87.4 24 79.3 24 79.3 C21.9 74 18.9 72.5 18.9 72.5 C14.7 69.7 19.2 69.8 19.2 69.8 C23.8 70.1 26.3 74.5 26.3 74.5 C30.4 81.6 37.1 79.6 39.8 78.4 C40.2 75.4 41.4 73.3 42.7 72.1 C32.5 70.9 21.7 67 21.7 49.4 C21.7 44.4 23.4 40.3 26.4 37.2 C25.9 36 24.4 31.4 26.8 25 C26.8 25 30.7 23.8 39.5 29.8 C43.2 28.8 47.1 28.2 51 28.2 C54.9 28.2 58.8 28.8 62.5 29.8 C71.3 23.8 75.2 25 75.2 25 C77.6 31.4 76.1 36 75.6 37.2 C78.6 40.3 80.3 44.4 80.3 49.4 C80.3 67.1 69.5 70.9 59.3 72.1 C61 73.5 62.5 76.3 62.5 80.7 C62.5 86.9 62.4 91.8 62.4 93.4 C62.4 94.6 63.2 96.1 65.6 95.6 C83.8 89.5 97 72.3 97 52 C97 26.6 76.4 6 51 6 Z"/></g>` +
    `<circle cx="82" cy="82" r="22" fill="url(#b)"/>` +
    `<rect x="72" y="72" width="20" height="4.2" rx="2.1" fill="#FFFFFF"/>` +
    `<rect x="72" y="79.9" width="20" height="4.2" rx="2.1" fill="#FFFFFF"/>` +
    `<rect x="72" y="87.8" width="13" height="4.2" rx="2.1" fill="#FFFFFF"/>`
  ),

  steam: svgWrap(
    linGrad("g", "#38A5F8", "#1E6BC8", "#133269", 'x1="15%" y1="5%" x2="85%" y2="95%"') +
    `<clipPath id="c"><circle cx="54" cy="54" r="50"/></clipPath>`,
    `<circle cx="54" cy="54" r="50" fill="url(#g)"/>` +
    `<g clip-path="url(#c)" fill="#FFFFFF">` +
      `<circle cx="71" cy="40" r="19"/>` +
      `<circle cx="71" cy="40" r="12.2" fill="url(#g)"/>` +
      `<circle cx="71" cy="40" r="7.8" fill="#FFFFFF"/>` +
      `<polygon points="56,31 79,54 54,75 40,61"/>` +
      `<circle cx="44" cy="70" r="13.5"/>` +
      `<circle cx="44" cy="70" r="8.2" fill="url(#g)"/>` +
      `<circle cx="44" cy="70" r="4.6" fill="#FFFFFF"/>` +
      `<path d="M0 54 L46 73 L41 84 L-4 65 Z"/>` +
    `</g>`
  ),

  "steam-direct": svgWrap(
    linGrad("g", "#34D399", "#10B981", "#0F766E", 'x1="15%" y1="5%" x2="85%" y2="95%"') +
    `<clipPath id="c"><circle cx="54" cy="54" r="50"/></clipPath>`,
    `<circle cx="54" cy="54" r="50" fill="url(#g)"/>` +
    `<g clip-path="url(#c)" fill="#FFFFFF">` +
      `<circle cx="71" cy="40" r="19"/>` +
      `<circle cx="71" cy="40" r="12.2" fill="url(#g)"/>` +
      `<circle cx="71" cy="40" r="7.8" fill="#FFFFFF"/>` +
      `<polygon points="56,31 79,54 54,75 40,61"/>` +
      `<circle cx="44" cy="70" r="13.5"/>` +
      `<circle cx="44" cy="70" r="8.2" fill="url(#g)"/>` +
      `<circle cx="44" cy="70" r="4.6" fill="#FFFFFF"/>` +
      `<path d="M0 54 L46 73 L41 84 L-4 65 Z"/>` +
    `</g>`
  ),

  wechat: svgWrap(
    linGrad("g1", "#5BE879", "#22C55E", "#15803D", 'x1="10%" y1="10%" x2="90%" y2="90%"') +
    linGrad("g2", "#86EFAC", "#2BD469", "#16A34A", 'x1="0%" y1="0%" x2="100%" y2="100%"') +
    `<mask id="wcut"><rect width="108" height="108" fill="white"/><ellipse cx="70" cy="68" rx="35" ry="29.5" fill="black"/></mask>`,
    `<g mask="url(#wcut)">` +
      `<ellipse cx="42" cy="44" rx="36" ry="30" fill="url(#g1)"/>` +
      `<path fill="url(#g1)" d="M18 66 L12 83 L32 72 Z"/>` +
      `<circle cx="30" cy="39" r="4.5" fill="#FFFFFF"/>` +
      `<circle cx="53" cy="39" r="4.5" fill="#FFFFFF"/>` +
    `</g>` +
    `<ellipse cx="70" cy="68" rx="31" ry="25.5" fill="url(#g2)"/>` +
    `<path fill="url(#g2)" d="M89 86 L96 100 L77 91 Z"/>` +
    `<circle cx="60" cy="64" r="3.8" fill="#FFFFFF"/>` +
    `<circle cx="80" cy="64" r="3.8" fill="#FFFFFF"/>`
  ),

  docker: svgWrap(
    linGrad("g", "#38BDF8", "#2596F3", "#1D63DC", 'x1="10%" y1="10%" x2="90%" y2="90%"'),
    `<g fill="url(#g)">` +
      // Containers
      `<rect x="19" y="38" width="11.5" height="10.5" rx="2"/>` +
      `<rect x="33" y="38" width="11.5" height="10.5" rx="2"/>` +
      `<rect x="47" y="38" width="11.5" height="10.5" rx="2"/>` +
      `<rect x="61" y="38" width="11.5" height="10.5" rx="2"/>` +
      `<rect x="33" y="25" width="11.5" height="10.5" rx="2"/>` +
      `<rect x="47" y="25" width="11.5" height="10.5" rx="2"/>` +
      `<rect x="61" y="25" width="11.5" height="10.5" rx="2"/>` +
      `<rect x="47" y="12" width="11.5" height="10.5" rx="2"/>` +
      // Whale body & tail
      `<path d="M101.5 52.5 C98 49.8 92 49.4 88 50.8 C87 45 83.2 40.5 79.5 38 C76.8 41.5 75.5 47.5 77.5 52.5 C74 54.5 68.5 55.5 63.5 55.5 L7.5 55.5 C5.8 55.5 5 57.5 5.2 60 C6.8 79 20.5 92 43.5 92 C69.5 92 86.5 78.5 92.8 60.8 C96.5 61 101 59.8 103.5 55.5 C104.2 54.3 103.2 53.5 101.5 52.5 Z"/>` +
    `</g>` +
    `<circle cx="28" cy="69" r="3.6" fill="#FFFFFF"/>`
  ),

  vercel: svgWrap(
    linGrad("g", "#D0D7E2", "#8E9BAE", "#556274", 'x1="20%" y1="5%" x2="85%" y2="95%"'),
    `<path fill="url(#g)" d="M54 11 C55.6 11 57.1 11.9 57.9 13.3 L101.4 89.2 C102.9 91.9 101 95 97.9 95 L10.1 95 C7 95 5.1 91.9 6.6 89.2 L50.1 13.3 C50.9 11.9 52.4 11 54 11 Z"/>`
  ),

  homebrew: svgWrap(
    linGrad("beer", "#FDE047", "#F59E0B", "#D97706", 'x1="15%" y1="15%" x2="85%" y2="95%"') +
    linGrad("foam", "#FFF8EE", "#E9EEF5", "#C4CFD9", 'x1="20%" y1="0%" x2="80%" y2="100%"'),
    // Mug handle
    `<path fill="none" stroke="url(#beer)" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" d="M74 44 L88 44 C94 44 97 48 97 54 L97 72 C97 78 94 82 88 82 L74 82"/>` +
    // Beer mug body
    `<rect x="16" y="34" width="60" height="66" rx="11" fill="url(#beer)"/>` +
    // Subtle flutes
    `<rect x="30" y="48" width="7" height="38" rx="3.5" fill="#FFFFFF" opacity="0.35"/>` +
    `<rect x="46" y="48" width="7" height="38" rx="3.5" fill="#FFFFFF" opacity="0.35"/>` +
    `<rect x="61" y="48" width="6" height="38" rx="3" fill="#FFFFFF" opacity="0.28"/>` +
    // Fluffy foam head with subtle warm-cool definition for both Light and Dark UI
    `<path fill="url(#foam)" stroke="#B8C4D0" stroke-width="1.4" stroke-linejoin="round" d="M23 39 C15 39 11 33 13 26 C14.5 21 19 18 24 19 C27 11 35 7 44 9 C50 6 60 8 64 15 C71 14 78 19 78 27 C78 34 73 39 66 39 L66 47 C66 50.5 63.5 53 60 53 C56.5 53 54 50.5 54 47 L54 39 Z"/>`
  ),

  "bilibili-video": svgWrap(
    linGrad("g", "#FF85B3", "#FB5889", "#E12E68", 'x1="10%" y1="10%" x2="90%" y2="90%"'),
    // Authentic Bilibili little TV outline in sakura-pink with crisp play button inside
    `<path fill="url(#g)" d="M32.5 10.5 C34.8 8.3 38.5 8.5 40.6 10.9 L49 20.5 L59 20.5 L67.4 10.9 C69.5 8.5 73.2 8.3 75.5 10.5 C77.8 12.7 77.7 16.4 75.4 18.6 L73.5 20.5 L83 20.5 C94 20.5 102 28.5 102 39.5 L102 79.5 C102 90.5 94 98.5 83 98.5 L25 98.5 C14 98.5 6 90.5 6 79.5 L6 39.5 C6 28.5 14 20.5 25 20.5 L34.5 20.5 L32.6 18.6 C30.3 16.4 30.2 12.7 32.5 10.5 Z M25 32.5 C21 32.5 18 35.5 18 39.5 L18 79.5 C18 83.5 21 86.5 25 86.5 L83 86.5 C87 86.5 90 83.5 90 79.5 L90 39.5 C90 35.5 87 32.5 83 32.5 Z"/>` +
    `<path fill="url(#g)" d="M44 45.5 C44 42.5 47.3 40.7 49.9 42.2 L72.5 55.7 C75 57.2 75 60.8 72.5 62.3 L49.9 75.8 C47.3 77.3 44 75.5 44 72.5 Z"/>`
  ),

  "bilibili-pcdn": svgWrap(
    linGrad("g", "#F87171", "#EF4444", "#B91C1C", 'x1="10%" y1="10%" x2="90%" y2="90%"'),
    `<path fill="url(#g)" d="M32.5 10.5 C34.8 8.3 38.5 8.5 40.6 10.9 L49 20.5 L59 20.5 L67.4 10.9 C69.5 8.5 73.2 8.3 75.5 10.5 C77.8 12.7 77.7 16.4 75.4 18.6 L73.5 20.5 L83 20.5 C94 20.5 102 28.5 102 39.5 L102 79.5 C102 90.5 94 98.5 83 98.5 L25 98.5 C14 98.5 6 90.5 6 79.5 L6 39.5 C6 28.5 14 20.5 25 20.5 L34.5 20.5 L32.6 18.6 C30.3 16.4 30.2 12.7 32.5 10.5 Z M25 32.5 C21 32.5 18 35.5 18 39.5 L18 79.5 C18 83.5 21 86.5 25 86.5 L83 86.5 C87 86.5 90 83.5 90 79.5 L90 39.5 C90 35.5 87 32.5 83 32.5 Z"/>` +
    `<path fill="url(#g)" d="M36 45 L44 37 L72 65 L64 73 Z"/>` +
    `<path fill="url(#g)" d="M64 37 L72 45 L44 73 L36 65 Z"/>`
  ),

  "apple-update": svgWrap(
    linGrad("ag", "#D8DCE2", "#B2B7C0", "#898E96", 'x1="15%" y1="5%" x2="85%" y2="95%"') +
    linGrad("bg", "#38BDF8", "#2563EB", null, 'x1="0%" y1="0%" x2="100%" y2="100%"') +
    `<mask id="acut"><rect width="108" height="108" fill="white"/><circle cx="82" cy="82" r="25" fill="black"/></mask>`,
    `<g mask="url(#acut)" fill="url(#ag)">` +
      // Authentic Apple leaf + body
      `<path d="M67 4 C61.5 4.3 55 8 51.3 12.8 C48 16.8 45.2 23.2 46.1 29.2 C52.2 29.6 58.6 25.8 62.3 21.2 C65.9 16.7 68.1 10.6 67 4 Z"/>` +
      `<path d="M84 56 C83.9 44.8 93.2 39.3 93.6 39 C88.3 31.3 80.1 30.2 77.2 30 C70.3 29.3 63.6 34.1 60.1 34.1 C56.5 34.1 51.1 30.1 45.3 30.2 C37.8 30.3 30.8 34.6 27 41.3 C19.1 55 25 75.3 32.6 86.3 C36.4 91.7 40.9 97.7 46.8 97.5 C52.5 97.3 54.7 93.8 61.6 93.8 C68.5 93.8 70.5 97.5 76.5 97.4 C82.7 97.3 86.6 91.9 90.3 86.5 C94.7 80.2 96.5 74.1 96.6 73.8 C96.4 73.7 84.1 69 84 56 Z"/>` +
    `</g>` +
    `<circle cx="82" cy="82" r="21" fill="url(#bg)"/>` +
    `<path fill="none" stroke="#FFFFFF" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round" d="M82 91 L82 73 M74 80 L82 72 L90 80"/>`
  ),

  "adblock-limbo": svgWrap(
    linGrad("g", "#FB7185", "#E11D48", "#9F1239", 'x1="10%" y1="5%" x2="90%" y2="95%"'),
    `<path fill="url(#g)" d="M54 6 L94 21 C96.5 22 98 24.4 98 27 L98 54 C98 78.5 79.5 95.5 56.2 102.3 C54.8 102.7 53.2 102.7 51.8 102.3 C28.5 95.5 10 78.5 10 54 L10 27 C10 24.4 11.5 22 14 21 Z"/>` +
    `<rect x="31" y="46" width="46" height="13" rx="6.5" fill="#FFFFFF"/>`
  ),
};

function findChrome() {
  for (const p of [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
  ].filter(Boolean)) {
    if (existsSync(p)) return p;
  }
  throw new Error("Chrome binary not found");
}

async function withChrome(fn) {
  const chrome = spawn(
    findChrome(),
    ["--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars", "--remote-debugging-port=0", "--window-size=1280,1024", "about:blank"],
    { stdio: ["ignore", "pipe", "pipe"] }
  );
  try {
    const wsUrl = await new Promise((res, rej) => {
      let buf = "";
      const t = setTimeout(() => rej(new Error("Chrome timeout: " + buf)), 15000);
      chrome.stderr.on("data", (d) => {
        buf += d.toString();
        const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (m) { clearTimeout(t); res(m[1]); }
      });
    });
    const base = wsUrl.replace(/^ws:\/\//, "http://").replace(/\/devtools\/browser\/.*$/, "");
    const page = (await (await fetch(base + "/json/list")).json()).find((t) => t.type === "page");
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((r, rej) => { ws.onopen = r; ws.onerror = rej; });
    let seq = 1;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const id = seq++;
      const handler = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.id !== id) return;
        ws.removeEventListener("message", handler);
        msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
      };
      ws.addEventListener("message", handler);
      ws.send(JSON.stringify({ id, method, params }));
    });
    await send("Page.enable");
    await fn(send);
    ws.close();
  } finally {
    chrome.kill("SIGKILL");
  }
}

mkdirSync(SVG_DIR, { recursive: true });
mkdirSync(PNG_DIR, { recursive: true });

for (const [id, svg] of Object.entries(CUSTOM_SVGS)) {
  writeFileSync(join(SVG_DIR, `${id}.svg`), svg, "utf8");
}

await withChrome(async (send) => {
  await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  await send("Emulation.setDeviceMetricsOverride", { width: 108, height: 108, deviceScaleFactor: 1, mobile: false });

  for (const [id, svg] of Object.entries(CUSTOM_SVGS)) {
    const html = `<!doctype html><html><body style="margin:0;background:transparent;width:108px;height:108px;overflow:hidden">${svg}</body></html>`;
    await send("Page.navigate", { url: "data:text/html;charset=utf-8," + encodeURIComponent(html) });
    await new Promise((r) => setTimeout(r, 35));
    const { data } = await send("Page.captureScreenshot", {
      format: "png",
      fromSurface: true,
      clip: { x: 0, y: 0, width: 108, height: 108, scale: 1 },
    });
    writeFileSync(join(PNG_DIR, `${id}.png`), Buffer.from(data, "base64"));
  }

  // Build gallery.json
  const gallery = {
    name: MAP.name,
    description: MAP.description,
    icons: Object.entries(MAP.icons).map(([id, meta]) => ({
      name: meta.label,
      url: `${BASE_URL}/${id}.png`,
    })),
  };
  writeFileSync(join(ROOT, "gallery.json"), JSON.stringify(gallery, null, 2) + "\n", "utf8");

  // Render high-res Light + Dark preview.png
  const entries = Object.entries(MAP.icons).map(([id, meta]) => {
    const b64 = readFileSync(join(PNG_DIR, `${id}.png`)).toString("base64");
    return { id, label: meta.label, src: `data:image/png;base64,${b64}`, custom: meta.source === "custom" };
  });
  const cardHtml = (e) =>
    `<div class="card"><img src="${e.src}" width="44" height="44"/><div class="lbl">${e.label}</div></div>`;
  const previewHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif; }
    body { margin: 0; padding: 28px 32px; background: #14161A; color: #F1F5F9; width: 1200px; }
    .hdr { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 18px; }
    .hdr h1 { margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.02em; }
    .hdr span { font-size: 12px; color: #94A3B8; letter-spacing: 0.08em; text-transform: uppercase; }
    .grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 10px; margin-bottom: 22px; }
    .card { background: #1E2128; border: 1px solid rgba(255,255,255,0.06); border-radius: 14px; padding: 14px 8px 11px; display: flex; flex-direction: column; align-items: center; gap: 8px; }
    .card img { display: block; width: 44px; height: 44px; }
    .lbl { font-size: 11px; color: #CBD5E1; text-align: center; white-space: nowrap; }
    .bars { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .bar { border-radius: 14px; padding: 14px 18px; }
    .bar.light { background: #FFFFFF; color: #1E293B; }
    .bar.dark { background: #1C1C1E; color: #E2E8F0; border: 1px solid rgba(255,255,255,0.08); }
    .bar-title { font-size: 10px; font-weight: 600; letter-spacing: 0.1em; opacity: 0.6; margin-bottom: 10px; }
    .row { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; }
    .item { display: flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 500; }
    .item img { width: 24px; height: 24px; }
  </style></head><body>
    <div class="hdr"><h1>QxRuleSet · Mini Color</h1><span>42 ICONS · 108PX RGBA · ORZ-3/MINI COLOR STYLE</span></div>
    <div class="grid">${entries.map(cardHtml).join("")}</div>
    <div class="bars">
      <div class="bar light"><div class="bar-title">LIGHT UI / 24 PX</div><div class="row">${
        ["openai","claude","gemini","antigravity","grok","ai-safe","google","github","bilibili","bilibili-video","steam","wechat","docker","vercel","homebrew","hk","tw","us"].map((id) => {
          const e = entries.find((x) => x.id === id);
          return `<div class="item"><img src="${e.src}"/>${e.label}</div>`;
        }).join("")
      }</div></div>
      <div class="bar dark"><div class="bar-title">DARK UI / 24 PX</div><div class="row">${
        ["openai","claude","gemini","antigravity","grok","ai-safe","google","github","bilibili","bilibili-video","steam","wechat","docker","vercel","homebrew","hk","tw","us"].map((id) => {
          const e = entries.find((x) => x.id === id);
          return `<div class="item"><img src="${e.src}"/>${e.label}</div>`;
        }).join("")
      }</div></div>
    </div>
  </body></html>`;

  const previewHtmlPath = join(ROOT, "tools", ".preview.tmp.html");
  writeFileSync(previewHtmlPath, previewHtml, "utf8");
  await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 20, g: 22, b: 26, a: 1 } });
  await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 860, deviceScaleFactor: 2, mobile: false });
  await send("Page.navigate", { url: "file://" + previewHtmlPath });
  await new Promise((r) => setTimeout(r, 150));
  const { contentSize } = await send("Page.getLayoutMetrics");
  const h = Math.ceil(contentSize.height);
  await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: h, deviceScaleFactor: 2, mobile: false });
  await new Promise((r) => setTimeout(r, 50));
  const { data: previewData } = await send("Page.captureScreenshot", {
    format: "png",
    fromSurface: true,
    clip: { x: 0, y: 0, width: 1200, height: h, scale: 1 },
  });
  writeFileSync(join(ROOT, "preview.png"), Buffer.from(previewData, "base64"));
  const { unlinkSync } = await import("node:fs");
  unlinkSync(previewHtmlPath);
  console.log(`Built ${Object.keys(CUSTOM_SVGS).length} custom icons, gallery.json (${gallery.icons.length} icons), and preview.png (${1200}x${h}@2x).`);
});
