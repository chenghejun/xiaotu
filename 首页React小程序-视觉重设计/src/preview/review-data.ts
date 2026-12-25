export type ReviewAnchor = {
  elementId?: string
  rx: number
  ry: number
  area: 'content' | 'viewport'
  x: number
  y: number
}

export type ReviewComment = {
  id: string
  pageId: string
  pageLabel: string
  body: string
  createdAt: string
  updatedAt: string
  anchor: ReviewAnchor
}

export type ReviewSnapshot = { schemaVersion: 1; projectId: string; comments: ReviewComment[] }
export type ReviewOverrides = { schemaVersion: 1; projectId: string; comments: ReviewComment[]; deletedIds: string[] }

const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const text = (value: unknown, max: number): value is string => typeof value === 'string' && value.length > 0 && value.length <= max
const fraction = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1
const date = (value: unknown): value is string => text(value, 40) && Number.isFinite(Date.parse(value))

function parseComment(value: unknown): ReviewComment {
  if (!record(value) || !text(value.id, 160) || !text(value.pageId, 160) || !text(value.pageLabel, 240) || !text(value.body, 5000) || !value.body.trim() || !date(value.createdAt) || !date(value.updatedAt)) {
    throw new Error('评论字段不完整，或文字超过 5000 字。')
  }
  const anchor = value.anchor
  if (!record(anchor) || !fraction(anchor.rx) || !fraction(anchor.ry) || !fraction(anchor.x) || typeof anchor.y !== 'number' || !Number.isFinite(anchor.y) || anchor.y < 0 || (anchor.area !== 'content' && anchor.area !== 'viewport') || (anchor.elementId !== undefined && !text(anchor.elementId, 240))) {
    throw new Error('评论位置格式不正确。')
  }
  return {
    id: value.id, pageId: value.pageId, pageLabel: value.pageLabel,
    body: value.body, createdAt: value.createdAt, updatedAt: value.updatedAt,
    anchor: { elementId: anchor.elementId as string | undefined, rx: anchor.rx, ry: anchor.ry, x: anchor.x, y: anchor.y, area: anchor.area }
  }
}

export function parseSnapshot(value: unknown, projectId: string): ReviewSnapshot {
  if (!record(value) || value.schemaVersion !== 1 || !Array.isArray(value.comments) || value.comments.length > 10000) throw new Error('请选择有效的评论文件（版本 1）。')
  if (value.projectId !== projectId) throw new Error('这是另一个项目的评论，未导入。')
  const comments = value.comments.map(parseComment)
  if (new Set(comments.map(item => item.id)).size !== comments.length) throw new Error('评论编号重复，未导入。')
  return { schemaVersion: 1, projectId, comments }
}

export function emptyOverrides(projectId: string): ReviewOverrides {
  return { schemaVersion: 1, projectId, comments: [], deletedIds: [] }
}

export function parseOverrides(value: unknown, projectId: string): ReviewOverrides {
  const snapshot = parseSnapshot(value, projectId)
  if (!record(value) || !Array.isArray(value.deletedIds) || !value.deletedIds.every(id => text(id, 160))) throw new Error('本机评论缓存格式不正确。')
  return { ...snapshot, deletedIds: [...new Set(value.deletedIds as string[])] }
}

export function resolveComments(shared: ReviewSnapshot, local: ReviewOverrides): ReviewComment[] {
  const deleted = new Set(local.deletedIds)
  const comments = new Map(shared.comments.map(item => [item.id, item]))
  local.comments.forEach(item => comments.set(item.id, item))
  return Array.from(comments.values()).filter(item => !deleted.has(item.id)).sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
}

export const reviewStorageKey = (projectId: string) => `miniapp-ui-preview:${projectId}:comments:v1`
