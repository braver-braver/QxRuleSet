// Offline Claude node-sifter cases; never contact Anthropic or use real keys.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const full = readFileSync(new URL('../ai-node-sifter.js', import.meta.url), 'utf8')
const entryPoint = '\n;(async () => {'
assert.equal(full.split(entryPoint).length, 2, 'test pure helpers without invoking policy mutation')
const definitions = full.split(entryPoint)[0]

async function probe(api, web = { statusCode: 200, body: '<html>Claude</html>' }) {
  const requests = []
  const context = {
    $task: {
      fetch(req) {
        requests.push(req)
        return Promise.resolve(req.url.includes('api.anthropic.com') ? api : web)
      }
    },
    setTimeout, clearTimeout
  }
  runInNewContext(definitions, context, { timeout: 1500 })
  const result = await context.testClaude('TEST-CLAUDE-NODE', 'US')
  assert.ok(requests.every(req => req.opts && req.opts.policy === 'TEST-CLAUDE-NODE'))
  return { result, requests }
}

test('read-only Claude API GET returns PASS only for structured authentication rejection', async () => {
  const { result, requests } = await probe({
    statusCode: 401,
    body: '{"type":"error","error":{"type":"authentication_error","message":"invalid x-api-key"}}'
  })
  assert.equal(result.status, 'pass')
  assert.match(result.reason, /reachability only/)
  assert.equal(requests.length, 2)
  const api = requests.find(req => req.url.includes('api.anthropic.com'))
  assert.equal(api.url, 'https://api.anthropic.com/v1/models')
  assert.equal(api.method, 'GET')
  assert.equal(api.body, undefined, 'probe must not send a Messages request')
  assert.equal(api.headers['x-api-key'], 'invalid-key-for-reachability-test')
})

test('structured 400 invalid_request_error may prove reachability but not account entitlement', async () => {
  const { result } = await probe({
    statusCode: 400,
    body: '{"type":"error","error":{"type":"invalid_request_error","message":"Bad input"}}'
  })
  assert.equal(result.status, 'pass')
})

test('generic 400/401/200 must not automatically select a node', async () => {
  for (const statusCode of [400, 401, 200]) {
    const { result } = await probe({ statusCode, body: '<html>Proxy Error</html>' })
    assert.equal(result.status, 'uncertain', String(statusCode))
  }
})

test('429 and 529 are UNCERTAIN, not PASS', async () => {
  for (const statusCode of [429, 529]) {
    const { result } = await probe({ statusCode, body: '{}' })
    assert.equal(result.status, 'uncertain', String(statusCode))
    assert.match(result.reason, /rate limited|overloaded/)
  }
})

test('explicit geo block is FAIL regardless of generic error status', async () => {
  for (const statusCode of [400, 401, 403, 451]) {
    const { result } = await probe({
      statusCode,
      body: statusCode === 451 ? '' : '{"error":{"message":"User location is not supported"}}'
    })
    assert.equal(result.status, 'fail', String(statusCode))
  }
})

test('Cloudflare challenge falls through to structured Anthropic API check (and still rejects invalid gateway)', async () => {
  const validPass = await probe(
    { statusCode: 401, body: '{"type":"error","error":{"type":"authentication_error","message":"invalid key"}}' },
    { statusCode: 403, headers: { 'cf-mitigated': 'challenge' }, body: 'Checking your browser' }
  )
  assert.equal(validPass.result.status, 'pass')
  assert.match(validPass.result.reason, /CF-challenged/)
  assert.equal(validPass.requests.length, 2)

  const invalidGateway = await probe(
    { statusCode: 401, body: '{"type":"authentication_error"}' },
    { statusCode: 403, headers: { 'cf-mitigated': 'challenge' }, body: 'Checking your browser' }
  )
  assert.equal(invalidGateway.result.status, 'uncertain')
  assert.equal(invalidGateway.requests.length, 2)

  const plain403 = await probe(
    { statusCode: 401, body: '{"type":"error","error":{"type":"authentication_error"}}' },
    { statusCode: 403, body: '<html>Forbidden</html>' }
  )
  assert.equal(plain403.result.status, 'uncertain')
  assert.equal(plain403.requests.length, 1, 'non-challenge generic 403 must not probe API')
})

test('Claude HTML static strings do not masquerade as a region or bot challenge', async () => {
  const { result } = await probe(
    { statusCode: 401, body: '{"type":"error","error":{"type":"authentication_error"}}' },
    { statusCode: 200, body: '<html><script>const text="not available in your country"; const hint="cf-chl-";</script></html>' }
  )
  assert.equal(result.status, 'pass')
})

test('explicit unsupported-region page title is still a FAIL', async () => {
  const { result } = await probe(
    { statusCode: 401, body: '{"type":"authentication_error"}' },
    { statusCode: 200, body: '<html><title>Country not supported</title></html>' }
  )
  assert.equal(result.status, 'fail')
})
test('gateway JSON without full Anthropic envelope stays UNCERTAIN', async () => {
  for (const statusCode of [400, 401]) {
    for (const body of [
      '{"type":"authentication_error"}',
      '{"error":{"type":"authentication_error"}}',
      '{"type":"proxy_error","error":{"type":"authentication_error"}}',
      '{"type":"error","error":"authentication_error"}',
      '{"type":"invalid_request_error"}'
    ]) {
      const { result } = await probe({ statusCode, body })
      assert.equal(result.status, 'uncertain', statusCode + ': ' + body)
    }
  }
})

test('Claude web cross-site or malformed redirects cannot result in node PASS', async () => {
  const valid = {
    statusCode: 401,
    body: '{"type":"error","error":{"type":"authentication_error","message":"invalid key"}}'
  }
  for (const location of [
    'https://portal.example/login',
    'https://claude.ai.evil.example/login',
    'https://claude.ai@portal.example/login',
    '/cdn-cgi/challenge-platform/start',
    'https://claude.ai/cdn-cgi/challenge-platform/start',
    '//portal.example/login',
    'http://claude.ai/login'
  ]) {
    const { result, requests } = await probe(valid, {
      statusCode: 302, headers: { Location: location }, body: ''
    })
    assert.equal(result.status, 'uncertain', location)
    assert.equal(requests.length, 1, 'do not probe API after untrusted redirect')
  }
})

test('Claude web known login redirects remain acceptable as reachability evidence', async () => {
  const valid = {
    statusCode: 401,
    body: '{"type":"error","error":{"type":"authentication_error","message":"invalid key"}}'
  }
  for (const location of [
    '/login',
    'https://claude.ai/login',
    'https://anthropic.auth0.com/authorize'
  ]) {
    const { result } = await probe(valid, {
      statusCode: 302, headers: { Location: location }, body: ''
    })
    assert.equal(result.status, 'pass', location)
  }
})

test('Claude HTTP 200 challenge title without valid Anthropic API envelope stays UNCERTAIN', async () => {
  const { result, requests } = await probe(
    { statusCode: 401, body: '{"type":"authentication_error"}' },
    { statusCode: 200, body: '<html><title>Just a moment...</title><body>Checking your browser</body></html>' }
  )
  assert.equal(result.status, 'uncertain')
  assert.equal(requests.length, 2)
})

test('Claude web 204 without a page must not be a PASS', async () => {
  const { result, requests } = await probe(
    { statusCode: 401, body: '{"type":"error","error":{"type":"authentication_error"}}' },
    { statusCode: 204, body: '' }
  )
  assert.equal(result.status, 'uncertain')
  assert.equal(requests.length, 1)
})

test('Claude official app-unavailable-in-region redirect and title return FAIL (never PASS)', async () => {
  const validApi = {
    statusCode: 401,
    body: '{"type":"error","error":{"type":"authentication_error","message":"invalid key"}}'
  }
  for (const location of [
    'https://claude.ai/app-unavailable-in-region',
    'https://www.anthropic.com/app-unavailable-in-region?ref=claude',
    '/app-unavailable-in-region'
  ]) {
    const { result, requests } = await probe(validApi, {
      statusCode: 302, headers: { Location: location }, body: ''
    })
    assert.equal(result.status, 'fail', location)
    assert.equal(requests.length, 1, 'region redirect must fail immediately without calling API')
  }
  const landing = await probe(validApi, {
    statusCode: 200,
    body: '<html><head><title>App unavailable in region | Claude by Anthropic</title></head></html>'
  })
  assert.equal(landing.result.status, 'fail')

  const apiBlocked = await probe({
    statusCode: 400,
    body: '{"type":"error","error":{"message":"Access to Anthropic models is not allowed from unsupported countries, regions, or territories."}}'
  })
  assert.equal(apiBlocked.result.status, 'fail')
})
