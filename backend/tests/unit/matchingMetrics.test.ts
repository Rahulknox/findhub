import { describe, it, expect } from 'vitest'
import {
  tokenize,
  computeTextSimilarity,
  haversineKm,
  computeLocationSimilarity,
  computeTimeSimilarity,
  computeWeightedMatchScore,
} from '../../src/services/matchingMetrics.js'

describe('MatcherAgent Spatial-Temporal & Semantic Metrics', () => {
  it('filters stop words and short tokens cleanly', () => {
    const tokens = tokenize('I lost my blue iPhone near the Central Library!')
    expect(tokens).toContain('blue')
    expect(tokens).toContain('iphone')
    expect(tokens).toContain('central')
    expect(tokens).toContain('library')
    expect(tokens).not.toContain('the')
    expect(tokens).not.toContain('lost')
  })

  it('scores matching category, color, and description tokens high', () => {
    const lost = {
      itemAttributes: {
        category: 'Electronics',
        color: 'Cobalt Blue',
        description: 'iPhone 15 Pro with clear MagSafe case and astronaut sticker',
      },
    }
    const found = {
      itemAttributes: {
        category: 'Electronics',
        color: 'Cobalt Blue',
        description: 'Blue iPhone in transparent MagSafe case with astronaut sticker',
      },
    }
    const unrelated = {
      itemAttributes: {
        category: 'Bags',
        color: 'Crimson Red',
        description: 'Red nylon backpack with spiral notebook',
      },
    }

    expect(computeTextSimilarity(lost, found)).toBeGreaterThan(0.65)
    expect(computeTextSimilarity(lost, unrelated)).toBeLessThan(0.15)
  })

  it('gives 1.0 for identical campus zone and decays with Haversine distance', () => {
    const sameA = { location: { zoneId: 'zone-1', coordinates: [76.9, 10.9] } }
    const sameB = { location: { zoneId: 'zone-1', coordinates: [76.901, 10.901] } }
    const farC = { location: { zoneId: 'zone-2', coordinates: [76.92, 10.92] } }

    expect(computeLocationSimilarity(sameA, sameB)).toBe(1.0)
    expect(computeLocationSimilarity(sameA, farC)).toBeLessThan(0.2)
    expect(haversineKm([76.9, 10.9], [76.9, 10.9])).toBe(0)
  })

  it('rewards causal found-after-lost timestamps and penalizes anti-causal timestamps', () => {
    const t0 = new Date('2026-12-10T10:00:00Z')
    const lost = { timeMetadata: { lostOrFoundAt: t0 } }
    const foundAfter = { timeMetadata: { lostOrFoundAt: new Date(t0.getTime() + 2 * 3600 * 1000) } }
    const foundWayBefore = { timeMetadata: { lostOrFoundAt: new Date(t0.getTime() - 48 * 3600 * 1000) } }

    expect(computeTimeSimilarity(lost, foundAfter)).toBeGreaterThan(0.95)
    expect(computeTimeSimilarity(lost, foundWayBefore)).toBe(0.15)
  })

  it('computes accurate 4-signal weighted score', () => {
    const score = computeWeightedMatchScore({ image: 0.9, text: 0.8, location: 1.0, time: 1.0 })
    expect(score).toBe(0.895)
  })
})
