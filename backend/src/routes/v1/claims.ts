/**
 * @module routes/v1/claims
 * @description Ownership claim route handlers.
 * Endpoints: submit a claim, get user's claims, get claim by ID, and withdraw a claim.
 */

import { Router } from 'express'
import { authMiddleware } from '../../middleware/auth.js'
import { validateRequest } from '../../middleware/validation.js'
import { submitClaimSchema } from '../../schemas/index.js'
import { ClaimModel, AuditLogModel } from '../../models/index.js'
import type { AuthRequest } from '../../middleware/auth.js'
import { createApiError } from '../../middleware/errorHandler.js'
import { Types } from 'mongoose'
import { generateHandoverLetter } from '../../services/letterService.js'

export const claimsRouter = Router()

// Submit a claim for an item
claimsRouter.post('/', authMiddleware, validateRequest(submitClaimSchema), async (req: AuthRequest, res, next) => {
  try {
    const claim = new ClaimModel({
      itemId: new Types.ObjectId(req.body.itemId),
      claimantId: new Types.ObjectId(req.user?.userId),
      ownershipProofs: req.body.ownershipProofs,
      proofScore: 0, // Will be calculated by AI
      status: 'pending',
      confidenceTier: 'low',
      submittedAt: new Date(),
    })

    await claim.save()

    // Log the action
    await AuditLogModel.create({
      actorId: new Types.ObjectId(req.user?.userId),
      action: 'claim_submitted',
      targetEntity: 'claims',
      targetId: claim._id,
      metadata: { itemId: req.body.itemId },
      timestamp: new Date(),
    })

    res.status(201).json(claim)
  } catch (error) {
    next(error instanceof Error ? createApiError(400, error.message) : error)
  }
})

// Get user's claims - MUST be before /:id route
claimsRouter.get('/user/my-claims', authMiddleware, async (req: AuthRequest, res, next) => {
  try {
    const claims = await ClaimModel.find({
      claimantId: new Types.ObjectId(req.user?.userId),
    })
      .populate('itemId')
      .sort({ submittedAt: -1 })

    res.json(claims)
  } catch (error) {
    next(error)
  }
})

// Get claim by ID
claimsRouter.get('/:id', async (req, res, next) => {
  try {
    const claim = await ClaimModel.findById(req.params.id)
      .populate('itemId', 'trackingId submissionType')
      .populate('claimantId', 'profile.fullName profile.email')

    if (!claim) {
      throw createApiError(404, 'Claim not found')
    }

    res.json(claim)
  } catch (error) {
    next(error)
  }
})

// Download official FindHub Handover PDF Certificate (authenticated)
claimsRouter.get('/:id/handover-pdf', authMiddleware, async (req: AuthRequest, res, next) => {
  try {
    const claim = await ClaimModel.findById(req.params.id)
      .populate({
        path: 'itemId',
        populate: { path: 'location.zoneId', select: 'zoneName' },
      })
      .populate('claimantId', 'profile.fullName profile.email profile.phone')

    if (!claim) {
      throw createApiError(404, 'Claim not found')
    }

    interface PopulatedItem {
      trackingId?: string
      itemAttributes?: { description?: string; category?: string }
      location?: { zoneId?: { zoneName?: string } }
    }
    interface PopulatedClaimant {
      _id?: Types.ObjectId
      profile?: { fullName?: string; email?: string; phone?: string }
    }

    const claimantObj = claim.claimantId as unknown as PopulatedClaimant | Types.ObjectId
    const claimantIdStr =
      typeof claimantObj === 'object' && claimantObj !== null && '_id' in claimantObj && claimantObj._id
        ? claimantObj._id.toString()
        : claim.claimantId?.toString()
    const isAdmin = req.user?.role === 'admin' || req.user?.role === 'delegated_admin'
    if (claimantIdStr !== req.user?.userId && !isAdmin) {
      throw createApiError(403, 'Unauthorized to access this handover certificate')
    }

    const item = claim.itemId as unknown as PopulatedItem
    const claimant = claim.claimantId as unknown as PopulatedClaimant
    const { buffer, filename } = await generateHandoverLetter({
      itemTrackingId: item?.trackingId || 'FH-ITEM',
      itemDescription: item?.itemAttributes?.description || 'Campus item',
      itemCategory: item?.itemAttributes?.category || 'General',
      claimantName: claimant?.profile?.fullName || 'Verified Claimant',
      claimantEmail: claimant?.profile?.email || 'student@findhub.edu',
      claimantPhone: claimant?.profile?.phone,
      handoverDate: claim.resolvedAt || new Date(),
      adminName: 'FindHub RecoveryAgent AI',
      campusZone: item?.location?.zoneId?.zoneName || 'Central Campus Desk',
      notes: claim.adminNotes || `AI Verification Score: ${claim.proofScore}%`,
    })

    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
    res.send(buffer)
  } catch (error) {
    next(error)
  }
})

// Withdraw a claim
claimsRouter.post('/:id/withdraw', authMiddleware, async (req: AuthRequest, res, next) => {
  try {
    const claim = await ClaimModel.findById(req.params.id)

    if (!claim) {
      throw createApiError(404, 'Claim not found')
    }

    if (claim.claimantId.toString() !== req.user?.userId) {
      throw createApiError(403, 'Unauthorized')
    }

    claim.status = 'withdrawn'
    claim.resolvedAt = new Date()
    await claim.save()

    // Log the action
    await AuditLogModel.create({
      actorId: new Types.ObjectId(req.user?.userId),
      action: 'claim_withdrawn',
      targetEntity: 'claims',
      targetId: claim._id,
      timestamp: new Date(),
    })

    res.json(claim)
  } catch (error) {
    next(error)
  }
})

// Download official FindHub Handover PDF Certificate (authenticated)
claimsRouter.get('/:id/handover-pdf', authMiddleware, async (req: AuthRequest, res, next) => {
  try {
    const claim = await ClaimModel.findById(req.params.id)
      .populate({
        path: 'itemId',
        populate: { path: 'location.zoneId', select: 'zoneName' },
      })
      .populate('claimantId', 'profile.fullName profile.email profile.phone')

    if (!claim) {
      throw createApiError(404, 'Claim not found')
    }

    interface PopulatedItem {
      trackingId?: string
      itemAttributes?: { description?: string; category?: string }
      location?: { zoneId?: { zoneName?: string } }
    }
    interface PopulatedClaimant {
      _id?: Types.ObjectId
      profile?: { fullName?: string; email?: string; phone?: string }
    }

    const claimantObj = claim.claimantId as unknown as PopulatedClaimant | Types.ObjectId
    const claimantIdStr =
      typeof claimantObj === 'object' && claimantObj !== null && '_id' in claimantObj && claimantObj._id
        ? claimantObj._id.toString()
        : claim.claimantId?.toString()
    const isAdmin = req.user?.role === 'admin' || req.user?.role === 'delegated_admin'
    if (claimantIdStr !== req.user?.userId && !isAdmin) {
      throw createApiError(403, 'Unauthorized to access this handover certificate')
    }

    const item = claim.itemId as unknown as PopulatedItem
    const claimant = claim.claimantId as unknown as PopulatedClaimant
    const { buffer, filename } = await generateHandoverLetter({
      itemTrackingId: item?.trackingId || 'FH-ITEM',
      itemDescription: item?.itemAttributes?.description || 'Campus item',
      itemCategory: item?.itemAttributes?.category || 'General',
      claimantName: claimant?.profile?.fullName || 'Verified Claimant',
      claimantEmail: claimant?.profile?.email || 'student@findhub.edu',
      claimantPhone: claimant?.profile?.phone,
      handoverDate: claim.resolvedAt || new Date(),
      adminName: 'FindHub RecoveryAgent AI',
      campusZone: item?.location?.zoneId?.zoneName || 'Central Campus Desk',
      notes: claim.adminNotes || `AI Verification Score: ${claim.proofScore}%`,
    })

    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
    res.send(buffer)
  } catch (error) {
    next(error)
  }
})
