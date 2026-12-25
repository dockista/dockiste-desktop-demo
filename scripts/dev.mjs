// What `pnpm start` needs besides Tauri: the page of the app and the partner pages.
import { join } from 'node:path'
import { createServer } from 'vite'
import { servePartners } from './partners.mjs'

servePartners()
await (await createServer({ root: join(import.meta.dirname, '..') })).listen()
