import { readFileSync } from "node:fs";
import { isIP } from "node:net";

const repo = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, repo), "utf8");
const origin = "https://raw.githubusercontent.com/braver-braver/QxRuleSet/refs/heads/main/";

export const MACOS_TEMPLATE = "quantumultX/qx-macos.conf";

function section(source, name) {
  const start = source.indexOf(`[${name}]\n`);
  if (start < 0) throw Error(`Missing [${name}]`);
  return source.slice(start + name.length + 3).split(/^\[/m)[0].split("\n")
    .map((line) => line.trim()).filter((line) => line && !/^[#;]/.test(line));
}

function match(line, source) {
  const [kind, raw, policy] = line.split(",").map((part) => part.trim());
  const value = raw?.toLowerCase();
  switch (kind.toLowerCase()) {
    case "host":
    case "host-suffix":
      if (/^[a-z0-9_][a-z0-9_.-]*$/.test(value)) return [kind.toLowerCase(), value, policy];
      break;
    case "ip-cidr":
    case "ip6-cidr": {
      const [ip, bits, extra] = value.split("/");
      const family = kind.toLowerCase() === "ip-cidr" ? 4 : 6;
      if (!extra && isIP(ip) === family && /^\d+$/.test(bits) && +bits <= (family === 4 ? 32 : 128)) {
        return [kind.toLowerCase(), value, policy];
      }
      break;
    }
  }
  throw Error(`Unsupported route in ${source}: ${line}`);
}

export function readMacos() {
  const source = read(MACOS_TEMPLATE).replace(/\r\n/g, "\n");
  const version = source.match(/^# QxRuleSet-Template-Version: (\S+)/m)?.[1];
  if (!version) throw Error("Missing macOS template version");
  const local = section(source, "filter_local")
    .filter((line) => !/^(geoip, cn, direct|final, proxy)$/i.test(line))
    .map((line) => match(line, MACOS_TEMPLATE));
  const beforeLocal = [], afterLocal = [];
  for (const line of section(source, "filter_remote")) {
    const [url, ...fields] = line.split(",").map((part) => part.trim());
    if (fields.includes("enabled=false")) continue;
    const policy = fields.find((field) => field.startsWith("force-policy="))?.slice(13);
    if (!policy) throw Error(`Missing forced policy: ${url}`);
    if (url === "https://raw.githubusercontent.com/limbopro/Adblock4limbo/main/QuantumultX/rule/Adblock4limbo.list") {
      afterLocal.push(["ads", "", policy]);
      continue;
    }
    if (!url.startsWith(origin)) throw Error(`Unknown remote rule source: ${url}`);
    const path = url.slice(origin.length);
    if (!/^quantumultX\/(?:cn\.list|rules\/[a-z0-9/-]+\.list)$/.test(path)) throw Error(`Invalid rules path: ${path}`);
    const destination = fields.includes("inserted-resource=true") ? beforeLocal : afterLocal;
    for (const row of read(path).split(/\r?\n/).map((x) => x.trim()).filter((x) => x && !/^[#;]/.test(x))) {
      const [kind, value] = match(row, path);
      destination.push([kind, value, policy]);
    }
  }
  const scopedDns = [];
  let qxDefaultDns;
  for (const line of section(source, "dns")) {
    if (["no-ipv6", "no-system", "prefer-doh3"].includes(line)) continue;
    const content = line.match(/^doh-server\s*=\s*(.+)$/)?.[1];
    if (!content) throw Error(`Unsupported DNS setting: ${line}`);
    if (content.startsWith("/")) {
      const [, pattern, url] = content.match(/^\/([^/]+)\/(https:\/\/\S+)$/) || [];
      if (!pattern) throw Error(`Invalid DNS binding: ${line}`);
      scopedDns.push([pattern, url]);
    } else {
      qxDefaultDns = content.split(/,\s*/);
    }
  }
  if (!qxDefaultDns?.length) throw Error("Missing default DoH servers");
  // Unlike Quantumult X (whose [dns] always queries directly over the local NIC
  // and therefore uses global dual-vendor domestic IP-DoH without single-point
  // scoped bindings), Mihomo and sing-box route foreign defaultDns through the
  // proxy tunnel, so they still need domestic domain split-DNS bindings.
  const defaultDns = ["https://dns.google/dns-query", "https://dns.quad9.net/dns-query"];
  const portableDomesticDns = [
    ...([
      "qq.com", "tencent.com", "tencentwm.com", "myqcloud.com", "weixin.com",
      "jd.com", "360buyimg.com", "bilibili.com", "hdslb.com", "163.com", "netease.com",
      "meituan.net", "meituan.com", "dianping.com", "sankuai.com",
      "mi.com", "xiaomiwear.com",
      "xiaohongshu.com", "xhscdn.com", "douyin.com", "douyinpic.com", "zijieapi.com", "volccdn.com",
      "pinduoduo.com", "douban.com", "doubanio.com",
      "cmbchina.com", "95516.com", "ceair.com", "huazhu.com", "qunar.com", "qunarzz.com",
      "xiaojukeji.com", "umetrip.com", "manmanbuy.com",
      "icloud.com.cn",
    ].flatMap((d) => [[d, "https://doh.pub/dns-query"], [`*.${d}`, "https://doh.pub/dns-query"]])),
    ...([
      "alicdn.com", "aliyun.com", "aliyuncs.com", "taobao.com", "tmall.com",
      "alipay.com", "alipayobjects.com", "amap.com", "autonavi.com", "umeng.com",
      "baidu.com", "bdstatic.com", "bcebos.com", "bdimg.com", "baidupcs.com",
      "eshimin.com", "sptcc.com",
    ].flatMap((d) => [[d, "https://dns.alidns.com/dns-query"], [`*.${d}`, "https://dns.alidns.com/dns-query"]])),
    ["*.cn", "https://dns.alidns.com/dns-query"],
  ];
  const seenDns = new Set(scopedDns.map(([pattern]) => pattern));
  const dns = [...scopedDns, ...portableDomesticDns.filter(([pattern]) => !seenDns.has(pattern))];
  const line = section(source, "policy").find((row) => /^static\s*=\s*Antigravity,/.test(row));
  if (!line) throw Error("Missing Antigravity policy");
  const regions = { "台湾": "tw", "新加坡": "sg", "日本": "jp", "美国": "us" };
  const antigravity = line.split(",").slice(1).map((item) => item.trim())
    .filter((item) => !item.startsWith("img-url="))
    .map((item) => {
      const match = item.match(/ (台湾|新加坡|日本|美国)顺选·健康$/);
      if (!match) throw Error(`Unsupported Antigravity policy member: ${item}`);
      return regions[match[1]];
    });
  if (antigravity.length !== 4 || new Set(antigravity).size !== 4) throw Error("Expected four distinct Antigravity regions");
  return { version, antigravity, routes: [...beforeLocal, ...local, ...afterLocal], dns, defaultDns };
}

export const POLICY = {
  "direct": "direct", "GitHub服务": "github", "Antigravity": "antigravity",
  "AI人机验证": "ai-challenge", "AI应用更新": "ai-update", "OpenAi服务": "openai", "ClaudeAi服务": "claude",
  "Gemini": "gemini", "Grok服务": "grok", "社交媒体": "social",
  "广告拦截": "ads", "国际媒体": "media", "AppleTV服务": "apple-tv",
  "苹果服务": "apple", "Bing服务": "bing", "微软服务": "microsoft",
  "油管服务": "youtube", "谷歌服务": "google", "Spotify": "spotify",
  "BiliBili视频": "bilibili-video", "BiliBili": "bilibili", "全球策略": "global",
  "Homebrew服务": "homebrew", "🇺🇸 美国顺选·健康": "us", "🇸🇬 新加坡顺选·健康": "sg",
};

export function policyId(name) {
  if (!Object.hasOwn(POLICY, name)) throw Error(`Unsupported QX policy: ${name}`);
  return POLICY[name];
}
