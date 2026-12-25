// Serves the partner pages. Each has a port and so an origin of its own, as separate departments
// would. Two apps on one origin would be the same site to the browser.
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { join } from 'node:path'

const types = { html: 'text/html', css: 'text/css', js: 'text/javascript' }
const folder = join(import.meta.dirname, '../partners')

export function servePartners() {
  for (const [port, name] of [[4811, 'research'], [4812, 'risk'], [4813, 'chat'], [4814, 'calendar']]) {
    const files = {
      '/': join(name, 'index.html'), '/page.css': join(name, 'page.css'), '/page.js': join(name, 'page.js'),
      '/partner.css': 'partner.css', '/partner.js': 'partner.js',
    }
    createServer(async (request, response) => {
      const file = files[new URL(request.url, 'http://localhost').pathname]
      if (!file) return response.writeHead(404).end()
      response.setHeader('content-type', `${types[file.split('.').at(-1)]}; charset=utf-8`)
      response.end(await readFile(join(folder, file)))
    }).listen(port, 'localhost', () => console.log(`${name}: http://localhost:${port}`))
  }
}

if (process.argv[1] === import.meta.filename) servePartners()
