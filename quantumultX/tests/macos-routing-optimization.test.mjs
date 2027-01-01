// macOS Quantumult X routing regression: shared AI + targeted developer downloads.
// Static assertions are not proof of real QX request priority or connectivity.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const mac = readFileSync(new URL('../qx-macos.conf', import.meta.url), 'utf8')
const ios = readFileSync(new URL('../qx-ios.conf', import.meta.url), 'utf8')
function section(text, name) {
  const start = text.indexOf('[' + name + ']\n')
  assert.ok(start >= 0, 'missing section ' + name)
  return text.slice(start + name.length + 3).split(/\r?\n\[/)[0].split(/\r?\n/)
    .map(x => x.trim()).filter(x => x && !x.startsWith('#'))
}
const policy = section(mac, 'policy')
const local = section(mac, 'filter_local')
const remote = section(mac, 'filter_remote')
const tasks = section(mac, 'task_local')

test('macOS AI providers have independent sticky exits and manual-only sifter + diagnostics', () => {
  for (const [service, policyName, pool] of [
    ['openai', 'OpenAi服务', '🤖 OpenAI安全节点'],
    ['claude', 'ClaudeAi服务', '🧠 Claude安全节点'],
    ['gemini', 'Gemini', '✨ Gemini安全节点']
  ]) {
    assert.ok(policy.some(x => x.startsWith('static=' + policyName + ', ' + pool + ', reject,')))
    const rule = remote.find(x => x.includes('/rules/ai/' + service + '.list,'))
    assert.ok(rule && rule.includes('force-policy=' + policyName + ','), service)
    const candidate = policy.find(x => x.startsWith('static=' + pool + ', reject, server-tag-regex='))
    assert.ok(candidate && /台湾|台灣|🇹🇼/.test(candidate))
  }
  assert.ok(!policy.some(x => x.startsWith('static=海外AI,')))
  assert.equal(tasks.length, 7)
  assert.ok(tasks.every(x => x.startsWith('event-interaction ')), 'macOS must not run scheduled cron or event-network auto-switching')
  for (const provider of ['claude', 'openai', 'gemini']) {
    assert.equal(
      tasks.filter(x => x.includes('ai-node-sifter.js#provider=' + provider + ',')).length,
      1,
      'missing manual sifter interaction for ' + provider
    )
  }
  assert.ok(!tasks.some(x => x.includes('provider=all')))
  for (const filename of ['geo-query.js','node-reputation.js','traffic-check.js','streaming-ui-check.js']) {
    assert.ok(tasks.some(x => x.includes(filename)), filename)
  }
  const challengePolicy = policy.find(x => x.startsWith('static=AI人机验证,'))
  assert.ok(challengePolicy && challengePolicy.startsWith('static=AI人机验证, 🧠 Claude安全节点, 🤖 OpenAI安全节点,'),
    'macOS AI人机验证 should align with Claude first and allow 1-click switch to OpenAI')
  assert.ok(local.includes('host, challenges.cloudflare.com, AI人机验证'))
})

test('updater stays independent of AI fixed exits', () => {
  const updaterPolicy = policy.find(x => x.startsWith('static=AI应用更新,'))
  assert.ok(updaterPolicy && updaterPolicy.startsWith('static=AI应用更新, 🇨🇳 台湾顺选·健康, 🇯🇵 日本顺选·健康,'),
    'AI应用更新 should prefer fast Taiwan/Japan health groups to avoid slow SJC Cloudflare downloads')
  assert.ok(updaterPolicy.includes('🏕 地区优选·延迟') && updaterPolicy.includes('🌍 跨区顺选·健康'))
  const updaterIndex = remote.findIndex(x => x.includes('/rules/ai/updates.list,'))
  const aiIndex = remote.findIndex(x => x.includes('/rules/ai/openai.list,'))
  assert.ok(updaterIndex >= 0 && updaterIndex < aiIndex)
  assert.match(remote[updaterIndex], /force-policy=AI应用更新(?:,|$)/)
  const updatesList = readFileSync(new URL('../rules/ai/updates.list', import.meta.url), 'utf8')
  for (const host of ['persistent.oaistatic.com', 'updates.oaistatic.com', 'releases.openai.com']) {
    assert.ok(updatesList.includes(`HOST,${host},AI应用更新`), host)
  }
  assert.ok(local.includes('host-suffix, manus.im, 全球策略'))
})

test('formulae.brew.sh routes to a direct-first, user-switchable Homebrew policy', () => {
  assert.ok(local.includes('host-suffix, formulae.brew.sh, Homebrew服务'))
  const homebrew = policy.find(x => x.startsWith('static=Homebrew服务, '))
  assert.ok(homebrew, 'missing Homebrew service group')
  const choices = homebrew.split(',').map(x => x.trim())
  assert.deepEqual(choices.slice(1, 4), ['direct', '🇸🇬 新加坡顺选·健康', '🇺🇸 美国顺选·健康'])
  assert.ok(choices.includes('proxy'), 'manual proxy fallback should remain available')
  assert.ok(!local.some(x => x.includes('formulae.brew.sh') && x.includes('🇨🇳 台湾')))
  // ghcr.io / GitHub sources still belong to GitHub service rules, not to Homebrew.
  assert.ok(remote.some(x => x.includes('/rules/services/github.list,') &&
                               x.includes('force-policy=GitHub服务')))
})

test('mainland-specific Google/Bing/Apple domains are explicit direct, not broad CN capture', () => {
  const mainland = ['google.cn', 'google.com.cn', 'googleapis.cn', 'gstatic.cn',
    'bing.com.cn', 'apple.cn', 'apple.com.cn', 'icloud.cn',
    'icloud.com.cn', 'icloud-content.com.cn']
  for (const host of mainland) {
    assert.ok(local.includes('host-suffix, ' + host + ', direct'),
      'missing mainland direct override: ' + host)
  }
  assert.ok(!local.includes('host-suffix, cn, direct'),
    'do not hijack the entire .cn suffix')
  assert.deepEqual(local.slice(-2), ['geoip, cn, direct', 'final, proxy'])
})

test('macOS changes do not rewrite iOS policies or private profile sections', () => {
  assert.match(ios, /^final, 兜底策略$/m)
  assert.match(ios, /^static=兜底策略, direct, proxy,/m)
  assert.match(ios, /^static=OpenAi服务, 🤖 OpenAI安全节点, reject,/m)
  assert.match(ios, /ai-node-sifter\.js#provider=openai/)
  assert.match(mac, /^fallback_udp_policy=reject$/m)
  assert.ok(!mac.includes('host-suffix, formulae.brew.sh, reject'))
})

test('macOS DNS uses dual-vendor encrypted domestic IP-literal global DoH without prefer-doh3 or single-point scoped rules', () => {
  const dns = section(mac, 'dns')
  const doh = dns.filter(x => x.startsWith('doh-server = '))
  const globals = doh.filter(x => /^doh-server = https:\/\//.test(x))
  assert.deepEqual(globals, [
    'doh-server = https://223.5.5.5/dns-query, https://1.12.12.12/dns-query'
  ])
  assert.ok(dns.includes('no-system'))
  assert.ok(dns.includes('no-ipv6'))
  assert.ok(!dns.includes('prefer-doh3'), 'prefer-doh3 must remain disabled due to HTTP/3 timeouts on mainland networks')
  assert.ok(!dns.some(x => /^server\s*=/.test(x)), 'plain UDP server= must not downgrade DoH')
  assert.deepEqual(
    doh.filter(x => /^doh-server = \//.test(x)),
    [],
    'avoid single-point scoped domestic DoH (especially doh.pub HTTP 429 without fallback)'
  )
  assert.equal(doh.length, 1)
  assert.match(mac, /^geo_location_checker=http:\/\/ipwho\.is\//m)
})

test('macOS mounts Grok and Steam, uses sticky US failover for Cursor, and avoids cn.list conflicts', () => {
  const grokPolicy = policy.find(x => x.startsWith('static=Grok服务, '))
  assert.ok(grokPolicy && !grokPolicy.includes('香港'), 'Grok policy should exclude HK')
  assert.ok(remote.some(x => x.includes('/rules/ai/grok.list,') && x.includes('force-policy=Grok服务')))
  assert.ok(remote.some(x => x.includes('/rules/services/steam-cn.list,') && x.includes('force-policy=direct')))
  assert.ok(remote.some(x => x.includes('/rules/services/steam.list,') && x.includes('force-policy=全球策略')))
  assert.ok(remote.findIndex(x => x.includes('/rules/services/steam-cn.list,')) <
    remote.findIndex(x => x.includes('/rules/services/steam.list,')))
  assert.ok(remote.some(x => x.includes('/rules/services/vercel.list,') && x.includes('force-policy=全球策略')))
  assert.ok(remote.some(x => x.includes('/rules/services/docker.list,') && x.includes('force-policy=全球策略')))
  const dnsExclLine = mac.match(/^dns_exclusion_list=(.+)$/m)?.[1] || ''
  const dnsExcl = new Set(dnsExclLine.split(',').map(s => s.trim()).filter(Boolean))
  for (const requiredExcl of [
    '*.cmbchina.com',
    'captive.apple.com',
    'connectivitycheck.gstatic.com',
    'msftconnecttest.com',
    '*.msftncsi.com',
    'detectportal.firefox.com',
    'wifi.weixin.qq.com',
    '*.huazhu.com',
    '*.marriottwifi.com',
    'ihgwifi.com',
    '*.guestinternet.com',
    '*.boingohotspot.net',
    'gogoinflight.com',
    '*.lan',
    '*.local'
  ]) {
    assert.ok(dnsExcl.has(requiredExcl), 'macOS dns_exclusion_list missing ' + requiredExcl)
  }
  const googlePolicy = policy.find(x => x.startsWith('static=谷歌服务, '))
  assert.ok(googlePolicy && googlePolicy.startsWith('static=谷歌服务, 🇨🇳 台湾顺选·健康, 🌍 跨区顺选·健康,'),
    'macOS Google services should default to non-HK Taiwan failover for Gemini/Antigravity OAuth alignment')
  assert.ok(local.includes('host-suffix, cursor.com, 🇺🇸 美国顺选·健康'))
  assert.ok(local.includes('host-suffix, tabbit.ai, 全球策略'))
  assert.ok(local.includes('host, events.mapbox.com, 广告拦截'))

  const cnList = readFileSync(new URL('../cn.list', import.meta.url), 'utf8')
    .split(/\r?\n/).map(x => x.trim()).filter(x => x && !x.startsWith('#'))
  assert.ok(!cnList.includes('HOST-SUFFIX,linux.do,direct'), 'linux.do belongs to 全球策略 locally')
  assert.ok(!cnList.includes('HOST-SUFFIX,codexcn.com,direct'), 'codexcn.com is already in filter_local')
  assert.ok(!cnList.includes('HOST,vben.pro,direct'), 'redundant with HOST-SUFFIX,vben.pro,direct')
})

test('gpui-kit.com uses exact-host direct via the macOS whitelist', () => {
  const rules = readFileSync(new URL('../cn.list', import.meta.url), 'utf8')
    .split(/\r?\n/).filter(line => !line.startsWith('#') && line.includes(',gpui-kit.com,'))
  assert.deepEqual(rules, ['HOST,gpui-kit.com,direct'])
  assert.ok(remote.some(line => line.includes('/cn.list,') &&
    line.includes('force-policy=direct') && line.includes('enabled=true')))
})
