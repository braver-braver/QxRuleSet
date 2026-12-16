// Offline structural checks for iOS split DNS. They do not test live DNS reachability.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const config = readFileSync(new URL('../qx-ios.conf', import.meta.url), 'utf8')
const dnsStart = config.indexOf('[dns]')
const dnsEnd = config.indexOf('[task_local]', dnsStart)
assert.ok(dnsStart >= 0 && dnsEnd > dnsStart, 'missing or unordered DNS section')
const dns = config.slice(dnsStart + '[dns]'.length, dnsEnd).split(/\r?\n/)
  .map(s => s.trim()).filter(s => s && !s.startsWith('#'))
const doh = dns.filter(s => s.startsWith('doh-server = '))

test('global default resolvers use encrypted domestic IP-literal DoH (reachable direct without bootstrap)', () => {
  const globals = doh.filter(s => /^doh-server = https:\/\//.test(s))
  assert.deepEqual(globals, [
    'doh-server = https://223.5.5.5/dns-query, https://1.12.12.12/dns-query'
  ])
  assert.ok(dns.includes('no-system'))
  assert.ok(dns.includes('no-ipv6'))
  assert.ok(dns.includes('prefer-doh3'))
})

test('CN top-level domain is bound to AliDNS after specific .cn rules and before global DoH', () => {
  const cnIndex = doh.indexOf('doh-server = /*.cn/https://dns.alidns.com/dns-query')
  const icloudCnIndex = doh.indexOf('doh-server = /*.icloud.com.cn/https://doh.pub/dns-query')
  const globalIndex = doh.indexOf('doh-server = https://223.5.5.5/dns-query, https://1.12.12.12/dns-query')
  assert.ok(cnIndex >= 0, 'missing /*.cn/ rule')
  assert.ok(icloudCnIndex >= 0 && icloudCnIndex < cnIndex, 'specific .cn rules must precede /*.cn/')
  assert.ok(globalIndex > cnIndex, 'global fallback DoH must come after scoped rules')
  assert.ok(!dns.some(s => /^server\s*=/.test(s)), 'plain unscoped DNS cannot be a DoH fallback')
  assert.match(config, /^geo_location_checker=http:\/\/ipwho\.is\//m)
})

test('curated domestic services retain root and wildcard DoH bindings', () => {
  const providers = new Map([
    ['qq.com', 'doh.pub'], ['tencent.com', 'doh.pub'],
    ['tencentwm.com', 'doh.pub'], ['myqcloud.com', 'doh.pub'],
    ['weixin.com', 'doh.pub'], ['jd.com', 'doh.pub'],
    ['360buyimg.com', 'doh.pub'],
    ['bilibili.com', 'doh.pub'], ['hdslb.com', 'doh.pub'],
    ['servicewechat.com', 'doh.pub'], ['weixinbridge.com', 'doh.pub'],
    ['bilivideo.com', 'doh.pub'], ['acgvideo.com', 'doh.pub'],
    ['163.com', 'doh.pub'], ['netease.com', 'doh.pub'],
    ['icloud.com.cn', 'doh.pub'],
    ['alicdn.com', 'dns.alidns.com'], ['aliyun.com', 'dns.alidns.com'],
    ['aliyuncs.com', 'dns.alidns.com'], ['taobao.com', 'dns.alidns.com'],
    ['tmall.com', 'dns.alidns.com'], ['alipay.com', 'dns.alidns.com'],
    ['alipayobjects.com', 'dns.alidns.com'], ['amap.com', 'dns.alidns.com'],
    ['autonavi.com', 'dns.alidns.com'], ['umeng.com', 'dns.alidns.com'],
    ['baidu.com', 'dns.alidns.com'], ['bdstatic.com', 'dns.alidns.com'],
    ['bcebos.com', 'dns.alidns.com'], ['bdimg.com', 'dns.alidns.com'],
    ['baidupcs.com', 'dns.alidns.com'],
    ['meituan.net', 'doh.pub'], ['meituan.com', 'doh.pub'],
    ['dianping.com', 'doh.pub'], ['sankuai.com', 'doh.pub'],
    ['mi.com', 'doh.pub'], ['xiaomiwear.com', 'doh.pub'],
    ['xiaohongshu.com', 'doh.pub'], ['xhscdn.com', 'doh.pub'],
    ['douyin.com', 'doh.pub'], ['douyinpic.com', 'doh.pub'],
    ['zijieapi.com', 'doh.pub'], ['volccdn.com', 'doh.pub'],
    ['pinduoduo.com', 'doh.pub'], ['douban.com', 'doh.pub'],
    ['doubanio.com', 'doh.pub'],
    ['cmbchina.com', 'doh.pub'], ['95516.com', 'doh.pub'],
    ['ceair.com', 'doh.pub'], ['huazhu.com', 'doh.pub'],
    ['qunar.com', 'doh.pub'], ['qunarzz.com', 'doh.pub'],
    ['xiaojukeji.com', 'doh.pub'], ['umetrip.com', 'doh.pub'],
    ['manmanbuy.com', 'doh.pub'],
    ['eshimin.com', 'dns.alidns.com'], ['sptcc.com', 'dns.alidns.com']
  ])
  for (const [domain, host] of providers) {
    for (const pattern of [domain, '*.' + domain]) {
      assert.ok(doh.includes('doh-server = /' + pattern +
        '/https://' + host + '/dns-query'), pattern)
    }
  }
  assert.equal(doh.length, 1 + 1 + 2 * providers.size)
})

test('iOS routing remains direct-first and AI policy remains independent of DNS', () => {
  assert.match(config, /^final, direct$/m)
  assert.match(config, /^geoip, cn, direct$/m)
  assert.match(config, /^static=海外AI, 🛡 AI联合安全节点, reject,/m)
  assert.match(config, /ai-node-sifter\.js#provider=all/)
})

test('targeted DNS bindings do not capture unrelated or international domains', () => {
  const patterns = doh.flatMap(s => {
    const match = s.match(/^doh-server = \/([^/]+)\//)
    return match ? [match[1]] : []
  })
  assert.equal(new Set(patterns).size, patterns.length, 'duplicate DNS pattern')
  const matches = (host, pattern) => pattern.startsWith('*.')
    ? host.endsWith(pattern.slice(1))
    : host === pattern
  for (const host of [
    'chatgpt.com', 'claude.ai', 'gemini.google.com', 'youtube.com',
    'github.com', 'spotify.com', 'apiintl.biliapi.net', 'bilibili.tv',
    'upos-hz-mirrorakam.akamaized.net', 'notbilivideo.com',
    'bilivideo.com.example.org', 'notservicewechat.com',
    'weixinbridge.com.example.org', 'notacgvideo.com'
  ]) {
    assert.ok(!patterns.some(pattern => matches(host, pattern)), host)
  }
})
