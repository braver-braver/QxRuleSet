import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { quietStyle, render, validateLoaderSources } from '../../scripts/sync-adblock4limbo.mjs'

const entry = 'https://limbopro.com/Adguard/Adblock4limbo.js'
const fixture = {
  conf: `#!name=Original
hostname = example.test
^https://example.test/ad url reject
^https://example.test/ url script-response-body ${entry}
`,
  loader: [
    'const JS_URL = "https://limbopro.com/Adguard/Adblock4limbo.user.js";',
    'const fc_JS_URL = "https://limbopro.com/Adguard/Adblock4limbo.function.js";',
    'const TITLE_INJECTION_BASE = `\n<head></head>`;',
    'const BODY_INJECTION_BASE = `\n<body></body>`;',
    '(() => {',
    "        if (typeof body !== 'string') {",
    '            console.log(`[Adblock4limbo] Injecting domain-specific CSS: ${domainCSS_URL}`);',
    '            console.log(`[Adblock4limbo] Ignored non-standard hostname or IP: ${hostname}`);',
    '        }',
    'if (true) $done({}); else $done({});',
    '})();\n'
  ].join('\n'),
  helper: "notice.id = 'limbo-ad-notice'; toast.id = 'limbo-ad-notice-toast'; pointer.className = 'limbo-dh-pointer-box';",
  license: 'MIT License\n\nCopyright (c) 2022 Example\n'
}

test('only redirect loader references and add scoped CSS to both injection paths', () => {
  const files = render(fixture)
  const conf = files['Adblock4limbo.conf']
  assert.match(conf, /^hostname = example\.test$/m)
  assert.match(conf, /^\^https:\/\/example\.test\/ad url reject$/m)
  assert.match(conf, /script-response-body https:\/\/raw\.githubusercontent\.com\/braver-braver\/QxRuleSet\//)
  const js = files['Adblock4limbo.js']
  assert.equal(js.split(quietStyle).length - 1, 2)
  assert.match(js, /if \(!body\) \{ \$done\(\{\}\); return; \}/)
  assert.match(js, /\/\/ \[quiet\] console\.log\(`\[Adblock4limbo\] Injecting domain-specific CSS:/)
  assert.match(js, /\/\/ \[quiet\] console\.log\(`\[Adblock4limbo\] Ignored non-standard hostname or IP:/)
  assert.equal(
    js.split('\n').slice(1).join('\n')
      .replaceAll(quietStyle + '\n', '')
      .replace('        if (!body) { $done({}); return; }\n', '')
      .replaceAll('// [quiet] ', ''),
    fixture.loader
  )
})

test('stop synchronization on ambiguous injection, changed notice, or new script action', () => {
  assert.throws(() => render({ ...fixture, loader: fixture.loader.replace('TITLE_INJECTION_BASE', 'NEW') }), /marker/)
  assert.throws(() => render({ ...fixture, helper: '' }), /notice changed/)
  assert.throws(() => render({ ...fixture, conf: fixture.conf.replace(entry, 'https://example.test/new.js') }), /script action/)
  assert.throws(() => render({ ...fixture, license: 'license changed' }), /license/)
  assert.throws(
    () => render({
      ...fixture,
      loader: fixture.loader.replace(
        'https://limbopro.com/Adguard/Adblock4limbo.function.js',
        'https://example.test/Adblock4limbo.function.js'
      )
    }),
    /loader resource URL/
  )
  assert.throws(
    () => render({
      ...fixture,
      loader: fixture.loader + '\nconst extra = `<script src="//example.test/evil.js"></script>`;\n'
    }),
    /Protocol-relative/
  )
  assert.throws(
    () => render({
      ...fixture,
      loader: fixture.loader + '\nconst x = s.replace(/"img":\\s*"[^"]*"/g, ""); const rogue = "https://example.test/after-regex.js";\n'
    }),
    /loader resource URL/
  )
  assert.throws(
    () => render({
      ...fixture,
      loader: fixture.loader + '\neval("1+1");\n'
    }),
    /dynamic execution/
  )
})

test('combined artifacts ship scoped notice CSS without replacing the navigation or privacy controls', () => {
  const read = file => readFileSync(new URL('../rewrites/vendor/adblock4limbo/' + file, import.meta.url), 'utf8')
  const js = read('Adblock4limbo.js')
  assert.doesNotThrow(() => validateLoaderSources(js))
  assert.equal(js.split(quietStyle).length - 1, 2)
  assert.match(js, /if \(!body\) \{ \$done\(\{\}\); return; \}/)
  assert.doesNotMatch(js, /^\s*console\.log\(`\[Adblock4limbo\] Injecting domain-specific CSS:/m)
  assert.match(js, /Adblock4limbo\.function\.js/)
  assert.match(js, /privacy-gate/)
  assert.doesNotMatch(quietStyle, /#dh_button|privacy-gate/)
  const scripts = read('Adblock4limbo.conf').split('\n').filter(line => /^\s*[^#;\s].*\surl\s+script-/.test(line))
  assert.ok(scripts.length > 0)
  assert.ok(scripts.every(line => line.endsWith('/rewrites/vendor/adblock4limbo/Adblock4limbo.js')))
})
