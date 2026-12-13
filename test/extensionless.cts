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
  })

t.test('require() of an extensionless file', async t => {
  const r = run('req.js')
  t.equal(r.status, 0, r.stderr)
  t.match(r.stdout, 'lib extensionless')
})

t.test('extensionless entry point', async t => {
  const r = run('bin/main')
  t.equal(r.status, 0, r.stderr)
  t.match(r.stdout, 'main')
})

t.test('extensionless esm, in a type: module package', async t => {
  for (const file of ['bin/emain', 'run.js']) {
    const r = run(file, resolve(dir, 'esm'))
    t.equal(r.status, 0, r.stderr)
    t.match(r.stdout, 'esm main true')
  }
})
