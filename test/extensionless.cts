// extensionless files, loaded with require(), import, and as the entry
// point, through the synchronous registerHooks() load hook
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import t from 'tap'

const importScript = String(
  pathToFileURL(resolve(__dirname, '../dist/esm/import.mjs')),
)

const dir = t.testdir({
  'req.js': `console.log('lib', require('./bin/lib'))`,
  bin: {
    lib: `module.exports = 'extensionless'`,
    main: `console.log('main')`,
  },
  esm: {
    'package.json': JSON.stringify({ type: 'module' }),
    'run.js': `import './bin/emain'`,
    bin: { emain: `console.log('esm main', import.meta.url.length > 0)` },
  },
})

const run = (file: string, cwd = dir) =>
  spawnSync(process.execPath, ['--import', importScript, file], {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      COLOR: '0',
      FORCE_COLOR: '0',
      NO_COLOR: '1',
    },
  })

// only the synchronous hooks intercept require(), and they are only used
// on newer node versions (see src/import.mts). Older ones also may not
// support --import at all.
const [major = 0, minor = 0] = process.versions.node.split('.').map(Number)
const skip =
  !(
    major > 25 ||
    (major === 25 && minor >= 1) ||
    (major === 24 && minor >= 13)
  ) && 'the synchronous hooks are not used on this node'

t.test('require() of an extensionless file', { skip }, async (t) => {
  const r = run('req.js')
  t.equal(r.status, 0, r.stderr)
  t.match(r.stdout, 'lib extensionless')
})

t.test('extensionless entry point', { skip }, async (t) => {
  const r = run('bin/main')
  t.equal(r.status, 0, r.stderr)
  t.match(r.stdout, 'main')
})

t.test('extensionless esm, in a type: module package', { skip }, async (t) => {
  for (const file of ['bin/emain', 'run.js']) {
    const r = run(file, resolve(dir, 'esm'))
    t.equal(r.status, 0, r.stderr)
    t.match(r.stdout, 'esm main true')
  }
})
