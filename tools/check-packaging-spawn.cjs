const assert = require('node:assert/strict')
const { mkdtemp, rm, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { delimiter, join } = require('node:path')
const { createRequire } = require('node:module')
const { test } = require('node:test')

const builderRequire = createRequire(require.resolve('electron-builder'))
const appBuilderRequire = createRequire(builderRequire.resolve('app-builder-lib'))
const universalRequire = createRequire(appBuilderRequire.resolve('@electron/universal'))
const builder = builderRequire('builder-util')
const promise = universalRequire('@malept/cross-spawn-promise')

for (const [name, consumer] of [['builder-util', builder], ['cross-spawn-promise', promise]]) {
  test(name + ' preserves spaced arguments and reports missing executables', async () => {
    await consumer.spawn(process.execPath, [
      '-e', 'process.exit(process.argv[1] === "build output" ? 0 : 1)', 'build output',
    ])
    await assert.rejects(consumer.spawn('fake-agent-wall-missing-tool', []), error =>
      (error.originalError ?? error).code === 'ENOENT')
  })
}

test('Windows finds resources next to a batch launcher on PATH', {
  skip: process.platform !== 'win32',
}, async t => {
  const bin = await mkdtemp(join(tmpdir(), 'wall packager '))
  t.after(() => rm(bin, { recursive: true, force: true }))
  await writeFile(join(bin, 'wall-launcher.cmd'), '@type "%~dp0asset.txt"\r\n')
  await writeFile(join(bin, 'asset.txt'), 'packaged resource')
  const env = { ...process.env }
  const pathKey = Object.keys(env).find(key => key.toLowerCase() === 'path')
  env[pathKey] = bin + delimiter + env[pathKey]
  assert.equal(await promise.spawn('wall-launcher', [], { env }), 'packaged resource')
})
