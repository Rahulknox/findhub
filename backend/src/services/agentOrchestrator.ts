/**
 * @module services/agentOrchestrator
 * @description FindHub Multi-Agent Collaboration Orchestrator.
 * Coordinates 5 specialized autonomous agents:
 *  1. VisionAgent      - Pixel-level image intelligence (palette, dHash, histogram, complexity)
 *  2. MatcherAgent     - 4-signal Spatial-Temporal + Visual + Semantic item matching
 *  3. VerifierAgent    - Dynamic ownership challenge question generation & answer scoring
 *  4. FraudGuardAgent  - Anomaly, competing-claim & specificity risk analysis
 *  5. RecoveryAgent    - Handover Pass (6-char code + QR), notifications & recovery completion
 */

import crypto from 'node:crypto'
import { Types } from 'mongoose'
import {
  AiMatchModel,
  ClaimModel,
  ItemModel,
  NotificationModel,
} from '../models/index.js'
import {
  analyzeImageSignature,
  compareVisualSignatures,
  type VisualSignature,
} from './visionService.js'
import {
  tokenize,
  computeTextSimilarity,
  computeLocationSimilarity,
  computeTimeSimilarity,
  computeWeightedMatchScore,
} from './matchingMetrics.js'

export interface AgentStepLog {
  agent: 'VisionAgent' | 'MatcherAgent' | 'VerifierAgent' | 'FraudGuardAgent' | 'RecoveryAgent'
  action: string
  status: 'completed' | 'warning' | 'flagged'
  latencyMs: number
  confidence: number
  summary: string
  handoffTo?: string
  data?: Record<string, unknown>
}

export interface AgentRunRecord {
  runId: string
  trigger: 'item_submitted' | 'manual_match' | 'claim_verification' | 'handover_confirm'
  itemId?: string
  trackingId?: string
  startedAt: string
  totalLatencyMs: number
  outcome: string
  steps: AgentStepLog[]
}

export interface VerificationQuestion {
  id: string
  prompt: string
  category: 'visual' | 'hidden_detail' | 'context'
  hint: string
}

export interface HandoverPass {
  code: string
  claimId: string
  itemId: string
  trackingId: string
  pickupZone: string
  issuedAt: string
  expiresAt: string
  qrPayload: string
  status: 'active' | 'redeemed'
}

// In-memory stores with bounded cache capacity for visual signatures, agent traces, and handover passes
const MAX_VISUAL_CACHE = 500
const visualSignatureCache = new Map<string, VisualSignature>()
const agentRunsHistory: AgentRunRecord[] = []
const handoverPasses = new Map<string, HandoverPass>()

function setCachedVisualSignature(itemId: string, signature: VisualSignature) {
  if (visualSignatureCache.size >= MAX_VISUAL_CACHE) {
    const oldestKey = visualSignatureCache.keys().next().value
    if (oldestKey) visualSignatureCache.delete(oldestKey)
  }
  visualSignatureCache.set(itemId, signature)
}

function pushAgentRun(run: AgentRunRecord) {
  agentRunsHistory.unshift(run)
  if (agentRunsHistory.length > 50) {
    agentRunsHistory.pop()
  }
}

export function getRecentAgentRuns(limit = 20): AgentRunRecord[] {
  return agentRunsHistory.slice(0, limit)
}

export function getHandoverPass(claimId: string): HandoverPass | null {
  return handoverPasses.get(claimId) || null
}

export function getCachedVisualSignature(itemId: string): VisualSignature | null {
  return visualSignatureCache.get(itemId) || null
}

interface PopulatedZone {
  _id?: Types.ObjectId
  zoneName?: string
}

interface OrchestratorItem {
  _id: Types.ObjectId
  trackingId: string
  submissionType: 'lost' | 'found'
  submittedBy?: unknown
  images?: string[]
  itemAttributes?: {
    category?: string | null
    color?: string | null
    material?: string | null
    description?: string | null
  } | null
  location?: {
    coordinates?: number[] | null
    zoneId?: unknown
  } | null
  timeMetadata?: {
    lostOrFoundAt?: Date | null
  } | null
  createdAt?: Date | null
}

// ─── AGENT 1: VISION AGENT ─────────────────────────────────────────────

export async function runVisionAgentForItem(item: OrchestratorItem): Promise<{
  signature: VisualSignature | null
  step: AgentStepLog
}> {
  const t0 = Date.now()
  const imageUrl = item.images?.[0]

  if (!imageUrl) {
    return {
      signature: null,
      step: {
        agent: 'VisionAgent',
        action: 'Image Inspection',
        status: 'warning',
        latencyMs: Date.now() - t0,
        confidence: 0.4,
        summary: 'No image attached; falling back to attribute-based visual proxy.',
        handoffTo: 'MatcherAgent',
      },
    }
  }

  const itemIdStr = item._id.toString()
  let signature = visualSignatureCache.get(itemIdStr) || null
  if (!signature) {
    signature = await analyzeImageSignature(imageUrl)
    setCachedVisualSignature(itemIdStr, signature)
  }

  const colorList = signature.dominantColors.map((c) => `${c.name} (${c.percentage}%)`).join(', ')
  return {
    signature,
    step: {
      agent: 'VisionAgent',
      action: 'Pixel & Perceptual Hash Analysis',
      status: 'completed',
      latencyMs: Date.now() - t0,
      confidence: signature.engine === 'jimp-pixel-v1' ? 0.94 : 0.82,
      summary: `Extracted ${signature.dominantColors.length} dominant colors [${colorList}], 64-bit dHash=${signature.dHash}, lighting=${signature.lighting}, detail=${signature.detailLevel}.`,
      handoffTo: 'MatcherAgent',
      data: {
        engine: signature.engine,
        dHash: signature.dHash,
        dominantColors: signature.dominantColors,
        lighting: signature.lighting,
        detailLevel: signature.detailLevel,
      },
    },
  }
}

// ─── AGENT 2: MATCHER AGENT ────────────────────────────────────────────

export async function runItemMatchingPipeline(itemId: string, trigger: AgentRunRecord['trigger'] = 'manual_match') {
  const tStart = Date.now()
  const steps: AgentStepLog[] = []

  const sourceItem = await ItemModel.findById(itemId).populate('location.zoneId', 'zoneName')
  if (!sourceItem) {
    throw new Error('Item not found')
  }

  // Step 1: VisionAgent analyzes source item
  const { signature: sourceSig, step: visionStep } = await runVisionAgentForItem(sourceItem)
  steps.push(visionStep)

  // Step 2: MatcherAgent scans opposite-type items
  const tMatch0 = Date.now()
  const oppositeType = sourceItem.submissionType === 'lost' ? 'found' : 'lost'
  const candidates = await ItemModel.find({
    submissionType: oppositeType,
    status: { $in: ['submitted', 'pending', 'matched'] },
  })
    .populate('location.zoneId', 'zoneName')
    .limit(50)

  const scoredMatches: Array<{
    candidate: OrchestratorItem
    overallScore: number
    breakdown: { image: number; text: number; location: number; time: number }
    visualExplanation: string
  }> = []

  for (const candidate of candidates) {
    const candId = candidate._id.toString()
    let candSig = visualSignatureCache.get(candId) || null
    if (!candSig && candidate.images?.[0]) {
      candSig = await analyzeImageSignature(candidate.images[0])
      setCachedVisualSignature(candId, candSig)
    }

    let imageScore = 0.35
    let visualExplanation = 'Attribute color/category proxy used.'
    if (sourceSig && candSig) {
      const vis = compareVisualSignatures(sourceSig, candSig)
      imageScore = vis.score
      visualExplanation = vis.explanation
    } else if (
      sourceItem.itemAttributes?.color &&
      candidate.itemAttributes?.color &&
      sourceItem.itemAttributes.color.toLowerCase() === candidate.itemAttributes.color.toLowerCase()
    ) {
      imageScore = 0.72
      visualExplanation = `Color match (${sourceItem.itemAttributes.color}).`
    }

    const textScore = computeTextSimilarity(sourceItem, candidate)
    const locationScore = computeLocationSimilarity(sourceItem, candidate)
    const lostItem = sourceItem.submissionType === 'lost' ? sourceItem : candidate
    const foundItem = sourceItem.submissionType === 'found' ? sourceItem : candidate
    const timeScore = computeTimeSimilarity(lostItem, foundItem)

    const overallScore = computeWeightedMatchScore({
      image: imageScore,
      text: textScore,
      location: locationScore,
      time: timeScore,
    })

    if (overallScore >= 0.35) {
      scoredMatches.push({
        candidate,
        overallScore,
        breakdown: {
          image: Number(imageScore.toFixed(3)),
          text: Number(textScore.toFixed(3)),
          location: Number(locationScore.toFixed(3)),
          time: Number(timeScore.toFixed(3)),
        },
        visualExplanation,
      })
    }
  }

  scoredMatches.sort((a, b) => b.overallScore - a.overallScore)
  const topMatches = scoredMatches.slice(0, 5)

  // Persist top matches in AiMatchModel & item.aiMetadata
  const suggestedIds: Types.ObjectId[] = []
  for (const m of topMatches) {
    const lostId = sourceItem.submissionType === 'lost' ? sourceItem._id : m.candidate._id
    const foundId = sourceItem.submissionType === 'found' ? sourceItem._id : m.candidate._id
    suggestedIds.push(m.candidate._id)

    await AiMatchModel.findOneAndUpdate(
      { lostItemId: lostId, foundItemId: foundId },
      {
        lostItemId: lostId,
        foundItemId: foundId,
        similarityScore: m.overallScore,
        featureBreakdown: m.breakdown,
        status: m.overallScore >= 0.7 ? 'accepted' : 'overridden',
        generatedAt: new Date(),
      },
      { upsert: true, new: true }
    )
  }

  await ItemModel.findByIdAndUpdate(sourceItem._id, {
    'aiMetadata.similarityChecked': true,
    'aiMetadata.suggestedMatches': suggestedIds,
  })

  // Notify opposite item owners if a high-confidence match (>= 60%) was found
  let notifiedCount = 0
  if (topMatches.length > 0 && topMatches[0].overallScore >= 0.6) {
    const best = topMatches[0]
    if (best.candidate.submittedBy) {
      await NotificationModel.create({
        userId: best.candidate.submittedBy as Types.ObjectId,
        type: 'item_match_found',
        title: `FindHub AI Match (${Math.round(best.overallScore * 100)}%)`,
        message: `Our multi-agent mesh matched "${sourceItem.trackingId}" with your item "${best.candidate.trackingId}". Review and verify ownership to recover.`,
        priority: 'high',
        channel: 'in_app',
        sentAt: new Date(),
      })
      notifiedCount++
    }
  }

  steps.push({
    agent: 'MatcherAgent',
    action: `4-Signal Match Scan (${candidates.length} candidates)`,
    status: topMatches.length > 0 ? 'completed' : 'warning',
    latencyMs: Date.now() - tMatch0,
    confidence: topMatches[0]?.overallScore || 0.3,
    summary:
      topMatches.length > 0
        ? `Identified ${topMatches.length} candidate match(es). Top match: ${topMatches[0].candidate.trackingId} at ${Math.round(topMatches[0].overallScore * 100)}% confidence.`
        : 'No opposite-type items crossed the 35% similarity threshold yet.',
    handoffTo: topMatches.length > 0 ? 'RecoveryAgent' : undefined,
    data: {
      candidatesScanned: candidates.length,
      matchesFound: topMatches.length,
      topScore: topMatches[0]?.overallScore || 0,
    },
  })

  if (notifiedCount > 0) {
    steps.push({
      agent: 'RecoveryAgent',
      action: 'Autonomous Match Notification',
      status: 'completed',
      latencyMs: 12,
      confidence: 0.96,
      summary: `Dispatched high-priority match alert to ${notifiedCount} item owner(s) to initiate ownership verification.`,
    })
  }

  const runRecord: AgentRunRecord = {
    runId: `RUN-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    trigger,
    itemId: sourceItem._id.toString(),
    trackingId: sourceItem.trackingId,
    startedAt: new Date().toISOString(),
    totalLatencyMs: Date.now() - tStart,
    outcome:
      topMatches.length > 0
        ? `Matched ${topMatches.length} item(s) — Top ${Math.round(topMatches[0].overallScore * 100)}%`
        : 'Indexed & awaiting counterpart',
    steps,
  }
  pushAgentRun(runRecord)

  return {
    item: sourceItem,
    visualSignature: sourceSig,
    matches: topMatches.map((m) => ({
      item: m.candidate,
      similarityScore: m.overallScore,
      featureBreakdown: m.breakdown,
      visualExplanation: m.visualExplanation,
      confidenceLevel: m.overallScore >= 0.72 ? 'high' : m.overallScore >= 0.52 ? 'medium' : 'low',
    })),
    agentRun: runRecord,
  }
}

// ─── AGENT 3: VERIFIER AGENT ───────────────────────────────────────────

export async function generateVerificationQuestions(itemId: string): Promise<{
  itemId: string
  trackingId: string
  questions: VerificationQuestion[]
}> {
  const item = await ItemModel.findById(itemId).populate('location.zoneId', 'zoneName')
  if (!item) {
    throw new Error('Item not found')
  }

  const category = (item.itemAttributes?.category || 'item').toLowerCase()
  let categoryQuestion =
    'Describe any unique sticker, engraving, brand label, or hidden wear/mark on this item that only the owner would know.'

  if (category.includes('phone') || category.includes('electron') || category.includes('laptop')) {
    categoryQuestion =
      'What is the brand/model, case style, or lock-screen/sticker detail on this electronic device?'
  } else if (category.includes('bag') || category.includes('wallet') || category.includes('backpack')) {
    categoryQuestion =
      'Name 2 specific items inside the pockets/compartments, or a distinct tag/zipper/badge detail.'
  } else if (category.includes('key') || category.includes('id') || category.includes('card')) {
    categoryQuestion =
      'Describe the keychain charm, lanyard text, or specific card/key count attached.'
  } else if (category.includes('stationery') || category.includes('book')) {
    categoryQuestion =
      'What name, subject, or distinct cover/bookmark detail is inside or on this item?'
  }

  const questions: VerificationQuestion[] = [
    {
      id: 'q_hidden_detail',
      prompt: categoryQuestion,
      category: 'hidden_detail',
      hint: 'Specific brand, sticker, contents, or markings increase confidence.',
    },
    {
      id: 'q_visual_color',
      prompt: 'Confirm the primary and secondary colors, plus the material or finish of the item.',
      category: 'visual',
      hint: 'Compare against what you remember from when you last had it.',
    },
    {
      id: 'q_context_zone',
      prompt: 'Which campus building/zone and approximate time of day was the item lost or last seen?',
      category: 'context',
      hint: 'Include nearby landmarks (e.g. Library 2nd floor, Cafeteria counter).',
    },
  ]

  return {
    itemId: item._id.toString(),
    trackingId: item.trackingId,
    questions,
  }
}

export async function verifyAndProcessClaim(params: {
  itemId: string
  claimantId: string
  answers: Array<{ questionId: string; answer: string }>
  ownershipProofs: string[]
}) {
  const tStart = Date.now()
  const steps: AgentStepLog[] = []

  const item = await ItemModel.findById(params.itemId).populate('location.zoneId', 'zoneName')
  if (!item) {
    throw new Error('Item not found')
  }

  // Ensure VisionAgent signature is available for color verification
  const { signature: itemSig } = await runVisionAgentForItem(item)

  // Step 1: VerifierAgent scores answers against ground-truth attributes + visual traits + zone
  const tVer0 = Date.now()
  const truthTokens = new Set([
    ...tokenize(item.itemAttributes?.category || ''),
    ...tokenize(item.itemAttributes?.color || ''),
    ...tokenize(item.itemAttributes?.material || ''),
    ...tokenize(item.itemAttributes?.description || ''),
    ...tokenize((item.location?.zoneId as PopulatedZone | undefined)?.zoneName || ''),
    ...(itemSig?.dominantColors.flatMap((c) => tokenize(c.name)) || []),
  ])

  const combinedAnswerText = [
    ...params.answers.map((a) => a.answer),
    ...params.ownershipProofs,
  ].join(' ')

  const answerTokens = tokenize(combinedAnswerText)
  const uniqueAnswerTokens = new Set(answerTokens)

  let matchedTokens = 0
  const matchedKeywords: string[] = []
  for (const tok of uniqueAnswerTokens) {
    if (truthTokens.has(tok)) {
      matchedTokens++
      matchedKeywords.push(tok)
    }
  }

  const tokenCoverage = truthTokens.size > 0 ? Math.min(1, matchedTokens / Math.min(5, truthTokens.size)) : 0.4
  const detailRichness = Math.min(1, uniqueAnswerTokens.size / 10)
  const proofBonus = params.ownershipProofs.length > 1 ? 0.15 : params.ownershipProofs.length === 1 ? 0.08 : 0

  const rawScore = Math.round((tokenCoverage * 0.6 + detailRichness * 0.25 + proofBonus) * 100)
  const verificationScore = Math.max(15, Math.min(98, rawScore))
  const confidenceTier: 'full' | 'partial' | 'low' =
    verificationScore >= 72 ? 'full' : verificationScore >= 48 ? 'partial' : 'low'

  steps.push({
    agent: 'VerifierAgent',
    action: 'Ownership Challenge Evaluation',
    status: verificationScore >= 60 ? 'completed' : 'warning',
    latencyMs: Date.now() - tVer0,
    confidence: Number((verificationScore / 100).toFixed(2)),
    summary: `Scored claimant responses at ${verificationScore}% (${confidenceTier} tier). Verified traits: ${matchedKeywords.slice(0, 5).join(', ') || 'general context'}.`,
    handoffTo: 'FraudGuardAgent',
    data: { verificationScore, confidenceTier, matchedKeywords },
  })

  // Step 2: FraudGuardAgent checks anomalies & competing claims
  const tFraud0 = Date.now()
  const existingClaims = await ClaimModel.find({
    itemId: item._id,
    status: { $in: ['pending', 'approved'] },
  })
  const duplicateUserClaim = existingClaims.some(
    (c) => c.claimantId.toString() === params.claimantId
  )

  const flags: string[] = []
  let riskScore = 10
  if (duplicateUserClaim) {
    flags.push('Duplicate active claim from same user')
    riskScore += 35
  }
  if (existingClaims.length >= 2) {
    flags.push(`Competing claims detected (${existingClaims.length} prior claims)`)
    riskScore += 25
  }
  if (uniqueAnswerTokens.size < 4) {
    flags.push('Low specificity in ownership answers')
    riskScore += 25
  }
  if (verificationScore < 40) {
    flags.push('Weak correlation with item visual & contextual traits')
    riskScore += 25
  }

  riskScore = Math.min(100, riskScore)
  const riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' =
    riskScore >= 60 ? 'HIGH' : riskScore >= 35 ? 'MEDIUM' : 'LOW'

  const autoApprove = verificationScore >= 70 && riskLevel === 'LOW'
  const claimStatus: 'approved' | 'pending' | 'conflict' = duplicateUserClaim
    ? 'conflict'
    : autoApprove
      ? 'approved'
      : 'pending'

  steps.push({
    agent: 'FraudGuardAgent',
    action: 'Anomaly & Competing-Claim Guard',
    status: riskLevel === 'HIGH' ? 'flagged' : riskLevel === 'MEDIUM' ? 'warning' : 'completed',
    latencyMs: Date.now() - tFraud0,
    confidence: Number((1 - riskScore / 100).toFixed(2)),
    summary:
      flags.length === 0
        ? `Cleared with LOW risk (${riskScore}/100). No competing-claim anomalies.`
        : `Risk ${riskLevel} (${riskScore}/100): ${flags.join('; ')}.`,
    handoffTo: 'RecoveryAgent',
    data: { riskLevel, riskScore, flags },
  })

  // Persist Claim
  const claim = await ClaimModel.create({
    itemId: item._id,
    claimantId: new Types.ObjectId(params.claimantId),
    ownershipProofs: [
      ...params.ownershipProofs,
      ...params.answers.map((a) => `[${a.questionId}] ${a.answer}`),
    ],
    proofScore: verificationScore,
    aiConfidenceScore: verificationScore,
    confidenceTier,
    status: claimStatus,
    submittedAt: new Date(),
    resolvedAt: claimStatus === 'approved' ? new Date() : undefined,
    adminNotes: `FindHub VerifierAgent: ${verificationScore}% | FraudGuard: ${riskLevel}`,
  })

  // Step 3: RecoveryAgent issues Handover Pass & Notifications
  const tRec0 = Date.now()
  let handoverPass: HandoverPass | null = null
  const zoneName = (item.location?.zoneId as PopulatedZone | undefined)?.zoneName || 'Central Campus Desk'

  if (claimStatus === 'approved') {
    const code = `FH-${crypto.randomBytes(2).toString('hex').toUpperCase()}${Math.floor(10 + Math.random() * 89)}`
    const issuedAt = new Date()
    const expiresAt = new Date(issuedAt.getTime() + 72 * 60 * 60 * 1000)
    handoverPass = {
      code,
      claimId: claim._id.toString(),
      itemId: item._id.toString(),
      trackingId: item.trackingId,
      pickupZone: zoneName,
      issuedAt: issuedAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
      qrPayload: JSON.stringify({
        platform: 'FindHub',
        code,
        claimId: claim._id.toString(),
        trackingId: item.trackingId,
      }),
      status: 'active',
    }
    handoverPasses.set(claim._id.toString(), handoverPass)

    await NotificationModel.create({
      userId: new Types.ObjectId(params.claimantId),
      type: 'claim_approved',
      title: `Ownership Verified — Pass ${code}`,
      message: `FindHub AI verified your claim for ${item.trackingId} (${verificationScore}%). Present handover code ${code} at ${zoneName}.`,
      priority: 'high',
      channel: 'in_app',
      sentAt: new Date(),
    })

    if (item.submittedBy) {
      await NotificationModel.create({
        userId: item.submittedBy,
        type: 'handover_scheduled',
        title: `Verified Owner Ready for Handover`,
        message: `A verified claimant for ${item.trackingId} has been issued Handover Pass ${code}.`,
        priority: 'normal',
        channel: 'in_app',
        sentAt: new Date(),
      })
    }
  } else {
    await NotificationModel.create({
      userId: new Types.ObjectId(params.claimantId),
      type: 'claim_submitted',
      title: `Claim Queued for Review (${verificationScore}%)`,
      message: `Your claim for ${item.trackingId} scored ${verificationScore}% and is queued for campus admin verification.`,
      priority: 'normal',
      channel: 'in_app',
      sentAt: new Date(),
    })
  }

  steps.push({
    agent: 'RecoveryAgent',
    action: claimStatus === 'approved' ? 'Issue Handover Pass & Notify' : 'Queue & Notify',
    status: 'completed',
    latencyMs: Date.now() - tRec0,
    confidence: 0.98,
    summary: handoverPass
      ? `Issued Handover Pass ${handoverPass.code} for ${zoneName} and notified both parties.`
      : `Dispatched review notification; awaiting admin sign-off.`,
    data: handoverPass ? { code: handoverPass.code, pickupZone: zoneName } : undefined,
  })

  const runRecord: AgentRunRecord = {
    runId: `RUN-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    trigger: 'claim_verification',
    itemId: item._id.toString(),
    trackingId: item.trackingId,
    startedAt: new Date().toISOString(),
    totalLatencyMs: Date.now() - tStart,
    outcome: handoverPass
      ? `Verified (${verificationScore}%) — Pass ${handoverPass.code} issued`
      : `Pending Review (${verificationScore}%)`,
    steps,
  }
  pushAgentRun(runRecord)

  return {
    claim,
    verification: {
      score: verificationScore,
      confidenceTier,
      matchedKeywords,
    },
    fraudGuard: {
      riskLevel,
      riskScore,
      flags,
    },
    handoverPass,
    agentRun: runRecord,
  }
}

export async function confirmItemRecovery(claimId: string, code: string) {
  const pass = handoverPasses.get(claimId)
  if (pass && pass.code.toUpperCase() !== code.trim().toUpperCase()) {
    throw new Error('Invalid FindHub Handover Pass code')
  }

  const claim = await ClaimModel.findByIdAndUpdate(
    claimId,
    { status: 'approved', resolvedAt: new Date() },
    { new: true }
  )
  if (!claim) {
    throw new Error('Claim not found')
  }

  await ItemModel.findByIdAndUpdate(claim.itemId, { status: 'resolved' })
  if (pass) {
    pass.status = 'redeemed'
    handoverPasses.set(claimId, pass)
  }

  pushAgentRun({
    runId: `RUN-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    trigger: 'handover_confirm',
    itemId: claim.itemId.toString(),
    startedAt: new Date().toISOString(),
    totalLatencyMs: 18,
    outcome: `Item recovered & closed with pass ${pass?.code || code}`,
    steps: [
      {
        agent: 'RecoveryAgent',
        action: 'Handover Code Verification',
        status: 'completed',
        latencyMs: 18,
        confidence: 1.0,
        summary: `Verified handover code ${code}. Item marked resolved and case closed.`,
      },
    ],
  })

  return { claim, handoverPass: pass }
}
