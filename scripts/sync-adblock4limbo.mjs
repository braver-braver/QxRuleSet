import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Script } from 'node:vm'
import { pathToFileURL } from 'node:url'

const root = new URL('../quantumultX/rewrites/vendor/adblock4limbo/', import.meta.url)
const base = 'https://raw.githubusercontent.com/braver-braver/QxRuleSet/refs/heads/main/quantumultX/rewrites/vendor/adblock4limbo/'
const entry = 'https://limbopro.com/Adguard/Adblock4limbo.js'
export const quietStyle = '<style id="qxr-limbo-quiet">#limbo-ad-notice,#limbo-ad-notice-toast,.limbo-dh-pointer-box{display:none!important}</style>'
export const approvedLoaderUrls = new Set([
  'https://limbopro.com/Adguard/Adblock4limbo.user.js',
  'https://limbopro.com/Adguard/Adblock4limbo.function.js',
  'https://limbopro.com/Adguard/elementBlocker.user.js',
  'https://limbopro.com/Adguard/isAgent.js',
  'https://limbopro.com/Adguard/autoAdDetector.js',
  'https://limbopro.com/CSS/${domain}.css',
  'https://limbopro.com/CSS/limbopro.${domain}.css'
])

function stripJsComments(source) {
  let out = ''
  let quote = null
  let inRegex = false
  let inRegexClass = false
  let prevNonSpace = ''
  for (let i = 0; i < source.length; i++) {
    const ch = source[i]
    const next = source[i + 1]
    if (quote) {
      out += ch
      if (ch === '\\' && i + 1 < source.length) {
        out += source[++i]
      } else if (ch === quote) {
        quote = null
        prevNonSpace = ch
      }
      continue
    }
    if (inRegex) {
      out += ch
      if (ch === '\\' && i + 1 < source.length) {
        out += source[++i]
      } else if (ch === '[') {
        inRegexClass = true
      } else if (ch === ']') {
        inRegexClass = false
      } else if (ch === '/' && !inRegexClass) {
        inRegex = false
        prevNonSpace = ch
      }
      continue
    }
    if (ch === '/' && next === '/') {
      while (i < source.length && source[i] !== '\n') i++
      if (i < source.length) out += '\n'
      continue
    }
    if (ch === '/' && next === '*') {
      i += 2
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') out += '\n'
        i++
      }
      i++
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch
      out += ch
      continue
    }
    if (ch === '/' && (!prevNonSpace || '(=,:;!?[{&|^~+-*%<>'.includes(prevNonSpace))) {
      inRegex = true
      inRegexClass = false
      out += ch
      continue
    }
    out += ch
    if (!/\s/.test(ch)) prevNonSpace = ch
  }
  return out
}

export function validateLoaderSources(loader) {
  const code = stripJsComments(loader)
  if (/(?:src|href)\s*=\s*["'`]\s*\/\//i.test(code)) {
    throw new Error('Protocol-relative resource URL in upstream loader; review required')
  }
  if (/\b(?:eval|Function)\s*\(|\bimport\s*\(|\$task\.fetch|\$httpClient\b/.test(code)) {
    throw new Error('Unexpected dynamic execution or network call in upstream loader; review required')
  }
  const urls = code.match(/https?:\/\/[^\s"'`<>)]+/gi) ?? []
  if (urls.length === 0) {
    throw new Error('No approved resource URLs found in upstream loader; review required')
  }
  for (const url of urls) {
    if (!approvedLoaderUrls.has(url)) {
      throw new Error('Unexpected upstream loader resource URL; review required: ' + url)
    }
  }
}

function once(text, marker, replace) {
  if (text.split(marker).length !== 2) throw new Error('Upstream marker missing or duplicated: ' + marker)
  return text.replace(marker, () => replace)
}

export function render({ conf, loader, helper, license }) {
  if (!/^MIT License\r?$/m.test(license) || !/^Copyright \(c\)/m.test(license)) {
    throw new Error('Review upstream license before syncing')
  }
  for (const marker of ["notice.id = 'limbo-ad-notice'", "toast.id = 'limbo-ad-notice-toast'", "pointer.className = 'limbo-dh-pointer-box'"]) {
    if (!helper.includes(marker)) throw new Error('Upstream notice changed: ' + marker)
  }
  const rules = conf.replace(/\r\n/g, '\n').split('\n').map(line => line.trimEnd())
  if (rules.filter(l => /^hostname\s*=\s*\S/.test(l)).length !== 1) throw new Error('Unexpected hostname declaration')
  let rewritten = 0
  const out = rules.map(line => {
    if (!line.trim() || /^[;#]/.test(line.trimStart()) || !/\surl\s+script-/i.test(line)) return line
    const suffix = ' url script-response-body ' + entry
    if (!line.endsWith(suffix)) throw new Error('Unexpected upstream script action or URL; review required')
    rewritten++
    return line.slice(0, -entry.length) + base + 'Adblock4limbo.js'
  })
  if (!rewritten) throw new Error('No loader references found')
  const quietConf = once(out.join('\n'), rules.find(l => l.startsWith('#!name=')) ?? '#!name=', '#!name=Adblock4limbo（無提示）')
  loader = loader.replace(/\r\n/g, '\n')
  validateLoaderSources(loader)
  for (const position of ['TITLE', 'BODY']) {
    const marker = 'const ' + position + '_INJECTION_BASE = `\n'
    loader = once(loader, marker, marker + quietStyle + '\n')
  }
  loader = once(
    loader,
    "        if (typeof body !== 'string') {",
    "        if (!body) { $done({}); return; }\n        if (typeof body !== 'string') {"
  )
  loader = once(
    loader,
    'console.log(`[Adblock4limbo] Injecting domain-specific CSS: ${domainCSS_URL}`);',
    '// [quiet] console.log(`[Adblock4limbo] Injecting domain-specific CSS: ${domainCSS_URL}`);'
  )
  loader = once(
    loader,
    'console.log(`[Adblock4limbo] Ignored non-standard hostname or IP: ${hostname}`);',
    '// [quiet] console.log(`[Adblock4limbo] Ignored non-standard hostname or IP: ${hostname}`);'
  )
  if ((loader.match(/\$done\(/g) ?? []).length < 2) throw new Error('QX response handler not found')
  const quietLoader = '// Upstream: limbopro/Adblock4limbo (MIT; see LICENSE). Local change: hide the first-run notice, guard empty body, quiet routine logs.\n' +
    loader.trimEnd() + '\n'
  new Script(quietLoader, { filename: 'Adblock4limbo.js' }) // parse only; never run downloaded code
  return {
    '.gitattributes': '# Preserve whitespace inside upstream JavaScript template literals.\nAdblock4limbo.js whitespace=-blank-at-eol\n',
    'Adblock4limbo.conf': quietConf.trimEnd() + '\n',
    'Adblock4limbo.js': quietLoader,
    LICENSE: license.trimEnd() + '\n',
    'upstream.json': JSON.stringify({ helperSHA256: createHash('sha256').update(helper).digest('hex') }, null, 2) + '\n'
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [source, destination] = process.argv.slice(2)
  if (!source || process.argv.length > 4) throw new Error('Usage: node scripts/sync-adblock4limbo.mjs <upstream checkout> [output directory]')
  const read = file => readFileSync(resolve(source, file), 'utf8')
  const files = render({
    conf: read('QuantumultX/rewrite/Adblock4limbo.conf'),
    loader: read('Adguard/Adblock4limbo.js'),
    helper: read('Adguard/Adblock4limbo.function.js'),
    license: read('LICENSE')
  })
  const dest = destination ? pathToFileURL(resolve(destination) + '/') : root
  mkdirSync(dest, { recursive: true })
  for (const [name, contents] of Object.entries(files)) writeFileSync(new URL(name, dest), contents)
}
