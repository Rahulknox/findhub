/**
 * @module services/matchingMetrics
 * @description Pure, deterministic similarity functions for FindHub's MatcherAgent:
 *  - Semantic text similarity (tokenized Jaccard + category/color alignment)
 *  - Spatial proximity (same-zone match + Haversine distance decay)
 *  - Temporal proximity with causal ordering boost (foundAt >= lostAt)
 */

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of',
  'with', 'by', 'from', 'is', 'was', 'were', 'it', 'this', 'that', 'my', 'i',
  'found', 'lost', 'near', 'around', 'item', 'left', 'missing',
])

export interface MatchableItemLike {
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
    lostOrFoundAt?: Date | string | null
  } | null
  createdAt?: Date | string | null
}

export function tokenize(text: string): string[] {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w))
}

export function computeTextSimilarity(itemA: MatchableItemLike, itemB: MatchableItemLike): number {
  const tokensA = new Set([
    ...tokenize(itemA.itemAttributes?.category || ''),
    ...tokenize(itemA.itemAttributes?.color || ''),
    ...tokenize(itemA.itemAttributes?.material || ''),
    ...tokenize(itemA.itemAttributes?.description || ''),
  ])
  const tokensB = new Set([
    ...tokenize(itemB.itemAttributes?.category || ''),
    ...tokenize(itemB.itemAttributes?.color || ''),
    ...tokenize(itemB.itemAttributes?.material || ''),
    ...tokenize(itemB.itemAttributes?.description || ''),
  ])

  if (tokensA.size === 0 || tokensB.size === 0) return 0

  let intersection = 0
  for (const t of tokensA) {
    if (tokensB.has(t)) intersection++
  }
  const union = new Set([...tokensA, ...tokensB]).size
  let score = union > 0 ? intersection / union : 0

  if (
    itemA.itemAttributes?.category &&
    itemB.itemAttributes?.category &&
    itemA.itemAttributes.category.toLowerCase() === itemB.itemAttributes.category.toLowerCase()
  ) {
    score = Math.min(1, score * 0.7 + 0.3)
  }
  if (
    itemA.itemAttributes?.color &&
    itemB.itemAttributes?.color &&
    itemA.itemAttributes.color.toLowerCase() === itemB.itemAttributes.color.toLowerCase()
  ) {
    score = Math.min(1, score + 0.12)
  }

  return Number(score.toFixed(3))
}

export function haversineKm(coords1: number[], coords2: number[]): number {
  if (!coords1?.length || !coords2?.length) return 1
  const [lon1, lat1] = coords1
  const [lon2, lat2] = coords2
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function extractZoneId(zoneRef: MatchableItemLike['location']): string | undefined {
  const z = zoneRef?.zoneId
  if (!z) return undefined
  if (typeof z === 'string') return z
  if (typeof z === 'object' && '_id' in z && z._id) return String(z._id)
  return typeof (z as { toString?: () => string }).toString === 'function'
    ? (z as { toString: () => string }).toString()
    : undefined
}

export function computeLocationSimilarity(itemA: MatchableItemLike, itemB: MatchableItemLike): number {
  const zoneA = extractZoneId(itemA.location)
  const zoneB = extractZoneId(itemB.location)
  if (zoneA && zoneB && zoneA === zoneB) return 1.0
  const distKm = haversineKm(itemA.location?.coordinates || [0, 0], itemB.location?.coordinates || [0, 0])
  return Number(Math.exp(-distKm / 0.8).toFixed(3))
}

export function computeTimeSimilarity(lostItem: MatchableItemLike, foundItem: MatchableItemLike): number {
  const lostAt = new Date(lostItem.timeMetadata?.lostOrFoundAt || lostItem.createdAt || Date.now()).getTime()
  const foundAt = new Date(foundItem.timeMetadata?.lostOrFoundAt || foundItem.createdAt || Date.now()).getTime()
  const diffHours = (foundAt - lostAt) / (1000 * 60 * 60)

  if (diffHours < -24) return 0.15
  const absHours = Math.abs(diffHours)
  const decay = Math.exp(-absHours / 72)
  return Number(Math.min(1, decay + (diffHours >= 0 && diffHours <= 48 ? 0.1 : 0)).toFixed(3))
}

export function computeWeightedMatchScore(breakdown: {
  image: number
  text: number
  location: number
  time: number
}): number {
  return Number(
    (
      breakdown.image * 0.35 +
      breakdown.text * 0.35 +
      breakdown.location * 0.15 +
      breakdown.time * 0.15
    ).toFixed(3)
  )
}
