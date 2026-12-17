import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'

const list = readFileSync(new URL('../rules/ai/antigravity.list', import.meta.url), 'utf8')
const rules = list.split(/\r?\n/).filter(line => line.trim() && !line.startsWith('#'))
  .map(line => line.split(','))
const matches = host => rules.some(([type, value]) => host === value ||
  (type === 'HOST-SUFFIX' && host.endsWith('.' + value)))

test('Antigravity uses dedicated QX host rules without duplicates', () => {
  const seen = new Set()
  for (const [type, host, policy, ...extra] of rules) {
    assert.ok(['HOST', 'HOST-SUFFIX'].includes(type), type)
    assert.equal(policy, 'Antigravity')
    assert.deepEqual(extra, [])
    assert.ok(!seen.has(host), host)
    seen.add(host)
  }
  for (const host of [
    'antigravity.google', 'antigravity.google.com', 'docs.antigravity.google',
    'antigravity.static.usercontent.goog',
    'antigravity-unleash.goog', 'sub.antigravity-unleash.goog',
    'aicode.clients6.google.com', 'aicode.googleapis.com',
    'autopush-aicode.sandbox.googleapis.com',
    ...['cli', 'hub', 'ide'].map(app =>
      'antigravity-' + app + '-auto-updater-974169037036.us-central1.run.app')
  ]) assert.ok(matches(host), host)
})

test('website and updater list does not absorb shared Google or Gemini API hosts', () => {
  for (const host of [
    'accounts.google.com', 'www.google.com', 'www.gstatic.com',
    'other.static.usercontent.goog', 'not-aicode.googleapis.com',
    'gemini.google.com', 'generativelanguage.googleapis.com', 'aiplatform.googleapis.com',
    'cloudcode-pa.googleapis.com', 'daily-cloudcode-pa.googleapis.com',
    'another-service.us-central1.run.app', 'notantigravity.google'
  ]) assert.ok(!matches(host), host)
})

function section(config, name) {
  const parts = config.split(/^\[([^\]]+)\]\s*$/m)
  const index = parts.indexOf(name)
  assert.ok(index > 0, name)
  return parts[index + 1]
}

const mac = readFileSync(new URL('../qx-macos.conf', import.meta.url), 'utf8')
const ios = readFileSync(new URL('../qx-ios.conf', import.meta.url), 'utf8')

test('macOS chooses Antigravity regions manually, defaulting to Taiwan', () => {
  const policies = section(mac, 'policy').trim().split(/\r?\n/)
  const antigravity = policies.filter(line => /^\w+\s*=\s*Antigravity\s*,/.test(line))
  assert.equal(antigravity.length, 1)
  assert.match(antigravity[0], /^static=Antigravity,/)
  const order = antigravity[0].split(',').slice(1).map(x => x.trim())
    .filter(x => !x.startsWith('img-url='))
  assert.deepEqual(order, [
    '🇨🇳 台湾顺选·健康', '🇸🇬 新加坡顺选·健康', '🇯🇵 日本顺选·健康', '🇺🇸 美国顺选·健康'
  ])
  for (const candidate of order) {
    assert.ok(policies.some(line => line.startsWith('available=' + candidate + ', ')), candidate)
  }
})

test('macOS routes only the exact generation host locally and enables the Antigravity ruleset', () => {
  const local = section(mac, 'filter_local').split(/\r?\n/).filter(line => !line.startsWith('#'))
  assert.deepEqual(local.filter(line => /,\s*Antigravity\s*$/i.test(line)), [
    'host, daily-cloudcode-pa.googleapis.com, Antigravity'
  ])
  const remote = section(mac, 'filter_remote')
  const entry = remote.split(/\r?\n/).find(line => line.includes('/rules/ai/antigravity.list'))
  assert.ok(entry)
  assert.match(entry, /tag=Antigravity, force-policy=Antigravity, update-interval=86400, opt-parser=false, enabled=true(?:, img-url=[^,]+)?$/)
  assert.ok(remote.indexOf(entry) < remote.indexOf('/rules/services/google.list'))
  const iosRemote = section(ios, 'filter_remote')
  const iosEntry = iosRemote.split(/\r?\n/).find(line => line.includes('/rules/ai/antigravity.list'))
  assert.ok(iosEntry)
  assert.match(iosEntry, /tag=Antigravity, force-policy=Gemini, update-interval=86400, opt-parser=false, enabled=true(?:, img-url=[^,]+)?$/)
  assert.ok(iosRemote.indexOf(iosEntry) < iosRemote.indexOf('/rules/services/google.list'))
  assert.doesNotMatch(ios, /^(?:static|available)=Antigravity,|daily-cloudcode-pa\.googleapis\.com/m)
})
