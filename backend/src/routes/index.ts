/**
 * @module routes
 * @description Central API router — mounts all v1 route modules and the health check endpoint.
 * Base path: `/api`
 */

import { Router } from 'express'
import mongoose from 'mongoose'
import { authRouter } from './v1/auth.js'
import { itemsRouter } from './v1/items.js'
import { claimsRouter } from './v1/claims.js'
import { usersRouter } from './v1/users.js'
import { notificationsRouter } from './v1/notifications.js'
import { adminRouter } from './v1/admin.js'
import { zonesRouter } from './v1/zones.js'
import { uploadsRouter } from './v1/uploads.js'
import { dashboardRouter } from './v1/dashboard.js'
import { agentsRouter } from './v1/agents.js'

export const router = Router()

/**
 * Health check endpoint
 * GET /api/health
 */
router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  })
})

// ============================================
// API v1 routes
// ============================================

// Authentication routes
router.use('/v1/auth', authRouter)

// User profile and settings routes
router.use('/v1/users', usersRouter)

// Item management routes (lost/found)
router.use('/v1/items', itemsRouter)

// Claims routes
router.use('/v1/claims', claimsRouter)

// Notifications routes
router.use('/v1/notifications', notificationsRouter)

// Campus zones routes
router.use('/v1/zones', zonesRouter)

// Image upload routes
router.use('/v1/uploads', uploadsRouter)

// Admin routes (protected)
router.use('/v1/admin', adminRouter)

// Dashboard routes
router.use('/v1/dashboard', dashboardRouter)

// FindHub Multi-Agent AI routes
router.use('/v1/agents', agentsRouter)

