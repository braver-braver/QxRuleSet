import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { BASE_URL, MAP, applyMiniColor } from "../icons/mini-color/tools/apply.mjs";

const root = new URL("../icons/mini-color/", import.meta.url);
const read = (rel) => readFileSync(new URL(rel, root));

test("Mini Color icon pack has valid 108x108 RGBA PNGs and complete gallery.json", () => {
  const ids = Object.keys(MAP.icons);
  const pngFiles = readdirSync(new URL("png/", root)).filter((f) => f.endsWith(".png")).map((f) => f.slice(0, -4));
  assert.deepEqual(new Set(pngFiles), new Set(ids), "png directory must match map.json icons");

  for (const id of ids) {
    const buf = read(`png/${id}.png`);
    assert.deepEqual(buf.subarray(0, 8), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), id);
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    const bitDepth = buf[24];
    const colorType = buf[25];
    assert.equal(width, 108, `${id}: expected 108px width`);
    assert.equal(height, 108, `${id}: expected 108px height`);
    assert.equal(bitDepth, 8, `${id}: expected 8-bit depth`);
    assert.equal(colorType, 6, `${id}: expected RGBA transparent PNG`);
    if (MAP.icons[id].source === "custom") {
      assert.ok(existsSync(new URL(`svg/${id}.svg`, root)), `missing custom SVG source for ${id}`);
    }
  }

  const gallery = JSON.parse(read("gallery.json").toString("utf8"));
  assert.equal(gallery.icons.length, ids.length);
  for (const [id, meta] of Object.entries(MAP.icons)) {
    const item = gallery.icons.find((x) => x.url === `${BASE_URL}/${id}.png`);
    assert.ok(item, `gallery.json missing ${id}`);
    assert.equal(item.name, meta.label);
  }
});

test("both qx-macos.conf and qx-ios.conf use Mini Color icons cleanly and idempotently", () => {
  for (const file of ["../qx-macos.conf", "../qx-ios.conf"]) {
    const content = readFileSync(new URL(file, import.meta.url), "utf8");
    const { content: reapplied, replaced } = applyMiniColor(content);
    assert.ok(replaced >= 55, `${file}: expected at least 55 Mini Color icons`);
    assert.equal(reapplied, content, `${file}: Mini Color icon application should be idempotent`);
    assert.ok(!content.includes("/icons/mineral-clear/"), `${file}: stale mineral-clear icon reference found`);
    const urls = [...content.matchAll(/img-url=(https:\/\/[^\s,]+)/g)].map((m) => m[1]);
    for (const url of urls) {
      if (url.startsWith(BASE_URL + "/")) {
        const name = url.slice(BASE_URL.length + 1);
        assert.ok(existsSync(new URL(`png/${name}`, root)), `${file}: missing PNG for ${url}`);
      }
    }
  }
});
