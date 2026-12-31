import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== 'sw.js')
  .map((f) => f.parentPath.replaceAll('\\', '/').slice(4) + '/' + f.name)
  .sort()
const version = createHash('sha256')
for (const file of files) version.update(file).update(readFileSync('dist' + file))
const code = readFileSync('scripts/worker.js', 'utf8')
const name = 'duo-found-' + version.update(code).digest('hex').slice(0, 14)
writeFileSync(
  'dist/sw.js',
  'const cacheName=' + JSON.stringify(name) + ', files=' + JSON.stringify(files) + ';\n' + code,
)
console.log('Precache', name, files.length, 'assets')
