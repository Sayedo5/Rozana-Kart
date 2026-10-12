import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'

const forbidden = value => /(^|\/)(?:\.app-data|\.browser-evidence|\.git)(\/|$)/i.test(value.replaceAll('\\','/'))
  || /(^|\/)\.env(?:\.[^/]*)?$/i.test(value.replaceAll('\\','/'))
  || /(?:\.sqlite(?:-wal|-shm)?|local-owner\.json)$/i.test(value)
async function walk(directory) {
  let entries
  try { entries = await readdir(directory,{withFileTypes:true}) } catch (e) { if(e.code === 'ENOENT') return []; throw e }
  const files = []
  for (const entry of entries) {
    const full = path.join(directory,entry.name)
    if(entry.isDirectory()) files.push(...await walk(full))
    else if(entry.isFile()) files.push(full)
  }
  return files
}
async function main() {
  const root = path.join(process.cwd(),'.next','server')
  await stat(root)
  const traces = (await walk(root)).filter(file => file.endsWith('.nft.json'))
  if(!traces.length) throw new Error('No completed server trace files found; run the production build first')
  let references = 0
  for(const file of traces) {
    const data = JSON.parse(await readFile(file,'utf8'))
    for(const reference of data.files ?? []) {
      references++
      const resolved = path.resolve(path.dirname(file),reference)
      if(forbidden(reference) || forbidden(resolved)) throw new Error('Sensitive local state found in a server trace; do not distribute the build')
    }
  }
  const standalone = await walk(path.join(process.cwd(),'.next','standalone'))
  if(standalone.some(forbidden)) throw new Error('Sensitive local state found in standalone output; do not distribute the build')
  console.log(`PASS: ${traces.length} server traces (${references} references) and standalone filenames contain no runtime database, environment or owner credential files.`)
}
main().catch(error => { console.error(error.message); process.exitCode = 1 })
