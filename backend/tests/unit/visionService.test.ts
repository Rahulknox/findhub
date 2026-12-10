import { describe, it, expect } from 'vitest'
import { analyzeImageSignature, compareVisualSignatures } from '../../src/services/visionService.js'

interface JimpLike {
  new (opts: { width: number; height: number; color: number }): {
    getBuffer: (mime: string) => Promise<Buffer>
  }
}

async function getJimpClass(): Promise<JimpLike> {
  const jimpMod = (await import('jimp')) as unknown as { Jimp?: JimpLike; default?: JimpLike }
  return (jimpMod.Jimp || jimpMod.default)!
}

describe('VisionAgent Image Intelligence (visionService)', () => {
  it('extracts dominant colors and normalized 48-bin histogram from SVG data URI', async () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#1e3a8a"/><circle cx="100" cy="100" r="40" fill="#ffffff"/></svg>`
    const dataUri = `data:image/svg+xml;base64,${Buffer.from(svg, 'utf-8').toString('base64')}`

    const sig = await analyzeImageSignature(dataUri)
    expect(sig.engine).toBe('svg-semantic-v1')
    expect(sig.dominantColors.length).toBeGreaterThan(0)
    expect(sig.colorHistogram).toHaveLength(48)
    expect(sig.dHash).toHaveLength(16)
  })

  it('extracts real pixel-level dHash and color palette from PNG image buffer via Jimp', async () => {
    const JimpClass = await getJimpClass()
    const img = new JimpClass({ width: 32, height: 32, color: 0x1d4ed8ff })
    const pngBuffer: Buffer = await img.getBuffer('image/png')
    const dataUri = `data:image/png;base64,${pngBuffer.toString('base64')}`

    const sig = await analyzeImageSignature(dataUri)
    expect(sig.engine).toBe('jimp-pixel-v1')
    expect(sig.width).toBe(32)
    expect(sig.height).toBe(32)
    expect(sig.dHash).toHaveLength(16)
    expect(sig.dominantColors[0].name).toBe('Cobalt Blue')
  }, 30000)

  it('scores identical visual signatures higher than mismatched color signatures', async () => {
    const JimpClass = await getJimpClass()

    const blueImg = new JimpClass({ width: 32, height: 32, color: 0x1d4ed8ff })
    const redImg = new JimpClass({ width: 32, height: 32, color: 0xdc2626ff })

    const blueUri = `data:image/png;base64,${(await blueImg.getBuffer('image/png')).toString('base64')}`
    const redUri = `data:image/png;base64,${(await redImg.getBuffer('image/png')).toString('base64')}`

    const sigBlue = await analyzeImageSignature(blueUri)
    const sigRed = await analyzeImageSignature(redUri)

    const sameScore = compareVisualSignatures(sigBlue, sigBlue)
    const diffScore = compareVisualSignatures(sigBlue, sigRed)

    expect(sameScore.score).toBe(1)
    expect(diffScore.score).toBeLessThan(sameScore.score)
    expect(diffScore.colorSimilarity).toBeLessThan(0.5)
  })
})
