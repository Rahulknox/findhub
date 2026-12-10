import type { IncomingMessage, ServerResponse } from 'node:http'
import { createApp } from '../backend/src/app.js'
import { connectToDatabase } from '../backend/src/config/database.js'
import { runAutoSeed } from '../backend/src/scripts/autoSeed.js'

const app = createApp()
let initPromise: Promise<void> | null = null

async function ensureReady() {
  if (!initPromise) {
    initPromise = (async () => {
      await connectToDatabase()
      await runAutoSeed()
    })().catch((err) => {
      initPromise = null
      throw err
    })
  }
  await initPromise
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await ensureReady()
  return app(req as any, res as any)
}
