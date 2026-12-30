// npx briefing-plugin-sdk pack [folder] [--out release] [--tag v1.2.3] [--sourcemap]
//
// Packs a built plugin (`dist/`) into the archive an operator installs:
// `<id>-<version>.zip` with one folder `<id>/`, to be unpacked in
// `data/plugins/`, plus its SHA-256 as `<id>-<version>.zip.sha256`.
import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { createZip } from './zip.mjs'

const MANIFEST = 'plugin-manifest.json'
const RX_ID = /^[a-z0-9][\w.-]*$/i
const RX_VERSION = /^\d+\.\d+\.\d+(?:-[0-9a-z.-]+)?(?:\+[0-9a-z.-]+)?$/i

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch (err) {
    throw new Error(`${file} is not valid JSON: ${err instanceof Error ? err.message : err}`)
  }
}

/** Files below `dir` as `/`-separated relative paths, without dot files */
function listFiles(dir, prefix = '') {
  return readdirSync(join(dir, prefix), { withFileTypes: true }).flatMap(entry => {
    if (entry.name.startsWith('.')) return []
    const path = `${prefix}${entry.name}`
    if (entry.isDirectory()) return listFiles(dir, `${path}/`)
    if (!entry.isFile()) throw new Error(`${join(dir, path)} is not a regular file`)
    return [path]
  })
}

/**
 * @param {{ folder?: string, out?: string, tag?: string, sourcemap?: boolean }} opt
 * @returns {{ file: string, sha256: string, size: number, id: string, version: string, skipped: string[] }}
 *   the written archive; `skipped` lists the source maps left out
 */
export function packPlugin({ folder = 'dist', out = 'release', tag, sourcemap = false } = {}) {
  const dir = resolve(folder)
  if (!existsSync(join(dir, MANIFEST)) || !existsSync(join(dir, 'plugin.js')))
    throw new Error(`no built plugin in ${dir} (plugin.js and ${MANIFEST}): run "npm run build" first`)

  const manifest = readJson(join(dir, MANIFEST))
  const { id, version, build } = manifest
  // `build` is set by briefingPlugin(), which also validated the manifest
  if (!build)
    throw new Error(`${join(dir, MANIFEST)} was not written by the build: use briefingPlugin() in vite.config`)
  if (typeof id !== 'string' || !RX_ID.test(id)) throw new Error(`not a plugin id: ${JSON.stringify(id)}`)
  if (typeof version !== 'string' || !RX_VERSION.test(version))
    throw new Error(`"version" in ${MANIFEST} must look like 1.2.3, not ${JSON.stringify(version)}`)

  // A version raised after the last build would otherwise ship under the old one
  const source = resolve(dir, '..', MANIFEST)
  if (existsSync(source)) {
    const current = readJson(source)
    const changed = Object.keys(current).filter(key => JSON.stringify(current[key]) !== JSON.stringify(manifest[key]))
    if (changed.length)
      throw new Error(`${MANIFEST} changed since the last build (${changed.join(', ')}): run "npm run build" first`)
  }
  if (tag !== undefined && tag.replace(/^v/, '') !== version)
    throw new Error(`tag ${tag} does not match "version" ${version} in ${MANIFEST}`)

  const all = listFiles(dir)
  const skipped = sourcemap ? [] : all.filter(name => name.endsWith('.map'))
  const files = all.filter(name => !skipped.includes(name))
  const zip = createZip(files.map(name => ({ name: `${id}/${name}`, data: readFileSync(join(dir, name)) })))
  const sha256 = createHash('sha256').update(zip).digest('hex')

  const outDir = resolve(out)
  const zipName = `${id}-${version}.zip`
  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, zipName), zip)
  // Format of sha256sum, checked with `shasum -a 256 -c`
  writeFileSync(join(outDir, `${zipName}.sha256`), Buffer.from(`${sha256}  ${zipName}\n`))
  return { file: join(outDir, zipName), sha256, size: zip.length, id, version, skipped }
}
