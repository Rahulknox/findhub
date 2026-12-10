/**
 * @module scripts/autoSeed
 * @description Zero-config startup seeder for FindHub.
 * Seeds demo users, campus zones, realistic lost & found items with visual assets,
 * and runs initial Multi-Agent matching so the platform is immediately usable.
 */

import fs from 'node:fs/promises'
import path from 'node:path'
import { CampusZoneModel, ItemModel, UserModel } from '../models/index.js'
import { hashPassword } from '../utils/password.js'
import { runItemMatchingPipeline } from '../services/agentOrchestrator.js'
import { env } from '../config/env.js'

function makeZonePolygon(lon: number, lat: number, d = 0.002) {
  return {
    type: 'Polygon' as const,
    coordinates: [
      [
        [lon - d, lat - d],
        [lon + d, lat - d],
        [lon + d, lat + d],
        [lon - d, lat + d],
        [lon - d, lat - d],
      ],
    ],
  }
}

function buildItemSvg(title: string, subtitle: string, bgHex: string, accentHex: string, shape: 'laptop' | 'phone' | 'bottle' | 'bag' | 'earbuds' | 'keys') {
  const iconMarkup: Record<typeof shape, string> = {
    laptop: `<rect x="150" y="105" width="300" height="190" rx="14" fill="${accentHex}" stroke="#ffffff" stroke-width="5"/><rect x="168" y="123" width="264" height="154" rx="6" fill="#0f172a"/><rect x="115" y="298" width="370" height="18" rx="8" fill="${accentHex}"/>`,
    phone: `<rect x="225" y="80" width="150" height="270" rx="24" fill="${accentHex}" stroke="#ffffff" stroke-width="5"/><rect x="239" y="105" width="122" height="215" rx="12" fill="#0f172a"/><circle cx="300" cy="93" r="4" fill="#ffffff"/>`,
    bottle: `<rect x="245" y="120" width="110" height="220" rx="22" fill="${accentHex}" stroke="#ffffff" stroke-width="5"/><rect x="272" y="88" width="56" height="34" rx="8" fill="#1e293b"/>`,
    bag: `<rect x="195" y="125" width="210" height="220" rx="34" fill="${accentHex}" stroke="#ffffff" stroke-width="5"/><path d="M255 125 C255 82, 345 82, 345 125" fill="none" stroke="#ffffff" stroke-width="8"/><rect x="230" y="210" width="140" height="80" rx="12" fill="#0f172a" opacity="0.35"/>`,
    earbuds: `<rect x="210" y="135" width="180" height="165" rx="45" fill="${accentHex}" stroke="#94a3b8" stroke-width="5"/><line x1="212" y1="195" x2="388" y2="195" stroke="#94a3b8" stroke-width="4"/><circle cx="300" cy="235" r="8" fill="#22c55e"/>`,
    keys: `<circle cx="265" cy="175" r="42" fill="none" stroke="${accentHex}" stroke-width="10"/><rect x="295" y="166" width="110" height="18" rx="6" fill="${accentHex}"/><rect x="365" y="184" width="14" height="24" rx="3" fill="${accentHex}"/><rect x="340" y="184" width="14" height="18" rx="3" fill="${accentHex}"/>`,
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bgHex}"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect width="600" height="450" fill="url(#g)"/>
  ${iconMarkup[shape]}
  <text x="300" y="388" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="700" fill="#f8fafc">${title}</text>
  <text x="300" y="416" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="14" fill="#cbd5e1">${subtitle}</text>
</svg>`
}

export async function runAutoSeed(): Promise<void> {
  const existingUsers = await UserModel.countDocuments()
  if (existingUsers > 0) {
    return
  }

  console.info('🌱 Seeding FindHub campus dataset...')
  const isVercel = process.env.VERCEL === '1'
  const demoDir = path.resolve(process.cwd(), 'uploads', 'demo')
  if (!isVercel) {
    await fs.mkdir(demoDir, { recursive: true })
  }

  const passwordHash = await hashPassword('FindHub@123')
  const now = new Date()

  const [student, finder, admin] = await UserModel.create([
    {
      institutionalId: 'FH-STU-2026',
      role: 'student',
      credentials: { passwordHash, passwordUpdatedAt: now },
      profile: {
        fullName: 'Aarav Sharma',
        email: 'student@findhub.edu',
        phone: '+919876543210',
        affiliation: 'B.Tech CSE — Year 3',
      },
      status: 'active',
    },
    {
      institutionalId: 'FH-FND-2026',
      role: 'faculty',
      credentials: { passwordHash, passwordUpdatedAt: now },
      profile: {
        fullName: 'Priya Nair',
        email: 'finder@findhub.edu',
        phone: '+919876543211',
        affiliation: 'Campus Operations & Faculty',
      },
      status: 'active',
    },
    {
      institutionalId: 'FH-ADM-2026',
      role: 'admin',
      credentials: { passwordHash, passwordUpdatedAt: now },
      profile: {
        fullName: 'FindHub Campus Admin',
        email: 'admin@findhub.edu',
        phone: '+919876543212',
        affiliation: 'Central Lost & Found Desk',
      },
      status: 'active',
    },
  ])

  const zones = await CampusZoneModel.create([
    {
      zoneName: 'Central Library',
      geoBoundary: makeZonePolygon(76.9006, 10.9027),
      isActive: true,
      createdBy: admin._id,
      updatedAt: now,
    },
    {
      zoneName: 'Academic Block A',
      geoBoundary: makeZonePolygon(76.9025, 10.9041),
      isActive: true,
      createdBy: admin._id,
      updatedAt: now,
    },
    {
      zoneName: 'Student Cafeteria',
      geoBoundary: makeZonePolygon(76.8991, 10.9015),
      isActive: true,
      createdBy: admin._id,
      updatedAt: now,
    },
    {
      zoneName: 'Innovation Lab',
      geoBoundary: makeZonePolygon(76.9038, 10.9018),
      isActive: true,
      createdBy: admin._id,
      updatedAt: now,
    },
    {
      zoneName: 'Sports Complex',
      geoBoundary: makeZonePolygon(76.8975, 10.9052),
      isActive: true,
      createdBy: admin._id,
      updatedAt: now,
    },
  ])

  const baseUrl = `http://localhost:${env.port}`
  const assets: Array<{ file: string; svg: string }> = [
    {
      file: 'phone-lost.svg',
      svg: buildItemSvg('iPhone 15 Pro — Cobalt Blue', 'MagSafe Clear Case + Space Sticker', '#1e3a8a', '#2563eb', 'phone'),
    },
    {
      file: 'phone-found.svg',
      svg: buildItemSvg('Blue Smartphone Found', '2nd Floor Quiet Study Desk', '#172554', '#3b82f6', 'phone'),
    },
    {
      file: 'backpack-lost.svg',
      svg: buildItemSvg('Crimson Wildcraft Backpack', 'Contains Lab Notebook & USB-C Hub', '#7f1d1d', '#dc2626', 'bag'),
    },
    {
      file: 'backpack-found.svg',
      svg: buildItemSvg('Red Campus Backpack', 'Found near Cafeteria Entrance', '#881337', '#e11d48', 'bag'),
    },
    {
      file: 'airpods-found.svg',
      svg: buildItemSvg('AirPods Pro Case', 'Arctic White with Green LED', '#1e293b', '#f8fafc', 'earbuds'),
    },
    {
      file: 'bottle-found.svg',
      svg: buildItemSvg('Teal Insulated Flask', '750ml HydroFlask near Sports Court', '#134e4a', '#14b8a6', 'bottle'),
    },
  ]

  const imageUrlMap: Record<string, string> = {}
  for (const asset of assets) {
    if (isVercel) {
      imageUrlMap[asset.file] = `data:image/svg+xml;base64,${Buffer.from(asset.svg, 'utf-8').toString('base64')}`
    } else {
      await fs.writeFile(path.join(demoDir, asset.file), asset.svg, 'utf-8')
      imageUrlMap[asset.file] = `${baseUrl}/uploads/demo/${asset.file}`
    }
  }

  const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000)

  const createdItems = await ItemModel.create([
    {
      trackingId: 'FH-LOST-1041',
      submissionType: 'lost',
      submittedBy: student._id,
      itemAttributes: {
        category: 'Electronics',
        color: 'Cobalt Blue',
        material: 'Titanium & Glass',
        size: '6.1 inch',
        description: 'Lost my Cobalt Blue iPhone 15 Pro with a clear MagSafe case and a small astronaut sticker on the back near Central Library 2nd floor.',
      },
      images: [imageUrlMap['phone-lost.svg']],
      location: { type: 'Point', coordinates: [76.9006, 10.9027], zoneId: zones[0]._id },
      timeMetadata: { lostOrFoundAt: hoursAgo(6), reportedAt: hoursAgo(5) },
      status: 'submitted',
    },
    {
      trackingId: 'FH-FND-2084',
      submissionType: 'found',
      submittedBy: finder._id,
      itemAttributes: {
        category: 'Electronics',
        color: 'Cobalt Blue',
        material: 'Glass & Metal',
        size: 'Medium',
        description: 'Found a blue iPhone in a transparent MagSafe case with a space sticker on the Central Library 2nd floor study table.',
      },
      images: [imageUrlMap['phone-found.svg']],
      location: { type: 'Point', coordinates: [76.9007, 10.9028], zoneId: zones[0]._id },
      timeMetadata: { lostOrFoundAt: hoursAgo(4), reportedAt: hoursAgo(3.5) },
      status: 'submitted',
    },
    {
      trackingId: 'FH-LOST-1042',
      submissionType: 'lost',
      submittedBy: student._id,
      itemAttributes: {
        category: 'Bags',
        color: 'Crimson Red',
        material: 'Nylon Canvas',
        size: '28L',
        description: 'Crimson red Wildcraft backpack left outside Student Cafeteria. Inside: spiral AI lab notebook, USB-C hub, and silver pen.',
      },
      images: [imageUrlMap['backpack-lost.svg']],
      location: { type: 'Point', coordinates: [76.8991, 10.9015], zoneId: zones[2]._id },
      timeMetadata: { lostOrFoundAt: hoursAgo(12), reportedAt: hoursAgo(10) },
      status: 'submitted',
    },
    {
      trackingId: 'FH-FND-2085',
      submissionType: 'found',
      submittedBy: finder._id,
      itemAttributes: {
        category: 'Bags',
        color: 'Crimson Red',
        material: 'Canvas',
        size: 'Large',
        description: 'Red Wildcraft backpack found near Student Cafeteria bench containing a spiral notebook and USB-C adapter.',
      },
      images: [imageUrlMap['backpack-found.svg']],
      location: { type: 'Point', coordinates: [76.8992, 10.9016], zoneId: zones[2]._id },
      timeMetadata: { lostOrFoundAt: hoursAgo(9), reportedAt: hoursAgo(8) },
      status: 'submitted',
    },
    {
      trackingId: 'FH-FND-2086',
      submissionType: 'found',
      submittedBy: finder._id,
      itemAttributes: {
        category: 'Electronics',
        color: 'Arctic White',
        material: 'Polycarbonate',
        size: 'Pocket',
        description: 'White Apple AirPods Pro charging case found on desk 4 in Innovation Lab with faint initials A.S. inside lid.',
      },
      images: [imageUrlMap['airpods-found.svg']],
      location: { type: 'Point', coordinates: [76.9038, 10.9018], zoneId: zones[3]._id },
      timeMetadata: { lostOrFoundAt: hoursAgo(3), reportedAt: hoursAgo(2) },
      status: 'submitted',
    },
    {
      trackingId: 'FH-FND-2087',
      submissionType: 'found',
      submittedBy: finder._id,
      itemAttributes: {
        category: 'Accessories',
        color: 'Teal Cyan',
        material: 'Stainless Steel',
        size: '750ml',
        description: 'Teal insulated HydroFlask water bottle with matte finish found near Sports Complex basketball court.',
      },
      images: [imageUrlMap['bottle-found.svg']],
      location: { type: 'Point', coordinates: [76.8975, 10.9052], zoneId: zones[4]._id },
      timeMetadata: { lostOrFoundAt: hoursAgo(5), reportedAt: hoursAgo(4) },
      status: 'submitted',
    },
  ])

  // Trigger initial Multi-Agent matching on the 2 lost items
  await runItemMatchingPipeline(createdItems[0]._id.toString(), 'item_submitted').catch(() => null)
  await runItemMatchingPipeline(createdItems[2]._id.toString(), 'item_submitted').catch(() => null)

  console.info('✅ FindHub seed complete: 3 users, 5 campus zones, 6 items, initial AI agent runs ready.')
}
