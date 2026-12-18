// Offline structural checks for iOS DNS configuration. They do not test live DNS reachability.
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

test('global default resolvers use dual-vendor encrypted domestic IP-literal DoH with prefer-doh3 disabled', () => {
  const globals = doh.filter(s => /^doh-server = https:\/\//.test(s))
  assert.deepEqual(globals, [
    'doh-server = https://223.5.5.5/dns-query, https://1.12.12.12/dns-query'
  ])
  assert.ok(dns.includes('no-system'))
  assert.ok(dns.includes('no-ipv6'))
  assert.ok(!dns.includes('prefer-doh3'), 'prefer-doh3 must remain disabled due to HTTP/3 timeouts on mainland networks')
  assert.ok(!dns.some(s => /^server\s*=/.test(s)), 'plain unscoped DNS cannot be a DoH fallback')
  assert.match(config, /^geo_location_checker=http:\/\/ipwho\.is\//m)
})

test('iOS template avoids single-point scoped DoH bindings so all domains get dual-vendor redundancy', () => {
  const scoped = doh.filter(s => /^doh-server = \//.test(s))
  assert.deepEqual(scoped, [], 'scoped single-upstream domestic DoH (especially doh.pub) causes HTTP 429 failures without fallback')
  assert.equal(doh.length, 1)
})

test('iOS routing remains direct-first and AI policies split ChatGPT (primary), Gemini/Antigravity, and Claude', () => {
  assert.match(config, /^final, 兜底策略$/m)
  assert.match(config, /^static=兜底策略, direct, proxy,/m)
  assert.match(config, /^geoip, cn, direct$/m)
  assert.match(config, /^static=OpenAi服务, 🤖 OpenAI安全节点, reject,/m)
  assert.match(config, /^static=Gemini, ✨ Gemini安全节点, reject,/m)
  assert.match(config, /^static=ClaudeAi服务, 🧠 Claude安全节点, reject,/m)
  assert.doesNotMatch(config, /^static=海外AI,/m)
  assert.match(config, /^15 3,15 \* \* \* .*ai-node-sifter\.js#provider=openai,/m)
  assert.match(config, /^event-interaction .*ai-node-sifter\.js#provider=openai,/m)
  assert.match(config, /^event-interaction .*ai-node-sifter\.js#provider=gemini,/m)
  assert.match(config, /^event-interaction .*ai-node-sifter\.js#provider=claude,/m)
})
