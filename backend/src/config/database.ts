/**
 * @module config/database
 * @description MongoDB connection manager using Mongoose.
 * Establishes connection to MongoDB Atlas and sets up connection event listeners.
 */

import mongoose from 'mongoose'
import { env } from './env.js'

let memoryServerInstance: { stop: () => Promise<boolean> } | null = null

/**
 * Connects to MongoDB using `MONGODB_URI`, or automatically falls back to
 * an in-memory MongoDB instance (`mongodb-memory-server`) for zero-config
 * local execution.
 */
export async function connectToDatabase(): Promise<void> {
  mongoose.connection.on('connected', () => {
    console.info('✅ MongoDB connected')
  })
  mongoose.connection.on('error', (error) => {
    console.error('MongoDB connection error:', error)
  })

  if (env.mongoUri && process.env.USE_MEMORY_DB !== 'true') {
    try {
      await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 2500 })
      return
    } catch (error) {
      console.warn('⚠️ External MongoDB unreachable, falling back to in-memory MongoDB...')
    }
  }

  if (process.env.VERCEL === '1' && !env.mongoUri) {
    throw new Error('MONGODB_URI environment variable is required on Vercel')
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server')
  const mongod = await MongoMemoryServer.create()
  memoryServerInstance = mongod
  const uri = mongod.getUri()
  await mongoose.connect(uri)
  console.info(`🧠 FindHub Zero-Config Database ready (${uri})`)
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect()
  if (memoryServerInstance) {
    await memoryServerInstance.stop()
    memoryServerInstance = null
  }
}
