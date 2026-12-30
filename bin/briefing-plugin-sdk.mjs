#!/usr/bin/env node
// npx briefing-plugin-sdk create <folder> [--id com.example.name] [--name "Name"]
// npx briefing-plugin-sdk pack [folder] [--out release] [--tag v1.2.3] [--sourcemap]
//
// `create` makes a new plugin project from the template shipped with this
// package: copies `template/`, gives it its own id and name, and points the
// SDK dependency at this version. `pack` makes the archive of a built plugin
// (pack.mjs).
import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import { packPlugin } from './pack.mjs'

const pkgDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'))
const TEMPLATE_ID = 'com.example.my-plugin'
const TEMPLATE_NAME = 'My plugin'

function usage(code = 1) {
  process.stdout.write(
    `Usage: npx briefing-plugin-sdk create <folder> [--id com.example.name] [--name "Display name"]
       npx briefing-plugin-sdk pack [folder] [--out release] [--tag v1.2.3] [--sourcemap]\n`,
  )
  process.exit(code)
}

function option(args, name) {
  const i = args.indexOf(name)
  if (i < 0) return undefined
  const value = args[i + 1]
  args.splice(i, 2)
  return value
}

function pack(args) {
  const sourcemap = args.includes('--sourcemap')
  if (sourcemap) args.splice(args.indexOf('--sourcemap'), 1)
  for (const name of ['--out', '--tag']) {
    // An empty tag would skip the check it is there for
    if (args.includes(name) && !args[args.indexOf(name) + 1]) usage()
  }
  const out = option(args, '--out')
  const tag = option(args, '--tag')
  if (args.length > 1 || args[0]?.startsWith('-')) usage()
  try {
    const { file, sha256, size, skipped } = packPlugin({ folder: args[0], out, tag, sourcemap })
    process.stdout.write(`${file} (${Math.ceil(size / 1024)} kB)\nsha256 ${sha256}\n`)
    if (skipped.length) process.stdout.write(`${skipped.length} source map(s) left out, --sourcemap includes them\n`)
  } catch (err) {
    console.error(err instanceof Error ? err.message : err)
    process.exit(1)
  }
  process.exit(0)
}

const args = process.argv.slice(2)
if (args[0] === '--help' || args[0] === '-h') usage(0)
if (args[0] === 'pack') pack(args.slice(1))
if (args[0] !== 'create') usage()
args.shift()
const id = option(args, '--id')
const name = option(args, '--name')
const folder = args[0]
if (!folder) usage()

const target = resolve(folder)
const slug =
  basename(target)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'plugin'
const pluginId = id ?? `com.example.${slug}`
if (!/^[a-z0-9][\w.-]*$/i.test(pluginId) || !pluginId.includes('.')) {
  console.error(`Not a plugin id: ${pluginId} (reverse domain, like com.example.${slug})`)
  process.exit(1)
}
const displayName =
  name ??
  slug
    .split('-')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
if (existsSync(target) && readdirSync(target).length) {
  console.error(`${target} exists and is not empty`)
  process.exit(1)
}

const template = join(pkgDir, 'template')
cpSync(template, target, {
  recursive: true,
  filter: src => !/[/\\](?:node_modules|dist|release|\.eslintcache)(?:[/\\]|$)/.test(src.slice(template.length)),
})

// Id and name everywhere the template has them
const TEXT = /\.(?:json|ts|vue|md|html|css)$/
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      walk(path)
    } else if (TEXT.test(entry.name)) {
      const text = readFileSync(path, 'utf8')
      const next = text.replaceAll(TEMPLATE_ID, pluginId).replaceAll(TEMPLATE_NAME, displayName)
      if (next !== text) writeFileSync(path, next)
    }
  }
}
walk(target)

const projectPkgFile = join(target, 'package.json')
const projectPkg = JSON.parse(readFileSync(projectPkgFile, 'utf8'))
projectPkg.name = slug
projectPkg.devDependencies['briefing-plugin-sdk'] = `^${pkg.version}`
delete projectPkg.scripts['test:unit'] // only for our own CI, not for plugin authors
writeFileSync(projectPkgFile, `${JSON.stringify(projectPkg, null, 2)}\n`)

// npm leaves dot files out of published packages
writeFileSync(join(target, '.gitignore'), 'node_modules/\ndist/\nrelease/\n')
const agents = join(pkgDir, 'AGENTS.md')
if (existsSync(agents) && !existsSync(join(target, 'AGENTS.md'))) cpSync(agents, join(target, 'AGENTS.md'))
if (!existsSync(join(target, 'CLAUDE.md')))
  writeFileSync(join(target, 'CLAUDE.md'), 'Read and follow [AGENTS.md](AGENTS.md).\n')

process.stdout.write(`
Created ${displayName} (${pluginId}) in ${target}

  cd ${folder}
  npm install
  npm run dev

npm run dev builds the plugin on every change and opens the developer page
of beta.brie.fi, which loads it into your browser (BRIEFING_URL=... for
another instance).

With a coding agent (Claude Code, Codex, Cursor, ...): open the folder in it
and describe the plugin you want. AGENTS.md tells it the rules, what it can
use and how to check its work (npm run check).
`)
