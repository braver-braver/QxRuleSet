// Offline QX Claude routing scope and priority checks.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const file = path => readFileSync(new URL(path, root), 'utf8')
const parse = content => content.split(/\r?\n/)
  .map(line => line.trim()).filter(line => line && !line.startsWith('#'))
  .map(line => line.split(',').map(part => part.trim()))
function hits([type, domain], host) {
  if (type === 'HOST-SUFFIX') return host === domain || host.endsWith('.' + domain)
  return type === 'HOST' && host === domain
}
const core = parse(file('rules/ai/claude.list'))
const telemetry = parse(file('rules/ai/claude-telemetry.list'))
const updates = parse(file('rules/ai/updates.list'))

test('official Claude Code API, OAuth, SSO, MCP, artifacts and downloads are covered', () => {
  for (const host of [
    'api.anthropic.com', 'platform.claude.com', 'sso.claude.com',
    'downloads.claude.ai', 'mcp-proxy.anthropic.com',
    'bridge.claudeusercontent.com', 'abc.frame.claudeusercontent.com',
    'assets-proxy.anthropic.com', 'widget.claudemcpcontent.com',
    'claudemcpclient.com', 'claude.com', 'clau.de'
  ]) {
    assert.ok(core.some(r => hits(r, host)), 'missing Claude host ' + host)
  }
  assert.ok(core.every(r => r.length === 3 && r[2] === 'ClaudeAi服务'))
})

test('default Claude list does not hijack shared third-party hosts or NTP', () => {
  for (const host of [
    'www.sentry.io', 'events.statsigapi.net', 'registry.npmjs.org',
    'raw.githubusercontent.com', 'storage.googleapis.com',
    'browser-intake-us5-datadoghq.com',
    'http-intake.logs.us5.datadoghq.com', 'cdn.usefathom.com',
    'abc.intercom.io', 'ntp.org', 'claude.ai.evil.example'
  ]) {
    assert.ok(!core.some(r => hits(r, host)), 'overbroad default: ' + host)
  }
  assert.ok(!core.some(r => r[0] === 'HOST-KEYWORD' || r[0].startsWith('IP-')))
})

test('optional telemetry includes only the two exact Datadog collectors', () => {
  assert.deepEqual(telemetry, [
    ['HOST', 'http-intake.logs.us5.datadoghq.com', 'ClaudeAi服务'],
    ['HOST', 'browser-intake-us5-datadoghq.com', 'ClaudeAi服务']
  ])
  for (const host of ['sub.http-intake.logs.us5.datadoghq.com',
    'browser-intake-us3-datadoghq.com', 'datadoghq.com', 'sentry.io']) {
    assert.ok(!telemetry.some(r => hits(r, host)), host)
  }
})

for (const platform of ['ios', 'macos']) {
  test(platform + ': Claude rules enabled and optional telemetry remains unloaded', () => {
    const text = file('qx-' + platform + '.conf')
    const remote = text.split('[filter_remote]')[1]?.split(/\n\[/)[0]
    assert.ok(remote)
    const lines = remote.split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#'))
    const claude = lines.findIndex(s => s.includes('/rules/ai/claude.list,'))
    assert.ok(claude >= 0)
    assert.match(lines[claude], /force-policy=ClaudeAi服务(?:,|$)/)
    assert.match(lines[claude], /enabled=true/)
    assert.ok(!lines.some(s => s.includes('/rules/ai/claude-telemetry.list,')))
    if (platform === 'macos') {
      const updates = lines.findIndex(s => s.includes('/rules/ai/updates.list,'))
      assert.ok(updates >= 0 && updates < claude)
    }
  })
}

test('macOS desktop download exceptions stay under the earlier AI updater group', () => {
  const mac = file('qx-macos.conf')
  const remote = mac.split('[filter_remote]')[1]?.split(/\n\[/)[0]
  const lines = remote.split(/\r?\n/).map(x => x.trim()).filter(x => x && !x.startsWith('#'))
  const updaterIndex = lines.findIndex(x => x.includes('/rules/ai/updates.list,'))
  const claudeIndex = lines.findIndex(x => x.includes('/rules/ai/claude.list,'))
  assert.ok(updaterIndex >= 0 && updaterIndex < claudeIndex)
  assert.match(lines[updaterIndex], /force-policy=AI应用更新/)
  for (const host of ['downloads.claude.ai', 'a-cdn.anthropic.com']) {
    assert.ok(core.some(r => hits(r, host)), 'also matches broader Claude suffix')
    assert.ok(updates.some(r => hits(r, host)), 'needs explicit updater exception')
  }
})

test('challenges.cloudflare.com is decoupled from openai.list into AI人机验证 on both platforms', () => {
  const openai = parse(file('rules/ai/openai.list'))
  assert.ok(!openai.some(r => hits(r, 'challenges.cloudflare.com')),
    'challenges.cloudflare.com must not be hardcoded to OpenAi服务 (causes Claude Turnstile IP mismatch)')
  const mac = file('qx-macos.conf')
  const ios = file('qx-ios.conf')
  assert.match(mac, /^host, challenges\.cloudflare\.com, AI人机验证$/m)
  assert.match(ios, /^host, challenges\.cloudflare\.com, AI人机验证$/m)
  assert.match(mac, /^static=AI人机验证, 🧠 Claude安全节点, 🤖 OpenAI安全节点,/m)
  assert.match(ios, /^static=AI人机验证, 🤖 OpenAI安全节点, 🧠 Claude安全节点,/m)
})
