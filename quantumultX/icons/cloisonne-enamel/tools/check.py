#!/usr/bin/env python3
"""Validate Cloisonné Enamel PNGs/SVGs and prove applying icons does not alter routing."""
import hashlib
import struct
import unittest
from xml.etree import ElementTree
from apply import MAP, OPTION, ROOT, STATIC_NAMES, TAG, apply

BASE = "https://raw.githubusercontent.com/braver-braver/QxRuleSet/main/quantumultX/icons/cloisonne-enamel/png"


def unstyle(source):
    return "\n".join(OPTION.sub("", line).rstrip() for line in source.splitlines())


class IconsTest(unittest.TestCase):
    def test_assets(self):
        icon_ids = set(MAP["icons"])
        self.assertEqual(icon_ids, set(MAP["policy"].values()) | set(MAP["filter_remote"].values()))
        hashes = set()
        for ext in ("png", "svg"):
            self.assertEqual(icon_ids, {p.stem for p in (ROOT / ext).glob("*." + ext)})
        for ident in icon_ids:
            self.assertRegex(ident, r"^[a-z0-9][a-z0-9-]*$")
            data = (ROOT / "png" / f"{ident}.png").read_bytes()
            self.assertEqual(data[:8], b"\x89PNG\r\n\x1a\n")
            self.assertEqual(struct.unpack(">IIBB", data[16:26]), (128, 128, 8, 6))
            self.assertLess(len(data), 20000)
            hashes.add(hashlib.sha256(data).digest())
            svg = ElementTree.parse(ROOT / "svg" / f"{ident}.svg").getroot()
            self.assertEqual(svg.attrib["viewBox"], "0 0 64 64")
        self.assertEqual(len(hashes), len(icon_ids))

    def test_profiles(self):
        for name in ("qx-ios.conf", "qx-macos.conf"):
            with self.subTest(name=name):
                source = (ROOT.parent.parent / name).read_bytes().decode("utf-8")
                out, hits = apply(source, BASE)
                self.assertEqual(unstyle(source), unstyle(out))
                self.assertEqual(out, apply(out, BASE)[0])
                actual = {k: set() for k in hits}
                section = ""
                for line in source.splitlines():
                    line = line.strip()
                    if line.startswith("["):
                        section = line.strip("[]")
                    if section == "policy" and "=" in line and not line.startswith(("#", ";")):
                        kind, rest = line.split("=", 1)
                        if kind.strip() in STATIC_NAMES:
                            actual[section].add(rest.split(",", 1)[0].strip())
                    if section == "filter_remote" and line.startswith(("http://", "https://")):
                        m = TAG.search(line)
                        if m:
                            actual[section].add(m[1].strip())
                self.assertTrue(all(actual.values()))
                self.assertEqual(hits, actual)

    def test_comments_unknown_rules_and_crlf(self):
        src = (
            "[policy]\r\n;static=全球策略, direct\r\nstatic=Other, direct\r\n"
            "static=全球策略, direct  \r\n[filter_remote]\r\n"
            "https://example.com/a, tag=Spotify, img-url=https://example.com/a.png, enabled=false\r\n"
            "[rewrite_remote]\r\nhttps://example.com/b, tag=Spotify, img-url=https://example.com/b.png"
        )
        out, _ = apply(src, BASE)
        self.assertIn(";static=全球策略, direct\r\nstatic=Other, direct\r\n", out)
        self.assertIn(f"static=全球策略, direct, img-url={BASE}/global.png  \r\n", out)
        self.assertIn(f"img-url={BASE}/spotify.png, enabled=false\r\n", out)
        self.assertTrue(out.endswith("img-url=https://example.com/b.png"))
        self.assertEqual(src.count("\r\n"), out.count("\r\n"))

    def test_duplicate_icon_fields_fail(self):
        with self.assertRaises(ValueError):
            apply("[policy]\nstatic=全球策略, direct, img-url=https://a, img-url=https://b\n", BASE)


if __name__ == "__main__":
    unittest.main()
