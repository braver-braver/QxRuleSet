/**
 * AI Node Sifter for Quantumult X
 * version: 0.4.0
 * updated: 2026-12-18
 *
 * Goal:
 * - keep AI traffic on a node that is actually accepted by the provider
 * - prefer stability over lowest latency
 * - support fail-closed mode and sticky recovery mode
 * - sticky recovery keeps/restores the last verified node across transient network changes
 *
 * Uses Quantumult X configuration APIs:
 * - get_customized_policy
 * - get_policy_state
 * - url_latency_benchmark
 * - set_policy_state
 *
 * Examples:
 * event-interaction .../ai-node-sifter.js#provider=openai
 * event-interaction .../ai-node-sifter.js#provider=claude
 * event-interaction .../ai-node-sifter.js#provider=gemini
 * event-interaction .../ai-node-sifter.js#provider=all (legacy shared AI exit)
 * event-network .../ai-node-sifter.js#provider=all&mode=sticky&trigger=network&delay=7 (legacy macOS configurations)
 */

const VERSION = "0.4.0"
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
const CONCURRENCY = 3
// Limit candidate fanout so large airport subscriptions do not time out QX tasks.
const MAX_SINGLE_SCAN = 12
const MAX_JOINT_SCAN = 9
const TIMEOUT = 7000
const TRACE_TIMEOUT = 4500
const FAIL_CLOSED = "reject"
const PREF_PREFIX = "qxrule.ai-node-sifter."
// A network event supersedes older checks; settle after the latest event.

const PROVIDERS = {
  openai: {
    name: "OpenAI",
    policy: "🤖 OpenAI安全节点",
    preferredRegions: ["US", "GB", "JP", "SG", "TW"],
    traceUrl: "https://chatgpt.com/cdn-cgi/trace",
    fallbackTraceUrls: [
      "https://api.openai.com/cdn-cgi/trace",
      "https://cp.cloudflare.com/cdn-cgi/trace"
    ],
    webUrl: "https://chatgpt.com",
    mobileStatusUrl: "https://ios.chat.openai.com/public-api/mobile/server_status/v1",
    apiUrl: "https://api.openai.com/v1/models"
  },
  claude: {
    name: "Claude",
    policy: "🧠 Claude安全节点",
    preferredRegions: ["US", "GB", "JP", "SG", "TW"],
    traceUrl: "https://claude.ai/cdn-cgi/trace",
    fallbackTraceUrls: ["https://cp.cloudflare.com/cdn-cgi/trace"],
    webUrl: "https://claude.ai",
    apiUrl: "https://api.anthropic.com/v1/models"
  },
  gemini: {
    name: "Gemini",
    policy: "✨ Gemini安全节点",
    preferredRegions: ["US", "JP", "SG", "GB", "TW"],
    traceUrl: "https://cp.cloudflare.com/cdn-cgi/trace",
    fallbackTraceUrls: [
      "https://cloudflare.com/cdn-cgi/trace",
      "https://www.cloudflare.com/cdn-cgi/trace",
      "https://ipwho.is/",
      "https://ipapi.co/json/"
    ],
    webUrl: "https://gemini.google.com/app",
    apiUrl: "https://generativelanguage.googleapis.com/v1beta/models?key=AIzaTest00000000000000000000000000"
  },
  all: {
    name: "海外AI",
    policy: "🛡 AI联合安全节点",
    preferredRegions: ["US", "GB", "JP", "SG", "TW"]
  }
}

function parseArgs() {
  let out = {}
  let src = String(($environment && $environment.sourcePath) || "")
  let params = String(($environment && $environment.params) || "")
  let hash = src.indexOf("#") >= 0 ? src.split("#").pop() : ""
  let raw = [hash, params].filter(Boolean).join("&")
  raw.split("&").forEach(part => {
    let i = part.indexOf("=")
    if (i > 0) {
      let k = decodeURIComponent(part.slice(0, i))
      let v = decodeURIComponent(part.slice(i + 1))
      out[k] = v
    }
  })
  if (!out.provider) {
    let p = params.toLowerCase()
    if (p.indexOf("openai") >= 0 || p.indexOf("chatgpt") >= 0) out.provider = "openai"
    else if (p.indexOf("claude") >= 0 || p.indexOf("anthropic") >= 0) out.provider = "claude"
    else if (p.indexOf("gemini") >= 0) out.provider = "gemini"
  }
  return out
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, Math.max(0, Number(ms) || 0)))
}

function prefKey(provider, suffix) {
  return PREF_PREFIX + provider + "." + suffix
}

function loadLastGood(provider) {
  try {
    let raw = $prefs.valueForKey(prefKey(provider, "last-good"))
    let value = raw ? JSON.parse(raw) : null
    if (!value || !value.node) return null
    return value
  } catch (_) {
    return null
  }
}

function saveLastGood(provider, result) {
  if (!result || result.status !== "pass" || !result.node) return false
  try {
    return $prefs.setValueForKey(JSON.stringify({
      node: result.node,
      region: result.region || "",
      verifiedAt: Date.now()
    }), prefKey(provider, "last-good"))
  } catch (_) {
    return false
  }
}

function recordNetworkEvent(provider) {
  // All simultaneous QX task invocations share $prefs, not JS globals.
  // A fresh token ensures the most recent network change wins even if two
  // events arrive in the same millisecond.
  let token = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2)
  try {
    if ($prefs.setValueForKey(token, prefKey(provider, "network-event")) === false) return ""
  } catch (_) {
    return ""
  }
  return token
}

function isLatestNetworkEvent(provider, token) {
  if (!token) return true // Persistence unavailable: run without coalescing.
  try {
    return $prefs.valueForKey(prefKey(provider, "network-event")) === token
  } catch (_) {
    return true
  }
}

function isStickyMode(args) {
  return String((args && args.mode) || "").toLowerCase() === "sticky"
}

function isNetworkRun(args) {
  return String((args && args.trigger) || "").toLowerCase() === "network"
}

function qx(action, content) {
  let message = { action: action }
  if (typeof content !== "undefined") message.content = content
  return $configuration.sendMessage(message).then(r => {
    if (!r || r.error) throw new Error((r && r.error) || action + " failed")
    return r.ret || {}
  })
}

function getHeader(headers, name) {
  let target = String(name).toLowerCase()
  let source = headers || {}
  let keys = Object.keys(source)
  for (let i = 0; i < keys.length; i++) {
    if (String(keys[i]).toLowerCase() === target) return String(source[keys[i]] || "")
  }
  return ""
}

function fetchWithTimeout(request) {
  return new Promise((resolve, reject) => {
    let settled = false
    let timer = setTimeout(() => {
      if (settled) return
      settled = true
      reject(new Error("timeout"))
    }, request.timeout || TIMEOUT)

    $task.fetch(request).then(resp => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(resp)
    }, err => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(err)
    })
  })
}

function hasRegionBlock(body) {
  let t = String(body || "").toLowerCase()
  return (/"(?:status|code)"\s*:\s*"(?:failed_precondition|unsupported_country)"/.test(t) &&
      /location|region|country/.test(t)) ||
    /"unsupported_(?:country|region)"\s*:\s*true/.test(t) ||
    /"(?:code|reason)"\s*:\s*"unsupported_(?:country|region)[^"]*"/.test(t) ||
    t.indexOf("country not supported") >= 0 ||
    t.indexOf("country, region, or territory not supported") >= 0 ||
    t.indexOf("not available in your country") >= 0 ||
    t.indexOf("not available in your region") >= 0 ||
    t.indexOf("service is not available in your territory") >= 0 ||
    t.indexOf("not allowed from unsupported countries") >= 0 ||
    t.indexOf("location is not supported for the api use") >= 0 ||
    /(?:user )?location[^.]{0,40}(?:not supported|unsupported)/.test(t)
}

function pageTitle(body) {
  let m = String(body || "").match(/<title[^>]*>([^<]*)<\/title>/i)
  return m ? m[1].trim().toLowerCase() : ""
}

function isBotChallenge(resp, body) {
  if (getHeader(resp && resp.headers, "cf-mitigated").toLowerCase() === "challenge") return true
  if (/^(just a moment\b|checking your browser\b|verify you are human\b)/i.test(pageTitle(body))) return true
  let status = Number(resp && resp.statusCode)
  if (status !== 403 && status !== 503) return false
  let t = String(body || "").toLowerCase()
  return t.indexOf("challenge-platform") >= 0 ||
    t.indexOf("cf-chl-") >= 0 ||
    t.indexOf("checking your browser") >= 0 ||
    t.indexOf("verify you are human") >= 0
}

function normalizeRegion(value) {
  let v = String(value || "").toUpperCase()
  if (v === "UK") return "GB"
  return /^[A-Z]{2}$/.test(v) ? v : ""
}

function parseTraceRegion(url, body) {
  let text = String(body || "")
  if (/\/cdn-cgi\/trace(?:[?#]|$)/i.test(url)) {
    let m = text.match(/(?:^|\n)loc=([A-Z]{2})(?:\n|$)/)
    return normalizeRegion(m && m[1])
  }
  try {
    let data = JSON.parse(text || "{}")
    if (!data || data.success === false) return ""
    return normalizeRegion(data.country_code || data.country)
  } catch (_) {
    return ""
  }
}

async function getRegion(provider, node) {
  let cfg = PROVIDERS[provider]
  let urls = [cfg.traceUrl].concat(cfg.fallbackTraceUrls || []).filter(Boolean)
  for (let i = 0; i < urls.length; i++) {
    let url = urls[i]
    try {
      let resp = await fetchWithTimeout({
        url: url,
        opts: { policy: node, redirection: false },
        timeout: TRACE_TIMEOUT,
        headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9" }
      })
      if (resp.statusCode === 200) {
        let region = parseTraceRegion(url, resp.body)
        if (region) return region
      }
    } catch (_) {}
  }
  return ""
}

// Combined iOS policy must require provider-authored error envelopes rather
// than treating an arbitrary gateway HTTP 400/401 as "unlocked".
function isOpenAIInvalidKeyEnvelope(body) {
  try {
    let parsed = JSON.parse(String(body || "{}"))
    return !!parsed && !!parsed.error &&
      typeof parsed.error === "object" && !Array.isArray(parsed.error) &&
      parsed.error.code === "invalid_api_key"
  } catch (_) { return false }
}

function hasOpenAIModelsEnvelope(body) {
  try {
    let parsed = JSON.parse(String(body || "{}"))
    return !!parsed && Array.isArray(parsed.data) &&
      parsed.data.some(model => model && typeof model.id === "string" && model.id.length)
  } catch (_) { return false }
}

function isGeminiInvalidKeyEnvelope(body, status) {
  try {
    let parsed = JSON.parse(String(body || "{}"))
    let error = parsed && parsed.error
    if (!error || typeof error !== "object" || Array.isArray(error)) return false
    if (typeof error.code === "number" && error.code !== status) return false
    if (status === 400 && error.status !== "INVALID_ARGUMENT") return false
    if (status === 401 && error.status !== "UNAUTHENTICATED") return false
    if (status !== 400 && status !== 401) return false
    if (!Array.isArray(error.details)) return false
    return error.details.some(detail =>
      detail && detail["@type"] === "type.googleapis.com/google.rpc.ErrorInfo" &&
      detail.reason === "API_KEY_INVALID" && detail.domain === "googleapis.com" &&
      detail.metadata && detail.metadata.service === "generativelanguage.googleapis.com"
    )
  } catch (_) { return false }
}

function hasGeminiModelsEnvelope(body) {
  try {
    let parsed = JSON.parse(String(body || "{}"))
    return !!parsed && Array.isArray(parsed.models) &&
      parsed.models.some(model => model && typeof model.name === "string" && model.name.length)
  } catch (_) { return false }
}

function isTrustedOpenAIRedirect(resp) {
  let location = getHeader(resp && resp.headers, "location").trim()
  if (!location) return false
  if (/^\/(?!\/)/.test(location) || /^[?#]/.test(location)) return true
  let match = location.match(/^https:\/\/([a-z0-9.-]+)(?::443)?(?:[\/?#]|$)/i)
  if (!match) return false
  let host = match[1].toLowerCase()
  return ["chatgpt.com", "openai.com"].some(domain =>
    host === domain || host.endsWith("." + domain))
}

function isTrustedGeminiRedirect(resp) {
  let location = getHeader(resp && resp.headers, "location").trim()
  if (!location) return false
  if (isGeminiRegionRedirect(resp)) return false
  // QX was sent to the HTTPS gemini.google.com origin.
  if (/^\/(?!\/)/.test(location) || /^[?#]/.test(location)) return true
  let match = location.match(/^https:\/\/([a-z0-9.-]+)(?::443)?(?:[\/?#]|$)/i)
  if (!match) return false
  return ["accounts.google.com", "consent.google.com", "gemini.google.com"]
    .indexOf(match[1].toLowerCase()) >= 0
}

function isGeminiRegionRedirect(resp) {
  let status = Number(resp && resp.statusCode)
  if ([301, 302, 303, 307, 308].indexOf(status) === -1) return false
  let location = getHeader(resp && resp.headers, "location").trim()
  if (!location) return false
  let path = ""
  if (/^\/(?!\/)/.test(location)) {
    path = location.split(/[?#]/)[0]
  } else {
    let found = location.match(/^https:\/\/([a-z0-9.-]+)(?::443)?(\/[^?#]*)?(?:[?#]|$)/i)
    if (!found) return false
    if (found[1].toLowerCase() !== "gemini.google.com") return false
    path = found[2] || "/"
  }
  return /^\/(?:faq|unsupported)(?:\/|$)/i.test(path)
}

function parseGeminiWebAvailability(body) {
  // Google WIZ_global_data encodes Gemini Web region availability in flag 45631641
  // (either escaped \"45631641\":true or plain "45631641":true).
  let m = String(body || "").match(/\\?"45631641\\?"\s*:\s*(true|false)/i)
  if (!m) return null
  return m[1].toLowerCase() === "true"
}

function isOpenAIMobileStatusEnvelope(body) {
  try {
    let parsed = JSON.parse(String(body || "{}"))
    return !!parsed && typeof parsed === "object" && !Array.isArray(parsed) &&
      typeof parsed.status === "string" && parsed.status.length > 0
  } catch (_) {
    return false
  }
}

async function testOpenAI(node, region, strict) {
  let cfg = PROVIDERS.openai
  let web
  try {
    web = await fetchWithTimeout({
      url: cfg.webUrl,
      opts: { policy: node, redirection: false },
      timeout: TIMEOUT,
      headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9" }
    })
  } catch (e) {
    return { status: "uncertain", reason: "web network error", region: region }
  }

  let wb = String(web.body || "")
  let wTitle = pageTitle(wb)
  if (web.statusCode === 451 ||
      /country not supported|unsupported country|not available in your country|not available in your region/i.test(wTitle) ||
      (wb.trim().charAt(0) === "{" && hasRegionBlock(wb)) ||
      (web.statusCode >= 400 && hasRegionBlock(wb))) {
    return { status: "fail", reason: "unsupported region", region: region }
  }
  let webChallenged = isBotChallenge(web, wb)
  let mobileVerified = false
  if (webChallenged) {
    // Cloudflare Managed Challenge on chatgpt.com often triggers on non-browser
    // clients even on clean residential exits. Verify the lightweight official
    // ChatGPT mobile status endpoint before falling through to the API check.
    try {
      let mobile = await fetchWithTimeout({
        url: cfg.mobileStatusUrl,
        opts: { policy: node, redirection: false },
        timeout: TIMEOUT,
        headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9" }
      })
      let mb = String(mobile.body || "")
      if (mobile.statusCode === 451 || hasRegionBlock(mb)) {
        return { status: "fail", reason: "mobile unsupported region", region: region }
      }
      if (mobile.statusCode === 200 && isOpenAIMobileStatusEnvelope(mb)) {
        mobileVerified = true
      } else {
        return { status: "uncertain", reason: "web challenge & mobile " + mobile.statusCode, region: region }
      }
    } catch (_) {
      return { status: "uncertain", reason: "web challenge & mobile network error", region: region }
    }
  } else {
    if (web.statusCode === 403) return { status: "uncertain", reason: "web 403", region: region }
    if (strict && web.statusCode !== 200 &&
        !([301, 302, 303, 307, 308].indexOf(web.statusCode) >= 0 &&
          isTrustedOpenAIRedirect(web))) {
      return { status: "uncertain", reason: "ChatGPT web unverified " + web.statusCode, region: region }
    }
    if (web.statusCode < 200 || web.statusCode >= 400) return { status: "uncertain", reason: "web " + web.statusCode, region: region }
  }

  try {
    let api = await fetchWithTimeout({
      url: cfg.apiUrl,
      opts: { policy: node },
      timeout: TIMEOUT,
      headers: { "Authorization": "Bearer sk-test-00000000", "User-Agent": UA }
    })
    let body = String(api.body || "")
    if (api.statusCode === 451 ||
        ((api.statusCode === 403 || (strict && api.statusCode >= 400)) && hasRegionBlock(body))) {
      return { status: "fail", reason: "API region blocked", region: region }
    }
    if (strict) {
      if ((api.statusCode === 401 && isOpenAIInvalidKeyEnvelope(body)) ||
          (api.statusCode === 200 && hasOpenAIModelsEnvelope(body))) {
        return {
          status: "pass",
          reason: mobileVerified
            ? "mobile status + structured OpenAI API response (web CF-challenged)"
            : "structured OpenAI API response",
          region: region
        }
      }
      return { status: "uncertain", reason: "OpenAI API unverified " + api.statusCode, region: region }
    }
    if (api.statusCode === 401 || api.statusCode === 429 || api.statusCode === 200) {
      return { status: "pass", reason: "web + API reachable", region: region }
    }
    if (api.statusCode === 403) return { status: "uncertain", reason: "API generic 403", region: region }
    return { status: "uncertain", reason: "API " + api.statusCode, region: region }
  } catch (e) {
    return { status: "uncertain", reason: "API network error", region: region }
  }
}

function anthropicApiErrorType(body) {
  try {
    let value = JSON.parse(String(body || "{}"))
    // Anthropic errors use { type: "error", error: { type, message } }.
    // A gateway's bare { type: "authentication_error" } is not proof.
    if (!value || value.type !== "error" || !value.error ||
        typeof value.error.type !== "string") return ""
    return value.error.type.toLowerCase()
  } catch (_) {
    return ""
  }
}

function isClaudeRegionUnavailable(resp, titleText) {
  if (/^app unavailable in region(?:\b|\s|\|)/i.test(String(titleText || "").trim())) return true
  let status = Number(resp && resp.statusCode)
  if ([301, 302, 303, 307, 308].indexOf(status) === -1) return false
  let location = getHeader(resp && resp.headers, "location").trim()
  if (!location) return false
  let path = ""
  if (/^\/(?!\/)/.test(location)) {
    path = location.split(/[?#]/)[0]
  } else {
    let found = location.match(/^https:\/\/([a-z0-9.-]+)(?::443)?(\/[^?#]*)?(?:[?#]|$)/i)
    if (!found) return false
    let host = found[1].toLowerCase()
    if (!["anthropic.com", "claude.com", "claude.ai"].some(domain =>
      host === domain || host.endsWith("." + domain))) return false
    path = found[2] || "/"
  }
  return /^\/app-unavailable-in-region\/?$/i.test(path)
}

function hasClaudeWebRegionBlock(resp, body) {
  let status = Number(resp && resp.statusCode)
  let text = String(body || "")
  let title = (text.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || ""
  // A normal HTML bundle may contain support/country/challenge strings in JS.
  // Only the actual error-page title, official region redirect, structured JSON,
  // or error HTTP status can establish a region block.
  return status === 451 ||
    isClaudeRegionUnavailable(resp, title) ||
    /country not supported|not available in your country|not available in your region/i.test(title) ||
    (text.trim().charAt(0) === "{" && hasRegionBlock(text)) ||
    (status >= 400 && hasRegionBlock(text))
}

function claudeWebTitle(body) {
  return pageTitle(body)
}

function isClaudeWebChallenge(resp, body) {
  return isBotChallenge(resp, body)
}

function isClaudeTrustedRedirect(resp) {
  let location = getHeader(resp && resp.headers, "location").trim()
  if (!location || /\/cdn-cgi\/challenge(?:-platform)?(?:[\/?#]|$)/i.test(location)) return false
  if (isClaudeRegionUnavailable(resp, "")) return false
  // The origin is HTTPS Claude. Relative paths and known first-party login
  // endpoints are normal; unknown portals and downgraded HTTP are not.
  if (/^\/(?!\/)/.test(location) || /^[?#]/.test(location)) return true
  let m = location.match(/^https:\/\/([a-z0-9.-]+)(?::443)?(?:[\/?#]|$)/i)
  if (!m) return false
  let host = m[1].toLowerCase()
  if (host === "anthropic.auth0.com") return true
  return ["claude.ai", "claude.com", "anthropic.com", "clau.de"].some(domain =>
    host === domain || host.endsWith("." + domain))
}

async function testClaude(node, region) {
  let cfg = PROVIDERS.claude
  let web
  try {
    web = await fetchWithTimeout({
      url: cfg.webUrl,
      opts: { policy: node, redirection: false },
      timeout: TIMEOUT,
      headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9" }
    })
  } catch (e) {
    return { status: "uncertain", reason: "web network error", region: region }
  }

  let wb = String(web.body || "")
  if (hasClaudeWebRegionBlock(web, wb)) return { status: "fail", reason: "unsupported region", region: region }
  // Cloudflare serves Managed Challenge (403 cf-mitigated: challenge) to non-browser
  // $task.fetch clients even on clean residential/supported exits. Do not abort early;
  // fall through to the structured Anthropic API probe (which still enforces region
  // blocks and rejects generic proxy/gateway errors).
  let webChallenged = isClaudeWebChallenge(web, wb)
  if (!webChallenged) {
    if (web.statusCode === 403) return { status: "uncertain", reason: "web 403", region: region }
    if ([301, 302, 303, 307, 308].indexOf(web.statusCode) >= 0) {
      if (!isClaudeTrustedRedirect(web)) return { status: "uncertain", reason: "web unexpected redirect", region: region }
    } else if (web.statusCode !== 200) {
      // 204, 304 and other non-page responses do not prove Claude Web loads.
      return { status: "uncertain", reason: "web " + web.statusCode, region: region }
    }
  }

  try {
    // A read-only probe with a deliberately invalid key; no Messages call.
    let api = await fetchWithTimeout({
      url: cfg.apiUrl,
      method: "GET",
      opts: { policy: node },
      timeout: TIMEOUT,
      headers: {
        "anthropic-version": "2023-06-01",
        "x-api-key": "invalid-key-for-reachability-test"
      }
    })
    let body = String(api.body || "")
    let errorType = anthropicApiErrorType(body)
    if (api.statusCode === 451 || hasRegionBlock(body)) {
      return { status: "fail", reason: "API region blocked", region: region }
    }
    if ((api.statusCode === 401 && errorType === "authentication_error") ||
        (api.statusCode === 400 && errorType === "invalid_request_error")) {
      // Network reachability only; cannot prove an account/model is authorized.
      return {
        status: "pass",
        reason: webChallenged
          ? "API structured response (web CF-challenged; reachability only)"
          : "web + API structured response (reachability only)",
        region: region
      }
    }
    if (api.statusCode === 429 || api.statusCode === 529) {
      return { status: "uncertain", reason: "API rate limited/overloaded", region: region }
    }
    if (api.statusCode === 403) return { status: "uncertain", reason: "API generic 403", region: region }
    return { status: "uncertain", reason: "API unverified " + api.statusCode, region: region }
  } catch (e) {
    return { status: "uncertain", reason: "API network error", region: region }
  }
}

async function testGemini(node, region, strict) {
  let cfg = PROVIDERS.gemini
  let web
  try {
    web = await fetchWithTimeout({
      url: cfg.webUrl,
      opts: { policy: node, redirection: false },
      timeout: TIMEOUT,
      headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9" }
    })
  } catch (e) {
    return { status: "uncertain", reason: "web network error", region: region }
  }

  let wb = String(web.body || "")
  let loc = getHeader(web.headers, "location").toLowerCase()
  if (web.statusCode === 451 || isGeminiRegionRedirect(web) ||
      (web.statusCode >= 400 && hasRegionBlock(wb))) {
    return { status: "fail", reason: "unsupported region", region: region }
  }
  if (isBotChallenge(web, wb)) return { status: "uncertain", reason: "web challenge", region: region }
  if (web.statusCode === 403) return { status: "uncertain", reason: "web 403", region: region }
  let webAvail = web.statusCode === 200 ? parseGeminiWebAvailability(wb) : null
  if (webAvail === false) {
    return { status: "fail", reason: "Gemini Web unsupported in region (45631641=false)", region: region }
  }
  let redirect = strict
    ? isTrustedGeminiRedirect(web)
    : (loc.indexOf("accounts.google.com") >= 0 ||
       loc.indexOf("gemini.google.com") >= 0 ||
       loc.indexOf("consent.google.com") >= 0)
  let webOkay = (strict ? web.statusCode === 200 : (web.statusCode >= 200 && web.statusCode < 300)) ||
    ([301, 302, 307, 308].indexOf(web.statusCode) >= 0 && redirect)
  if (!webOkay) return { status: "uncertain", reason: "web " + web.statusCode, region: region }

  try {
    let api = await fetchWithTimeout({
      url: cfg.apiUrl,
      opts: { policy: node },
      timeout: TIMEOUT,
      headers: { "User-Agent": UA }
    })
    let body = String(api.body || "")
    if (api.statusCode === 451 ||
        ((api.statusCode === 403 || (strict && api.statusCode >= 400)) && hasRegionBlock(body))) {
      return { status: "fail", reason: "API region blocked", region: region }
    }
    if (strict) {
      if (((api.statusCode === 400 || api.statusCode === 401) &&
           isGeminiInvalidKeyEnvelope(body, api.statusCode)) ||
          (api.statusCode === 200 && hasGeminiModelsEnvelope(body))) {
        return {
          status: "pass",
          reason: webAvail === true
            ? "Gemini Web (45631641=true) + structured Gemini API response"
            : "structured Gemini API response",
          region: region
        }
      }
      return { status: "uncertain", reason: "Gemini API unverified " + api.statusCode, region: region }
    }
    if ([200, 400, 401].indexOf(api.statusCode) >= 0) {
      return { status: "pass", reason: "web + API reachable", region: region }
    }
    if (api.statusCode === 403) return { status: "uncertain", reason: "API generic 403", region: region }
    return { status: "uncertain", reason: "API " + api.statusCode, region: region }
  } catch (e) {
    return { status: "uncertain", reason: "API network error", region: region }
  }
}

async function testNode(provider, node, strict) {
  let useStrict = strict !== false
  if (provider === "all") {
    // Verify the *same actual policy node* with each provider. Do not infer
    // joint support from the country label or an ordinary latency benchmark.
    let names = ["openai", "claude", "gemini"]
    let results = await Promise.all(names.map(name => testNode(name, node, true)))
    let failIndex = results.findIndex(result => result.status === "fail")
    if (failIndex >= 0) {
      return { node: node, status: "fail",
        reason: names[failIndex] + ": " + results[failIndex].reason,
        region: results[failIndex].region || "" }
    }
    let uncertainIndex = results.findIndex(result => result.status !== "pass")
    if (uncertainIndex >= 0) {
      return { node: node, status: "uncertain",
        reason: names[uncertainIndex] + ": " + results[uncertainIndex].reason,
        region: results[uncertainIndex].region || "" }
    }
    let commonRegion = results[0].region
    if (!commonRegion || results.some(result => result.region !== commonRegion)) {
      return { node: node, status: "uncertain",
        reason: "AI provider exit regions disagree", region: "" }
    }
    return { node: node, status: "pass",
      reason: "OpenAI + Claude + Gemini verified (reachability only)",
      region: commonRegion }
  }
  let cfg = PROVIDERS[provider]
  let region = await getRegion(provider, node)
  if (!region) return { node: node, status: "uncertain", reason: "exit region unknown", region: "" }
  if (cfg.preferredRegions.indexOf(region) < 0) {
    return { node: node, status: "fail", reason: "unexpected exit region " + region, region: region }
  }

  let r
  if (provider === "openai") r = await testOpenAI(node, region, useStrict)
  else if (provider === "claude") r = await testClaude(node, region)
  else r = await testGemini(node, region, useStrict)

  r.node = node
  return r
}

async function mapLimit(items, limit, fn) {
  let out = new Array(items.length)
  let cursor = 0
  async function worker() {
    while (true) {
      let i = cursor++
      if (i >= items.length) return
      try {
        out[i] = await fn(items[i], i)
      } catch (e) {
        out[i] = { node: items[i], status: "uncertain", reason: String(e), region: "" }
      }
    }
  }
  let workers = []
  let count = Math.min(limit, items.length)
  for (let i = 0; i < count; i++) workers.push(worker())
  await Promise.all(workers)
  return out
}

async function getCandidates(policy) {
  let ret = await qx("get_customized_policy", policy)
  let item = ret && ret[policy]
  let candidates = item && Array.isArray(item.candidates) ? item.candidates : []
  return candidates.filter(x => ["direct", "proxy", "reject"].indexOf(String(x).toLowerCase()) < 0)
}

async function getCurrentLeaf(policy) {
  let ret = await qx("get_policy_state")
  let path = ret && ret[policy]
  if (!Array.isArray(path) || !path.length) return ""
  return String(path[path.length - 1] || "")
}

async function benchmark(nodes) {
  if (!nodes.length) return {}
  try {
    return await qx("url_latency_benchmark", nodes)
  } catch (_) {
    return {}
  }
}

function latencyOf(result, node) {
  let v = result && result[node]
  if (!Array.isArray(v)) return Number.POSITIVE_INFINITY
  let n = Number(v[1])
  return n >= 0 ? n : Number.POSITIVE_INFINITY
}

function chooseBest(cfg, safe, latency, stickyRegion) {
  // Stability first: if the previous exit region is still available, stay in that
  // region. Otherwise all verified regions are equal and latency breaks the tie.
  return safe.slice().sort((a, b) => {
    let aSame = stickyRegion && a.region === stickyRegion ? 0 : 1
    let bSame = stickyRegion && b.region === stickyRegion ? 0 : 1
    if (aSame !== bSame) return aSame - bSame
    return latencyOf(latency, a.node) - latencyOf(latency, b.node)
  })[0]
}

async function setPolicy(policy, target, args) {
  // Do not let a superseded network check overwrite a newer selection.
  if (args && isNetworkRun(args) &&
      !isLatestNetworkEvent(String(args.provider || "").toLowerCase(), args.networkToken)) {
    return false
  }
  return qx("set_policy_state", { [policy]: target })
}

function escapeHtml(v) {
  return String(v == null ? "" : v)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;")
}

function statusIcon(status) {
  return status === "pass" ? "✅" : status === "fail" ? "❌" : "⚠️"
}

function render(cfg, action, selected, results, latency) {
  let list = results || []
  let passCount = list.filter(r => r.status === "pass").length
  let rows = list.map(r => {
    let ms = latencyOf(latency || {}, r.node)
    let l = Number.isFinite(ms) ? " · " + ms + " ms" : ""
    return statusIcon(r.status) + " " + escapeHtml(r.node) + " · " + escapeHtml(r.region || "?") + l + "<br><small>" + escapeHtml(r.reason) + "</small>"
  }).join("<br><br>")

  let content = "<p style='font-family:-apple-system;font-size:large'>"
  content += "<b>" + escapeHtml(cfg.name) + " AI 安全节点</b> <small>v" + escapeHtml(VERSION) + "</small><br><br>"
  content += escapeHtml(action) + "<br>"
  content += "当前选择：<b>" + escapeHtml(selected || FAIL_CLOSED) + "</b>"
  if (list.length) {
    content += "<br><small>本次校验：通过 " + passCount + " / 共测 " + list.length + "</small>"
  }
  if (rows) content += "<br><br><hr>" + rows
  content += "</p>"
  return content
}

function isScheduledRun() {
  let t = String(($environment && $environment.executeType) || "")
  return t === "0" || t === "-1"
}

function isBackgroundRun(args) {
  return isScheduledRun() || isNetworkRun(args || parseArgs())
}

async function finish(cfg, action, selected, results, latency, args) {
  if (isNetworkRun(args) &&
      !isLatestNetworkEvent(String(args.provider || "").toLowerCase(), args.networkToken)) {
    $done() // A later network event owns recovery and notification.
    return
  }
  if (isBackgroundRun(args)) {
    // Healthy checks and successful last-good restoration stay quiet.
    // Uncertainty, confirmed failure and fallback/switch events notify.
    if (action.indexOf("仍安全") < 0 && action.indexOf("已恢复上次验证通过") < 0) {
      $notify("AI 安全节点 · " + cfg.name, action, selected || FAIL_CLOSED)
    }
    $done()
  } else {
    $done({
      title: "AI 安全节点 · " + cfg.name,
      htmlMessage: render(cfg, action, selected, results, latency)
    })
  }
}

;(async () => {
  let args = parseArgs()
  let provider = String(args.provider || "").toLowerCase()
  let cfg = PROVIDERS[provider]
  if (!cfg) throw new Error("missing or unsupported provider")

  let sticky = isStickyMode(args)

  if (isNetworkRun(args)) {
    args.networkToken = recordNetworkEvent(provider)
    let delaySeconds = Number(args.delay || 5)
    if (!Number.isFinite(delaySeconds)) delaySeconds = 5
    delaySeconds = Math.max(0, Math.min(15, delaySeconds))
    await sleep(delaySeconds * 1000)
    if (!isLatestNetworkEvent(provider, args.networkToken)) {
      $done() // The latest event will run its own check after settling.
      return
    }
  }

  let policy = cfg.policy
  let current = await getCurrentLeaf(policy)
  let candidates = await getCandidates(policy)
  let lastGood = loadLastGood(provider)

  if (!candidates.length) {
    // A shared three-provider policy must never retain a stale leaf with
    // no remaining candidates, even when desktop sticky recovery is enabled.
    if (!sticky || provider === "all") {
      await setPolicy(policy, FAIL_CLOSED, args)
      await finish(cfg, "没有候选节点，已 fail-closed", FAIL_CLOSED, [], {}, args)
    } else {
      await finish(cfg, "没有候选节点，保留当前策略并提醒", current || FAIL_CLOSED, [], {}, args)
    }
    return
  }

  let currentResult = null
  let rememberedResult = null
  let rejectedForThisScan = false

  // Sticky routing: first re-check the currently selected real node.
  if (current && candidates.indexOf(current) >= 0) {
    currentResult = await testNode(provider, current)

    if (currentResult.status === "pass") {
      if (isNetworkRun(args) && !isLatestNetworkEvent(provider, args.networkToken)) {
        $done()
        return
      }
      saveLastGood(provider, currentResult)
      await finish(cfg, "当前节点仍安全，保持不切换", current, [currentResult], {}, args)
      return
    }

    if (sticky && currentResult.status === "uncertain" &&
        (provider !== "all" || (lastGood && lastGood.node === current))) {
      // Preserve an uncertain desktop shared exit ONLY if the same leaf was
      // previously verified across all providers. An arbitrary manually
      // selected or unknown leaf cannot be treated as last-known-good.
      await finish(
        cfg,
        "当前节点暂时无法确认，保留原选择；网络稳定后将再次复核",
        current,
        [currentResult],
        {},
        args
      )
      return
    }

    if (!sticky || provider === "all") {
      // For the combined AI policy, a confirmed block or an unverified
      // manually selected leaf must be rejected *before* looking for alternatives.
      await setPolicy(policy, FAIL_CLOSED, args)
      rejectedForThisScan = true
    }
  } else if (sticky && lastGood && candidates.indexOf(lastGood.node) >= 0) {
    // QX may come back from sleep/reload with the static policy on reject.
    // Test the persisted last-known-good leaf directly, then restore it.
    rememberedResult = await testNode(provider, lastGood.node)

    if (rememberedResult.status === "pass") {
      await setPolicy(policy, lastGood.node, args)
      if (isNetworkRun(args) && !isLatestNetworkEvent(provider, args.networkToken)) {
        $done()
        return
      }
      saveLastGood(provider, rememberedResult)
      await finish(
        cfg,
        "已恢复上次验证通过的节点",
        lastGood.node,
        [rememberedResult],
        {},
        args
      )
      return
    }

    if (rememberedResult.status === "uncertain" && provider !== "all") {
      // Preserve continuity across transient network recovery for legacy
      // per-provider policies only. Shared AI requires a fresh three-way PASS
      // before it can restore a remembered node from reject.
      // This node was
      // previously verified; restore it, but notify because this run could not
      // positively re-verify it.
      await setPolicy(policy, lastGood.node, args)
      await finish(
        cfg,
        "网络状态仍不确定，已恢复上次验证节点；请留意可用性",
        lastGood.node,
        [rememberedResult],
        {},
        args
      )
      return
    }
  }

  let excluded = {}
  if (currentResult) excluded[currentResult.node] = true
  if (rememberedResult) excluded[rememberedResult.node] = true

  let scanTargets = candidates.filter(x => !excluded[x])
  // Pre-sort remaining candidates by latency when multiple nodes exist so fast,
  // live nodes are probed first and dead nodes do not consume the scan cap.
  let preLatency = scanTargets.length > 1 ? await benchmark(scanTargets) : {}
  let hasPreLatency = scanTargets.some(node => Number.isFinite(latencyOf(preLatency, node)))
  if (hasPreLatency) {
    scanTargets = scanTargets.slice().sort((a, b) => latencyOf(preLatency, a) - latencyOf(preLatency, b))
  }
  // Avoid an unbounded HTTP fanout on large subscriptions.
  // Unknown/unscanned candidates never become an automatic direct/proxy fallback.
  let scanCap = provider === "all" ? MAX_JOINT_SCAN : MAX_SINGLE_SCAN
  scanTargets = scanTargets.slice(0, scanCap)
  let results = await mapLimit(scanTargets, CONCURRENCY, node => testNode(provider, node))
  if (rememberedResult) results.unshift(rememberedResult)
  if (currentResult) results.unshift(currentResult)

  let safe = results.filter(x => x.status === "pass")
  if (!safe.length) {
    if (!sticky || provider === "all") {
      // Do not re-write reject when QX is already on reject (for example,
      // an inconclusive last-good restore). This also avoids races with
      // concurrent network events and unnecessary policy change notifications.
      if (!rejectedForThisScan && !(provider === "all" && current === FAIL_CLOSED)) {
        await setPolicy(policy, FAIL_CLOSED, args)
      }
      await finish(cfg, "没有验证通过的节点，已 fail-closed", FAIL_CLOSED, results, preLatency, args)
      return
    }

    // Legacy single-provider sticky recovery preserves existing selections.
    // Combined AI fail-closed handling above does not keep confirmed-bad exits.
    if (current && candidates.indexOf(current) >= 0) {
      await finish(cfg, "未找到可替代的验证节点，保留原选择并提醒", current, results, preLatency, args)
      return
    }

    // If QX is already on reject and the remembered node was explicitly FAIL,
    // keep reject rather than restoring a known-bad exit.
    await finish(cfg, "未找到验证通过的节点，当前保持 reject", FAIL_CLOSED, results, preLatency, args)
    return
  }

  let missingLatency = safe.map(x => x.node).filter(node => !Number.isFinite(latencyOf(preLatency, node)))
  let latency = Object.assign({}, preLatency, missingLatency.length ? await benchmark(missingLatency) : {})
  let stickyRegion = ""
  if (currentResult && currentResult.region) stickyRegion = currentResult.region
  else if (rememberedResult && rememberedResult.region) stickyRegion = rememberedResult.region
  else if (lastGood && lastGood.region) stickyRegion = lastGood.region

  let best = chooseBest(cfg, safe, latency, stickyRegion)

  await setPolicy(policy, best.node, args)
  if (isNetworkRun(args) && !isLatestNetworkEvent(provider, args.networkToken)) {
    $done()
    return
  }
  saveLastGood(provider, best)
  await finish(cfg, "已切换到验证通过的安全节点", best.node, results, latency, args)
})().catch(async e => {
  let args = parseArgs()
  let provider = String(args.provider || "").toLowerCase()
  let cfg = PROVIDERS[provider] || { name: provider || "AI", policy: "" }
  let sticky = isStickyMode(args)

  if (!sticky) {
    try {
      if (cfg.policy) await setPolicy(cfg.policy, FAIL_CLOSED, args)
    } catch (_) {}
  }

  let selected = FAIL_CLOSED
  if (sticky && cfg.policy) {
    try {
      selected = (await getCurrentLeaf(cfg.policy)) || FAIL_CLOSED
    } catch (_) {}
  }

  if (isBackgroundRun(args)) {
    $notify(
      "AI 安全节点 · " + cfg.name,
      sticky ? "筛选脚本异常，已保留当前选择" : "筛选脚本异常，已尝试 fail-closed",
      String(e)
    )
    $done()
  } else {
    $done({
      title: "AI 安全节点 · " + cfg.name,
      htmlMessage: "<p style='font-family:-apple-system;font-size:large'>脚本异常：<br>" +
        escapeHtml(e) +
        "<br><br>" +
        (sticky
          ? "已保留当前策略：" + escapeHtml(selected)
          : "已尝试切换到 reject。") +
        "</p>"
    })
  }
})
