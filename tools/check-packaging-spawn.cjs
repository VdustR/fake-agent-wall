const assert = require('node:assert/strict')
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
