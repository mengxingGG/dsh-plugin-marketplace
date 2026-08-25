import { readFileSync } from 'node:fs'

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const bundle = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')
const expected = `id: ${JSON.stringify(manifest.name)}`

if (!bundle.includes(expected)) {
  throw new Error(`client bundle does not register ${manifest.name} via ModuleLoader.load`)
}

process.stdout.write(`verified client ModuleLoader id: ${manifest.name}\n`)
