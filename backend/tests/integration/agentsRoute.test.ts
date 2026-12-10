import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import request from 'supertest'
import { createApp } from '../../src/app.js'
import { setupTestDatabase, teardownTestDatabase } from '../helpers/dbSetup.js'
import { runAutoSeed } from '../../src/scripts/autoSeed.js'
import { ItemModel } from '../../src/models/index.js'

const app = createApp()

describe('FindHub Multi-Agent API Integration (/api/v1/agents)', () => {
  let token = ''
  let lostItemId = ''

  beforeAll(async () => {
    await setupTestDatabase()
    await runAutoSeed()

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'student@findhub.edu', password: 'FindHub@123' })

    expect(loginRes.status).toBe(200)
    token = loginRes.body.accessToken

    const lostItem = await ItemModel.findOne({ trackingId: 'FH-LOST-1041' })
    lostItemId = lostItem!._id.toString()
  }, 30000)

  afterAll(async () => {
    await teardownTestDatabase()
  })

  it('lists 5 online agents and recorded initial runs', async () => {
    const res = await request(app).get('/api/v1/agents/runs')
    expect(res.status).toBe(200)
    expect(res.body.agents).toHaveLength(5)
    expect(res.body.runs.length).toBeGreaterThanOrEqual(2)
  })

  it('analyzes an uploaded SVG image via VisionAgent', async () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="#2563eb"/></svg>`
    const dataUri = `data:image/svg+xml;base64,${Buffer.from(svg, 'utf-8').toString('base64')}`

    const res = await request(app)
      .post('/api/v1/agents/analyze-image')
      .set('Authorization', `Bearer ${token}`)
      .send({ imageUrl: dataUri })

    expect(res.status).toBe(200)
    expect(res.body.agent).toBe('VisionAgent')
    expect(res.body.signature.dominantColors.length).toBeGreaterThan(0)
    expect(res.body.signature.colorHistogram).toHaveLength(48)
  })

  it('matches lost and found items across visual, semantic, spatial, and temporal signals', async () => {
    const res = await request(app)
      .post(`/api/v1/agents/match/${lostItemId}`)
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.matches.length).toBeGreaterThan(0)
    expect(res.body.matches[0].similarityScore).toBeGreaterThan(0.5)
    expect(res.body.agentRun.steps.length).toBeGreaterThanOrEqual(2)
  })

  it('generates verification questions, verifies ownership, issues handover pass, and serves authenticated PDF', async () => {
    const qRes = await request(app)
      .get(`/api/v1/agents/verification-questions/${lostItemId}`)
      .set('Authorization', `Bearer ${token}`)

    expect(qRes.status).toBe(200)
    expect(qRes.body.questions).toHaveLength(3)

    const verifyRes = await request(app)
      .post('/api/v1/agents/verify-claim')
      .set('Authorization', `Bearer ${token}`)
      .send({
        itemId: lostItemId,
        answers: [
          { questionId: 'q_hidden_detail', answer: 'Cobalt Blue iPhone 15 Pro MagSafe clear case astronaut sticker' },
          { questionId: 'q_visual_color', answer: 'Cobalt Blue titanium' },
          { questionId: 'q_context_zone', answer: 'Central Library 2nd floor' },
        ],
        ownershipProofs: ['Original Apple invoice'],
      })

    expect(verifyRes.status).toBe(201)
    expect(verifyRes.body.verification.score).toBeGreaterThanOrEqual(70)
    expect(verifyRes.body.fraudGuard.riskLevel).toBe('LOW')
    expect(verifyRes.body.handoverPass.code).toMatch(/^FH-/)

    const claimId = verifyRes.body.claim._id

    // Unauthenticated PDF access must be rejected
    const unauthPdf = await request(app).get(`/api/v1/claims/${claimId}/handover-pdf`)
    expect(unauthPdf.status).toBe(401)

    // Authenticated owner PDF access succeeds
    const authPdf = await request(app)
      .get(`/api/v1/claims/${claimId}/handover-pdf`)
      .set('Authorization', `Bearer ${token}`)
    expect(authPdf.status).toBe(200)
    expect(authPdf.headers['content-type']).toContain('application/pdf')
  })
})
