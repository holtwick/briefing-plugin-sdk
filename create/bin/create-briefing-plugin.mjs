#!/usr/bin/env node
// npm create briefing-plugin [folder] [-- --id com.example.name --name "Name"]
//
// The short form of `npx briefing-plugin-sdk create <folder>`: finds the SDK
// installed with this package and hands over to its `create` command, which
// owns the template. Without a folder the project goes into `my-plugin`.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import process from 'node:process'

const SDK = 'briefing-plugin-sdk'

function usage(code) {
  process.stdout.write(`Usage: npm create briefing-plugin [folder] [-- --id com.example.name --name "Display name"]\n`)
  process.exit(code)
}

/** The SDK's command line script, from the SDK next to this package */
function sdkBin() {
  const require = createRequire(import.meta.url)
  for (const dir of require.resolve.paths(SDK) ?? []) {
    const pkgFile = join(dir, SDK, 'package.json')
    if (!existsSync(pkgFile)) continue
    const { bin } = JSON.parse(readFileSync(pkgFile, 'utf8'))
    const file = typeof bin === 'string' ? bin : bin?.[SDK]
    if (file) return resolve(dirname(pkgFile), file)
  }
}

const args = process.argv.slice(2)
if (args[0] === '--help' || args[0] === '-h') usage(0)
if (!args.length || args[0].startsWith('-')) args.unshift('my-plugin')

const bin = sdkBin()
if (!bin) {
  console.error(`${SDK} not found, try: npx ${SDK} create ${args.join(' ')}`)
  process.exit(1)
}
const { status } = spawnSync(process.execPath, [bin, 'create', ...args], { stdio: 'inherit' })
process.exit(status ?? 1)
