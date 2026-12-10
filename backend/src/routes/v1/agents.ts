/**
 * @module routes/v1/agents
 * @description FindHub Multi-Agent Collaboration API endpoints.
 */

import { Router } from 'express'
import type { Response } from 'express'
import multer from 'multer'
import { authMiddleware } from '../../middleware/auth.js'
import type { AuthRequest } from '../../middleware/auth.js'
import { createApiError } from '../../middleware/errorHandler.js'
import { analyzeImageSignature } from '../../services/visionService.js'
import {
  confirmItemRecovery,
  generateVerificationQuestions,
  getCachedVisualSignature,
  getHandoverPass,
  getRecentAgentRuns,
  runItemMatchingPipeline,
  verifyAndProcessClaim,
} from '../../services/agentOrchestrator.js'
import { AiMatchModel } from '../../models/index.js'

export const agentsRouter = Router()
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } })

/**
 * POST /api/v1/agents/analyze-image
 * Run VisionAgent on an image URL or uploaded file
 */
agentsRouter.post('/analyze-image', authMiddleware, upload.single('image'), async (req: AuthRequest, res: Response, next) => {
  try {
    let source = req.body?.imageUrl as string | undefined
    if (req.file) {
      const b64 = req.file.buffer.toString('base64')
      source = `data:${req.file.mimetype};base64,${b64}`
    }
    if (!source) {
      throw createApiError(400, 'Provide imageUrl or an image file')
    }

    const t0 = Date.now()
    const signature = await analyzeImageSignature(source)
    res.json({
      agent: 'VisionAgent',
      latencyMs: Date.now() - t0,
      signature,
    })
  } catch (error) {
    next(error instanceof Error ? createApiError(400, error.message) : error)
  }
})

/**
 * POST /api/v1/agents/match/:itemId
 * Run full multi-agent matching pipeline for an item
 */
agentsRouter.post('/match/:itemId', authMiddleware, async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await runItemMatchingPipeline(req.params.itemId as string, 'manual_match')
    res.json(result)
  } catch (error) {
    next(error instanceof Error ? createApiError(400, error.message) : error)
  }
})

/**
 * GET /api/v1/agents/item-insights/:itemId
 * Get cached VisionAgent signature and persisted MatcherAgent matches for an item
 */
agentsRouter.get('/item-insights/:itemId', async (req, res, next) => {
  try {
    const itemId = req.params.itemId
    const visualSignature = getCachedVisualSignature(itemId)
    const matches = await AiMatchModel.find({
      $or: [{ lostItemId: itemId }, { foundItemId: itemId }],
    })
      .populate('lostItemId')
      .populate('foundItemId')
      .sort({ similarityScore: -1 })
      .limit(5)

    res.json({
      itemId,
      visualSignature,
      matches,
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/v1/agents/verification-questions/:itemId
 * VerifierAgent generates ownership challenge questions for an item
 */
agentsRouter.get('/verification-questions/:itemId', authMiddleware, async (req: AuthRequest, res: Response, next) => {
  try {
    const result = await generateVerificationQuestions(req.params.itemId as string)
    res.json(result)
  } catch (error) {
    next(error instanceof Error ? createApiError(400, error.message) : error)
  }
})

/**
 * POST /api/v1/agents/verify-claim
 * Orchestrate VerifierAgent + FraudGuardAgent + RecoveryAgent on claim submission
 */
agentsRouter.post('/verify-claim', authMiddleware, async (req: AuthRequest, res: Response, next) => {
  try {
    const { itemId, answers = [], ownershipProofs = [] } = req.body
    if (!itemId) {
      throw createApiError(400, 'itemId is required')
    }

    const result = await verifyAndProcessClaim({
      itemId,
      claimantId: req.user!.userId,
      answers,
      ownershipProofs,
    })

    res.status(201).json(result)
  } catch (error) {
    next(error instanceof Error ? createApiError(400, error.message) : error)
  }
})

/**
 * GET /api/v1/agents/handover/:claimId
 * Retrieve active Handover Pass for a verified claim
 */
agentsRouter.get('/handover/:claimId', authMiddleware, (req: AuthRequest, res: Response) => {
  const pass = getHandoverPass(req.params.claimId as string)
  if (!pass) {
    res.status(404).json({ message: 'No handover pass issued for this claim yet' })
    return
  }
  res.json(pass)
})

/**
 * POST /api/v1/agents/recover/:claimId/confirm
 * Confirm physical handover using the 6-character FindHub pass code
 */
agentsRouter.post('/recover/:claimId/confirm', authMiddleware, async (req: AuthRequest, res: Response, next) => {
  try {
    const { code } = req.body
    if (!code) {
      throw createApiError(400, 'Handover code is required')
    }
    const result = await confirmItemRecovery(req.params.claimId as string, code)
    res.json(result)
  } catch (error) {
    next(error instanceof Error ? createApiError(400, error.message) : error)
  }
})

/**
 * GET /api/v1/agents/runs
 * List recent multi-agent collaboration runs for the Agent Mesh dashboard
 */
agentsRouter.get('/runs', (_req, res) => {
  res.json({
    agents: [
      { name: 'VisionAgent', role: 'Pixel Palette, dHash & Structural Forensics', status: 'online' },
      { name: 'MatcherAgent', role: '4-Signal Spatial-Temporal & Visual Matching', status: 'online' },
      { name: 'VerifierAgent', role: 'Dynamic Ownership Challenge & Scoring', status: 'online' },
      { name: 'FraudGuardAgent', role: 'Competing-Claim & Anomaly Detection', status: 'online' },
      { name: 'RecoveryAgent', role: 'Handover Pass, QR & Recovery Notifications', status: 'online' },
    ],
    runs: getRecentAgentRuns(20),
  })
})
