import { mkdir, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'

// Deliberately kept outside the project directory: writing under the repo root
// would sit inside the dev-server's file watcher and trigger a Nitro rebuild
// (which wipes the in-memory room store) on every photo upload.
const uploadsRoot = join(tmpdir(), 'svaip-party-uploads')

export function uploadsDir(): string {
  return uploadsRoot
}

export async function saveUpload(code: string, buffer: Buffer, filename: string): Promise<{ id: string; url: string }> {
  const dir = join(uploadsRoot, code)
  await mkdir(dir, { recursive: true })
  const id = crypto.randomUUID()
  const ext = extname(filename).toLowerCase() || '.jpg'
  const diskName = `${id}${ext}`
  await writeFile(join(dir, diskName), buffer)
  return { id, url: `/uploads/${code}/${diskName}` }
}

export async function deleteUpload(url: string) {
  // url looks like /uploads/<code>/<file>
  const parts = url.split('/').filter(Boolean)
  const file = parts.at(-1)
  const code = parts.at(-2)
  if (!file || !code || file.includes('..') || code.includes('..')) return
  try {
    await unlink(join(uploadsRoot, code, file))
  } catch {
    // already gone — fine
  }
}
