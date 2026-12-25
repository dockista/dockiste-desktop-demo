// Packs dockista desktop from a checkout into ./vendor. Only needed until it is on npm: then replace
// the "file:" entry in package.json with a version and delete ./vendor and this script.
//
//   node scripts/update-dockista.mjs [path to dockista-desktop]
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = join(import.meta.dirname, '..')
const cwd = join(resolve(process.argv[2] ?? join(root, '../../dockista-desktop')), 'packages/desktop')
if (!existsSync(join(cwd, 'dist'))) {
  console.error(`Not built: ${cwd}`)
  process.exit(1)
}
const vendor = join(root, 'vendor')
for (const file of readdirSync(vendor)) if (file.endsWith('.tgz')) rmSync(join(vendor, file))
// The package is built already, so its prepack script is not needed.
execFileSync('pnpm', ['pack', '--config.ignore-scripts=true', '--pack-destination', `"${vendor}"`], { cwd, stdio: ['ignore', 'ignore', 'inherit'], shell: true })
console.log(readdirSync(vendor).join('\n'))
