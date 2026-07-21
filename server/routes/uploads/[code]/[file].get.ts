import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { uploadsDir } from '../../../utils/uploads'

const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
}

export default defineEventHandler(async (event) => {
  const code = getRouterParam(event, 'code')
  const file = getRouterParam(event, 'file')
  if (!code || !file || file.includes('..') || code.includes('..')) {
    throw createError({ statusCode: 400 })
  }

  const path = join(uploadsDir(), code, file)
  try {
    await stat(path)
  } catch {
    throw createError({ statusCode: 404 })
  }

  setHeader(event, 'Content-Type', MIME_BY_EXT[extname(file).toLowerCase()] ?? 'application/octet-stream')
  setHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
  return sendStream(event, createReadStream(path))
})
