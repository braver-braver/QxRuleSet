// Offline 2026 OpenAI / Gemini / Claude probe & scan-ordering tests for ai-node-sifter.js.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const script = readFileSync(new URL('../ai-node-sifter.js', import.meta.url), 'utf8')
const entry = '\n;(async () => {'
assert.equal(script.split(entry).length, 2)
const definitions = script.split(entry)[0]

const validGeminiInvalidKey = JSON.stringify({
  error: {
    code: 400, status: 'INVALID_ARGUMENT',
    message: 'API key not valid. Please pass a valid API key.',
    details: [{
      '@type': 'type.googleapis.com/google.rpc.ErrorInfo',
      reason: 'API_KEY_INVALID',
      domain: 'googleapis.com',
      metadata: { service: 'generativelanguage.googleapis.com' }
    }]
  }
})

function buildContext(overrides = {}) {
  const calls = []
  const defaults = {
    'chatgpt.com/cdn-cgi/trace': { statusCode: 200, body: 'fl=1\nloc=TW\n' },
    'api.openai.com/cdn-cgi/trace': { statusCode: 200, body: 'fl=1\nloc=TW\n' },
    'claude.ai/cdn-cgi/trace': { statusCode: 200, body: 'loc=TW\n' },
    'cp.cloudflare.com/cdn-cgi/trace': { statusCode: 200, body: 'loc=TW\n' },
    'cloudflare.com/cdn-cgi/trace': { statusCode: 200, body: 'loc=TW\n' },
    'www.cloudflare.com/cdn-cgi/trace': { statusCode: 200, body: 'loc=TW\n' },
    'ipwho.is/': { statusCode: 200, body: '{"success":true,"country_code":"TW"}' },
    'ipapi.co/json/': { statusCode: 200, body: '{"country_code":"TW"}' },
    'chatgpt.com/': { statusCode: 200, body: '<html><title>ChatGPT</title></html>' },
    'ios.chat.openai.com/public-api/mobile/server_status/v1': {
      statusCode: 200, body: '{"status":"normal","message":null}'
    },
    'api.openai.com/v1/models': {
      statusCode: 401,
      body: '{"error":{"message":"Incorrect API key","type":"invalid_request_error","code":"invalid_api_key"}}'
    },
    'claude.ai/': { statusCode: 200, body: '<html><title>Claude</title></html>' },
    'api.anthropic.com/v1/models': {
      statusCode: 401,
      body: '{"type":"error","error":{"type":"authentication_error","message":"invalid x-api-key"}}'
    },
    'gemini.google.com/app': {
      statusCode: 200,
      body: '<html><title>Google Gemini</title><script>WIZ_global_data={"a":"\\"45631641\\":true"};</script></html>'
    },
    'generativelanguage.googleapis.com/v1beta/models': {
      statusCode: 400, body: validGeminiInvalidKey
    }
  }
  const ctx = {
    $task: {
      fetch(req) {
        calls.push(req)
        const key = Object.keys(defaults).find(k => new URL(req.url).href.startsWith('https://' + k))
        assert.ok(key, 'unexpected URL: ' + req.url)
        const val = overrides[key] !== undefined ? overrides[key] : defaults[key]
        if (val instanceof Error) return Promise.reject(val)
        return Promise.resolve(val)
      }
    },
    setTimeout, clearTimeout
  }
  runInNewContext(definitions, ctx, { timeout: 2000 })
  return { ctx, calls }
}

test('OpenAI CF Managed Challenge falls through to mobile status + strict API probe', async () => {
  const cfChallenge = {
    statusCode: 403,
    headers: { 'cf-mitigated': 'challenge' },
    body: '<html><title>Just a moment...</title></html>'
  }
  const passRun = buildContext({ 'chatgpt.com/': cfChallenge })
  const passRes = await passRun.ctx.testNode('openai', 'TW-01')
  assert.equal(passRes.status, 'pass')
  assert.match(passRes.reason, /mobile status \+ structured OpenAI API/)
  assert.ok(passRun.calls.some(c => c.url.includes('ios.chat.openai.com')))

  const mobileFail = buildContext({
    'chatgpt.com/': cfChallenge,
    'ios.chat.openai.com/public-api/mobile/server_status/v1': { statusCode: 403, body: '<html>blocked</html>' }
  })
  assert.equal((await mobileFail.ctx.testNode('openai', 'TW-01')).status, 'uncertain')

  const mobileRegionBlock = buildContext({
    'chatgpt.com/': cfChallenge,
    'ios.chat.openai.com/public-api/mobile/server_status/v1': {
      statusCode: 403, body: '{"error":{"code":"unsupported_country_region_territory"}}'
    }
  })
  assert.equal((await mobileRegionBlock.ctx.testNode('openai', 'TW-01')).status, 'fail')

  // Plain non-challenge 403 must NOT bypass to mobile/API.
  const plain403 = buildContext({
    'chatgpt.com/': { statusCode: 403, body: '<html>Access Denied</html>' }
  })
  const plainRes = await plain403.ctx.testNode('openai', 'TW-01')
  assert.equal(plainRes.status, 'uncertain')
  assert.ok(!plain403.calls.some(c => c.url.includes('ios.chat.openai.com')))

  const apiTerritoryBlock = buildContext({
    'api.openai.com/v1/models': {
      statusCode: 403,
      body: '{"error":{"message":"Country, region, or territory not supported"}}'
    }
  })
  assert.equal((await apiTerritoryBlock.ctx.testNode('openai', 'TW-01')).status, 'fail')
})

test('Gemini Web enforces Wiz 45631641 availability flag, /faq redirect block, and 200 challenge guard', async () => {
  const passRun = buildContext()
  const passRes = await passRun.ctx.testNode('gemini', 'TW-01')
  assert.equal(passRes.status, 'pass')
  assert.match(passRes.reason, /45631641=true/)

  for (const body of [
    '<html><script>WIZ_global_data={"a":"\\"45631641\\":false"};</script></html>',
    '<html><script>{"45631641":false}</script></html>'
  ]) {
    const blocked = buildContext({ 'gemini.google.com/app': { statusCode: 200, body } })
    const res = await blocked.ctx.testNode('gemini', 'TW-01')
    assert.equal(res.status, 'fail', body)
    assert.match(res.reason, /45631641=false/)
  }

  for (const location of ['https://gemini.google.com/faq', 'https://gemini.google.com/unsupported', '/faq']) {
    const redir = buildContext({
      'gemini.google.com/app': { statusCode: 302, headers: { Location: location }, body: '' }
    })
    assert.equal((await redir.ctx.testNode('gemini', 'TW-01')).status, 'fail', location)
  }

  const challenge200 = buildContext({
    'gemini.google.com/app': { statusCode: 200, body: '<html><title>Just a moment...</title></html>' }
  })
  assert.equal((await challenge200.ctx.testNode('gemini', 'TW-01')).status, 'uncertain')
})

test('Gemini uses cp.cloudflare.com trace first and falls back cleanly on TLS/network error', async () => {
  const fallbackRun = buildContext({
    'cp.cloudflare.com/cdn-cgi/trace': new Error('TLS connect error'),
    'cloudflare.com/cdn-cgi/trace': { statusCode: 200, body: 'loc=JP\n' }
  })
  const res = await fallbackRun.ctx.testNode('gemini', 'JP-01')
  assert.equal(res.status, 'pass')
  assert.equal(res.region, 'JP')
  assert.equal(fallbackRun.calls[0].url, 'https://cp.cloudflare.com/cdn-cgi/trace')
  assert.equal(fallbackRun.calls[1].url, 'https://cloudflare.com/cdn-cgi/trace')
})

test('single-provider scan pre-sorts candidates by latency and respects MAX_SINGLE_SCAN=12 cap', async () => {
  const nodes = Array.from({ length: 16 }, (_, i) => `TW-${String(i + 1).padStart(2, '0')}`)
  // Give TW-15 the lowest latency so it MUST be probed first even though it is near the end.
  const latencies = Object.fromEntries(nodes.map((n, i) => [n, [true, i === 14 ? 22 : 100 + i * 10]]))
  const probedPolicies = new Set()
  const responses = []
  let selectedWrite = null

  const ctx = {
    $environment: {
      sourcePath: 'https://example.test/ai-node-sifter.js#provider=claude',
      params: '', executeType: '1'
    },
    $prefs: { valueForKey: () => '', setValueForKey: () => true },
    $configuration: {
      async sendMessage(message) {
        if (message.action === 'get_customized_policy') {
          return { ret: { '🧠 Claude安全节点': { candidates: ['reject', ...nodes] } } }
        }
        if (message.action === 'get_policy_state') {
          return { ret: { '🧠 Claude安全节点': ['reject'] } }
        }
        if (message.action === 'url_latency_benchmark') {
          const out = {}
          for (const node of message.content) out[node] = latencies[node]
          return { ret: out }
        }
        if (message.action === 'set_policy_state') {
          selectedWrite = message.content['🧠 Claude安全节点']
          return { ret: {} }
        }
        throw new Error('unexpected action: ' + message.action)
      }
    },
    $task: {
      fetch(req) {
        probedPolicies.add(req.opts.policy)
        if (req.url.includes('/cdn-cgi/trace')) return Promise.resolve({ statusCode: 200, body: 'loc=TW\n' })
        if (req.url.includes('api.anthropic.com')) {
          return Promise.resolve({
            statusCode: 401,
            body: '{"type":"error","error":{"type":"authentication_error","message":"invalid key"}}'
          })
        }
        return Promise.resolve({ statusCode: 200, body: '<html><title>Claude</title></html>' })
      }
    },
    $done(value) { responses.push(value) },
    $notify() { throw new Error('manual run must not notify') },
    setTimeout, clearTimeout
  }

  await runInNewContext(script, ctx, { timeout: 3000 })
  assert.equal(probedPolicies.size, 12, 'single-provider scan must cap at MAX_SINGLE_SCAN=12')
  assert.ok(probedPolicies.has('TW-15'), 'lowest-latency node TW-15 must be prioritized ahead of slow tail')
  assert.ok(!probedPolicies.has('TW-16'), 'slowest tail node TW-16 should be outside the cap')
  assert.equal(selectedWrite, 'TW-15', 'fastest verified node should be selected')
  assert.equal(responses.length, 1)
  assert.match(responses[0].htmlMessage, /v0\.4\.0/)
  assert.match(responses[0].htmlMessage, /通过 12 \/ 共测 12/)
})
