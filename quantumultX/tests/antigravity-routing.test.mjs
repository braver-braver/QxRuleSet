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
    'antigravity-unleash.goog',
    ...['cli', 'hub', 'ide'].map(app =>
      'antigravity-' + app + '-auto-updater-974169037036.us-central1.run.app')
  ]) assert.ok(matches(host), host)
})

test('ordinary Google, shared Cloud Code and Gemini endpoints retain their routing', () => {
  for (const host of [
    'accounts.google.com', 'www.google.com', 'www.gstatic.com',
    'gemini.google.com', 'generativelanguage.googleapis.com', 'aiplatform.googleapis.com',
    'cloudcode-pa.googleapis.com', 'daily-cloudcode-pa.googleapis.com',
    'another-service.us-central1.run.app', 'notantigravity.google'
  ]) assert.ok(!matches(host), host)
})
