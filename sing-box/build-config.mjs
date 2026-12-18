import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { readMacos, policyId } from "../scripts/qx-macos-portable.mjs";

const GEO = "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/sing/geo";
const HEALTH = "https://www.gstatic.com/generate_204";
const DIRECT = "qxr-direct";
const GLOBAL = "qxr-global";
const REGION = {
  tw: /🇹🇼|台灣|臺灣|台湾|台北|臺北|\b(?:TW|TPE|Taiwan|Taipei)\b/i,
  sg: /🇸🇬|新加坡|狮城|獅城|\b(?:SG|SIN|Singapore)\b/i,
  jp: /🇯🇵|日本|\b(?:JP|NRT|HND|KIX|Japan)\b/i,
  us: /🇺🇸|美國|美国|\b(?:US|USA|SFO|SJC|LAX|SEA|JFK|United States)\b/i,
  hk: /🇭🇰|香港|\b(?:HK|HKG|Hong Kong)\b/i,
  kr: /🇰🇷|韓國|韩国|首爾|首尔|\b(?:KR|KOR|Korea|Seoul)\b/i,
  gb: /🇬🇧|英國|英国|倫敦|伦敦|\b(?:UK|GB|London|United Kingdom|Britain)\b/i,
};
const NOT_NODE = /NeteaseMusic|网易云|免费|白嫖|官网|剩余|套餐|流量|到期|注册|重置|刷新|付费|网址|帐户|账户|Traffic|Expir[ey]|Subscription/i;
const AI = ["tw", "sg", "jp", "us", "gb"];

const POLICIES = {
  google: ["tw", "global", "sg", "jp", "us", "hk", "direct"],
  grok: ["us", "sg", "jp", "tw", "gb"],
  "ai-challenge": ["claude", "openai", "tw", "jp", "sg", "us", "gb", "global"],
  "ai-update": ["tw", "jp", "sg", "us", "gb", "direct", "global"],
  github: ["global", "sg", "us", "hk", "tw", "direct"],
  social: ["global", "sg", "us", "hk", "jp", "direct"],
  media: ["global", "sg", "jp", "gb", "us", "hk", "tw", "direct"],
  youtube: ["global", "jp", "kr", "us", "hk", "tw", "sg", "gb"],
  bing: ["global", "us", "gb", "jp", "sg", "kr", "direct"],
  microsoft: ["direct", "global", "us", "gb", "jp", "sg", "kr"],
  homebrew: ["direct", "sg", "us", "global"],
  apple: ["direct", "global", "hk", "tw", "jp", "kr", "us", "gb"],
  "apple-tv": ["us", "jp", "global", "direct"],
  spotify: ["direct", "global", "hk", "sg", "tw", "jp", "us"],
  bilibili: ["direct"],
  "bilibili-video": ["direct"],
};

function dnsSettings(source) {
  const servers = [{ type: "local", tag: "bootstrap" }];
  const tags = new Map();
  function add(url, foreign = false) {
    if (tags.has(url)) return tags.get(url);
    const { protocol, hostname, pathname, port } = new URL(url);
    if (protocol !== "https:" || port) throw Error(`Unsupported DoH endpoint: ${url}`);
    const tag = "doh-" + hostname;
    tags.set(url, tag);
    servers.push({ type: "https", tag, server: hostname, path: pathname,
      ...(foreign ? { detour: GLOBAL } : { domain_resolver: "bootstrap" }) });
    return tag;
  }
  const final = add(source.defaultDns[0], true);
  const exact = new Map(source.dns.filter(([name]) => !name.startsWith("*.")));
  const wildcard = new Map(source.dns.filter(([name]) => name.startsWith("*.")));
  function rule(key, value, url) {
    return { [key]: [value], action: "route", server: add(url) };
  }
  return { servers, final, strategy: "ipv4_only", rules: [
    ...[...exact].filter(([name, url]) => wildcard.get("*." + name) !== url)
      .map(([name, url]) => rule("domain", name, url)),
    ...[...wildcard].sort(([a], [b]) => b.length - a.length).map(([name, url]) => {
      const root = name.slice(2);
      return exact.get(root) === url
        ? rule("domain_suffix", root, url)
        : rule("domain_regex", "\\." + root.replaceAll(".", "\\.") + "$", url);
    }),
  ] };
}

const FIELDS = { host: "domain", "host-suffix": "domain_suffix", "ip-cidr": "ip_cidr", "ip6-cidr": "ip_cidr" };
const tagFor = (id) => `qxr-${id}`;

export function buildConfig(outbounds, { secret } = {}) {
  if (!Array.isArray(outbounds) || outbounds.length === 0) throw Error("Expected a non-empty JSON array of native sing-box proxy outbounds");
  const tags = new Set();
  for (const node of outbounds) {
    if (!node?.type || !node.tag || typeof node.tag !== "string" || node.tag.startsWith("qxr-") || tags.has(node.tag)) {
      throw Error("Outbound tags must be unique, non-empty and must not start with qxr-");
    }
    tags.add(node.tag);
  }
  const nodes = outbounds
    .filter((outbound) => !["direct", "block", "dns", "selector", "urltest"].includes(outbound.type) && !NOT_NODE.test(outbound.tag))
    .map((outbound) => outbound.tag);
  if (nodes.length === 0) throw Error("No usable proxy outbounds");

  const managed = [{ type: "direct", tag: DIRECT }];
  const available = new Set(["direct"]);
  function urltest(id, choices, url = HEALTH) {
    if (!choices.length) return;
    available.add(id);
    managed.push({ type: "urltest", tag: tagFor(id), outbounds: choices, url, interval: "5m", tolerance: 80 });
  }
  function selector(id, choices) {
    const members = choices.filter((choice) => available.has(choice)).map(tagFor);
    if (!members.length) return;
    available.add(id);
    managed.push({ type: "selector", tag: tagFor(id), outbounds: members, default: members[0] });
  }
  for (const [id, pattern] of Object.entries(REGION)) urltest(id, nodes.filter((tag) => pattern.test(tag)));
  urltest("auto", nodes);
  selector("global", ["auto", "tw", "sg", "jp", "us", "hk", "kr", "gb", "direct"]);
  for (const [id, url] of Object.entries({
    openai: "https://chatgpt.com/cdn-cgi/trace", claude: "https://claude.ai/cdn-cgi/trace", gemini: "https://gemini.google.com/",
  })) {
    urltest(id + "-auto", nodes.filter((tag) => AI.some((region) => REGION[region].test(tag))), url);
    selector(id, [id + "-auto", ...AI]);
  }
  const source = readMacos();
  selector("antigravity", source.antigravity);
  for (const [id, choices] of Object.entries(POLICIES)) selector(id, choices);

  const rules = [];
  function append(field, value, action) {
    const previous = rules.at(-1);
    if (previous?.[field] && previous.outbound === action.outbound && previous.action === action.action) {
      if (!previous[field].includes(value)) previous[field].push(value);
    } else {
      rules.push({ [field]: [value], ...action });
    }
  }
  for (const [kind, value, policy] of source.routes) {
    const id = policyId(policy);
    if (kind === "ads") {
      append("rule_set", "qxr-ads", { action: "reject" });
      continue;
    }
    append(FIELDS[kind], value, available.has(id)
      ? { action: "route", outbound: tagFor(id) } : { action: "reject" });
  }
  append("rule_set", "qxr-cn-ip", { action: "route", outbound: DIRECT });

  return {
    log: { level: "info", timestamp: true },
    dns: dnsSettings(source),
    inbounds: [{ type: "mixed", tag: "qxr-mixed", listen: "127.0.0.1", listen_port: 7898 }],
    outbounds: [...outbounds, ...managed],
    route: {
      default_domain_resolver: "bootstrap",
      rules,
      rule_set: [["qxr-ads", "geosite/category-ads-all.srs"], ["qxr-cn-ip", "geoip/cn.srs"]].map(([tag, path]) => ({
        type: "remote", tag, format: "binary", url: `${GEO}/${path}`, http_client: { detour: GLOBAL }, update_interval: "24h",
      })),
      final: GLOBAL,
    },
    experimental: {
      cache_file: { enabled: true, path: "qxr-cache.db" },
      ...(secret ? { clash_api: { external_controller: "127.0.0.1:9098", secret } } : {}),
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , input, output, ...extra] = process.argv;
  if (!input || !output || extra.length) throw Error("Usage: node sing-box/build-config.mjs outbounds.json output.json");
  const result = buildConfig(JSON.parse(readFileSync(input, "utf8").replace(/^\uFEFF/, "")), { secret: process.env.QXR_API_SECRET });
  writeFileSync(output, JSON.stringify(result, null, 2) + "\n", { flag: "wx", mode: 0o600 });
}
