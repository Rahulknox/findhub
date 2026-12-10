/**
 * @module routes/v1/uploads
 * @description Image upload route handlers using multer and Cloudinary.
 * Endpoints: single image upload, multiple image upload, and image deletion.
 */

import { Router } from 'express'
import type { Response } from 'express'
import multer from 'multer'
import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { authMiddleware } from '../../middleware/auth.js'
import type { AuthRequest } from '../../middleware/auth.js'
import { uploadImage, uploadMultipleImages, deleteImage } from '../../services/uploadService.js'
import { createApiError } from '../../middleware/errorHandler.js'
import { isCloudinaryConfigured } from '../../config/cloudinary.js'

export const uploadsRouter = Router()

const LOCAL_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads')

async function saveLocally(buffer: Buffer, originalname: string, mimetype: string, baseUrl: string) {
    if (process.env.VERCEL === '1') {
        const b64 = buffer.toString('base64')
        const ext = path.extname(originalname) || (mimetype.includes('png') ? '.png' : '.jpg')
        return {
            secureUrl: `data:${mimetype};base64,${b64}`,
            publicId: `inline/${Date.now()}${ext}`,
            width: 0,
            height: 0,
            format: ext.replace('.', ''),
            bytes: buffer.length,
        }
    }
    await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true })
    const ext = path.extname(originalname) || (mimetype.includes('png') ? '.png' : '.jpg')
    const filename = `findhub-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`
    const fullPath = path.join(LOCAL_UPLOAD_DIR, filename)
    await fs.writeFile(fullPath, buffer)
    return {
        secureUrl: `${baseUrl}/uploads/${filename}`,
        publicId: `local/${filename}`,
        width: 0,
        height: 0,
        format: ext.replace('.', ''),
        bytes: buffer.length,
    }
}

// Configure multer for memory storage (files stored in buffer)
const storage = multer.memoryStorage()

const upload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB max file size
        files: 5, // Max 5 files at once
    },
    fileFilter: (_req, file, cb) => {
        // Only allow image files
        if (file.mimetype.startsWith('image/')) {
            cb(null, true)
        } else {
            cb(new Error('Only image files are allowed'))
        }
    },
})

/**
 * POST /api/v1/uploads/image
 * Upload a single image (Cloudinary or local FindHub storage)
 */
uploadsRouter.post(
    '/image',
    authMiddleware,
    upload.single('image'),
    async (req: AuthRequest, res: Response, next) => {
        try {
            if (!req.file) {
                throw createApiError(400, 'No image file provided')
            }

            const baseUrl = `${req.protocol}://${req.get('host')}`
            const result = isCloudinaryConfigured()
                ? await uploadImage(req.file.buffer, { folder: `findhub/items/${req.user?.userId}` })
                : await saveLocally(req.file.buffer, req.file.originalname, req.file.mimetype, baseUrl)

            res.status(201).json({
                message: 'Image uploaded successfully',
                image: {
                    url: result.secureUrl,
                    publicId: result.publicId,
                    width: result.width,
                    height: result.height,
                    format: result.format,
                    size: result.bytes,
                },
            })
        } catch (error) {
            next(error instanceof Error ? createApiError(400, error.message) : error)
        }
    }
)

/**
 * POST /api/v1/uploads/images
 * Upload multiple images (max 5)
 */
uploadsRouter.post(
    '/images',
    authMiddleware,
    upload.array('images', 5),
    async (req: AuthRequest, res: Response, next) => {
        try {
            const files = req.files as Express.Multer.File[]

            if (!files || files.length === 0) {
                throw createApiError(400, 'No image files provided')
            }

            const baseUrl = `${req.protocol}://${req.get('host')}`
            const results = isCloudinaryConfigured()
                ? await uploadMultipleImages(
                    files.map(f => ({ buffer: f.buffer, originalname: f.originalname })),
                    `findhub/items/${req.user?.userId}`
                )
                : await Promise.all(
                    files.map(f => saveLocally(f.buffer, f.originalname, f.mimetype, baseUrl))
                )

            res.status(201).json({
                message: `${results.length} image(s) uploaded successfully`,
                images: results.map(r => ({
                    url: r.secureUrl,
                    publicId: r.publicId,
                    width: r.width,
                    height: r.height,
                    format: r.format,
                    size: r.bytes,
                })),
            })
        } catch (error) {
            next(error instanceof Error ? createApiError(400, error.message) : error)
        }
    }
)

/**
 * DELETE /api/v1/uploads/:publicId
 * Delete an image by public ID
 */
uploadsRouter.delete(
    '/:publicId(*)',
    authMiddleware,
    async (req: AuthRequest, res: Response, next) => {
        try {
            const publicId = req.params.publicId as string

            if (!publicId) {
                throw createApiError(400, 'Public ID is required')
            }

            if (publicId.startsWith('local/')) {
                const filename = path.basename(publicId.replace('local/', ''))
                await fs.unlink(path.join(LOCAL_UPLOAD_DIR, filename)).catch(() => null)
                res.json({ message: 'Image deleted successfully' })
                return
            }

            if (!isCloudinaryConfigured()) {
                throw createApiError(400, 'Cannot delete remote image without Cloudinary config')
            }

            const success = await deleteImage(publicId)

            if (!success) {
                throw createApiError(404, 'Image not found or already deleted')
            }

            res.json({ message: 'Image deleted successfully' })
        } catch (error) {
            next(error instanceof Error ? createApiError(400, error.message) : error)
        }
    }
)
