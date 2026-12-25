import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { MouseEvent } from 'react'
import type { ReviewProps } from './ReviewLayer'
import sharedFile from './preview-comments.json'
import { emptyOverrides, parseOverrides, parseSnapshot, resolveComments, reviewStorageKey } from './review-data'
import type { ReviewAnchor, ReviewComment, ReviewSnapshot } from './review-data'
import './review.css'

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

function parentReviewPanel() {
  try {
    // A file:// preview cannot persist through the parent dock or call its HTTP API.
    // Keep the review tools as a local floating panel until the preview server is used.
    if (window.parent !== window && window.parent.location.protocol === 'file:') return null
    return window.parent !== window ? window.parent.document.getElementById('review-panel-root') : null
  } catch { return null }
}

function scrollArea(viewport: HTMLElement) {
  const shell = viewport.querySelector<HTMLElement>('[data-review-scroll], .custom-shell-scroll, .page-scroll, .taro-scroll-view')
  if (!shell) return null
  if (shell.scrollHeight > shell.clientHeight + 1) return shell
  return Array.from(shell.querySelectorAll<HTMLElement>('*')).find(item => item.scrollHeight > item.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(item).overflowY)) || shell
}

function position(viewport: HTMLElement, anchor: ReviewAnchor) {
  const box = viewport.getBoundingClientRect()
  let element = anchor.elementId && Array.from(viewport.querySelectorAll<HTMLElement>('[data-review-anchor]')).find(item => item.dataset.reviewAnchor === anchor.elementId)
  if (!element && anchor.elementId?.startsWith('layout-')) {
    let node: Element | undefined = viewport
    for (const part of anchor.elementId.slice(7).split('-')) node = node?.children[Number(part)]
    element = node instanceof HTMLElement ? node : undefined
  }
  if (element && element.getClientRects().length) {
    const rect = element.getBoundingClientRect()
    return { x: rect.left - box.left + rect.width * anchor.rx, y: rect.top - box.top + rect.height * anchor.ry }
  }
  return { x: box.width * anchor.x, y: anchor.y - (anchor.area === 'content' ? scrollArea(viewport)?.scrollTop || 0 : 0) }
}

function anchorAt(viewport: HTMLElement, target: HTMLElement, x: number, y: number): ReviewAnchor {
  const box = viewport.getBoundingClientRect()
  let element = target.closest<HTMLElement>('[data-review-anchor]')
  if (!element && viewport.contains(target)) {
    const parts: number[] = []
    let node: Element | null = target
    while (node && node !== viewport) {
      const parent: Element | null = node.parentElement
      if (!parent) break
      parts.unshift(Array.from(parent.children).indexOf(node)); node = parent
    }
    target.dataset.reviewAnchor = 'layout-' + parts.join('-')
    element = target
  }
  const rect = element?.getBoundingClientRect()
  const scroll = target.closest<HTMLElement>('[data-review-scroll], .taro-scroll-view, [class*=scroll]') || scrollArea(viewport)
  const area = scroll?.contains(target) ? 'content' : 'viewport'
  return {
    elementId: element && viewport.contains(element) ? element.dataset.reviewAnchor : undefined,
    rx: rect ? clamp((x - rect.left) / Math.max(rect.width, 1), 0, 1) : 0,
    ry: rect ? clamp((y - rect.top) / Math.max(rect.height, 1), 0, 1) : 0,
    area, x: clamp((x - box.left) / Math.max(box.width, 1), 0, 1),
    y: Math.max(0, y - box.top + (area === 'content' ? scroll?.scrollTop || 0 : 0))
  }
}

export default function ReviewLayer({ projectId, pageId, pageLabel, children }: ReviewProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [dockHost] = useState(parentReviewPanel)
  const [dockMount] = useState(() => dockHost?.ownerDocument.createElement('div') || null)
  const docked = Boolean(dockHost && dockMount)
  const [snapshot, setSnapshot] = useState<ReviewSnapshot>(() => {
    const shared = parseSnapshot(sharedFile, projectId)
    // 仅为旧 file:// 预览保留导出入口；新评论不写入浏览器。
    if (window.location.protocol !== 'file:') return shared
    try {
      const stored = localStorage.getItem(reviewStorageKey(projectId))
      const local = stored ? parseOverrides(JSON.parse(stored), projectId) : emptyOverrides(projectId)
      return { ...shared, comments: resolveComments(shared, local) }
    } catch { return shared }
  })
  const [notice, setNotice] = useState('')
  const [storageIssue, setStorageIssue] = useState(false)
  const [saving, setSaving] = useState(false)
  const diskRevision = useRef('')
  const staticReadOnly = useRef(false)
  const busy = useRef(false)
  const requestVersion = useRef(0)
  const [visible, setVisible] = useState(() => dockHost?.dataset.open === 'true')
  useLayoutEffect(() => {
    if (!dockHost || !dockMount) return
    // Each iframe document owns its own mount, including when the preview reloads.
    dockHost.replaceChildren(dockMount)
    const leave = () => dockMount.remove()
    window.addEventListener('pagehide', leave)
    return () => { window.removeEventListener('pagehide', leave); leave() }
  }, [dockHost, dockMount])
  useEffect(() => {
    if (docked) window.parent.postMessage({ type: 'xiaotu:review-state', open: visible }, '*')
  }, [docked, visible])
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source !== window.parent || event.data?.type !== 'xiaotu:review-toggle') return
      setVisible(value => typeof event.data.open === 'boolean' ? event.data.open : !value)
      setPicking(false); setDraft(null); setListOpen(false)
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [])
  const [picking, setPicking] = useState(false)
  const [listOpen, setListOpen] = useState(false)
  const [draft, setDraft] = useState<{ id?: string; anchor: ReviewAnchor; body: string; baseRevision: string } | null>(null)
  const [revision, setRevision] = useState(0)
  const comments = snapshot.comments
  const pageComments = comments.filter(item => item.pageId === pageId)

  async function refresh() {
    if (busy.current) return
    const version = ++requestVersion.current
    try {
      if (location.protocol === 'file:') throw new Error('请双击“启动UI预览.command”，在本地预览地址保存评论。旧评论可先导出再导入。')
      const response = await fetch('/__preview/comments', { cache: 'no-store' })
      if (!response.ok) {
        const isLocal = ['127.0.0.1', 'localhost'].includes(location.hostname) || /^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\./.test(location.hostname)
        if (response.status === 404 && !isLocal) {
          staticReadOnly.current = true
          if (version !== requestVersion.current) return
          setStorageIssue(false)
          setNotice('在线只读预览模式：可查看预置备注与导出 JSON；新增保存需在本地预览服务运行。')
          return
        }
        throw new Error('无法连接评论文件，请确认本地预览服务正在运行。')
      }
      staticReadOnly.current = false
      const data = await response.json()
      const next = parseSnapshot(data.snapshot, projectId)
      if (version !== requestVersion.current) return
      diskRevision.current = data.revision
      setSnapshot(next); setStorageIssue(false)
    } catch (error) {
      if (version !== requestVersion.current) return
      setStorageIssue(true)
      setNotice(error instanceof Error ? error.message : '无法读取项目评论文件。')
    }
  }

  async function commit(operation: Record<string, unknown>, expectedRevision = diskRevision.current) {
    if (busy.current) return false
    if (!diskRevision.current || location.protocol === 'file:') {
      setNotice('请先启动本地预览服务，待评论文件读取完成后再保存。'); setStorageIssue(true)
      return false
    }
    busy.current = true; setSaving(true); ++requestVersion.current
    try {
      const response = await fetch('/__preview/comments', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...operation, revision: expectedRevision })
      })
      const data = await response.json()
      if (!response.ok) {
        if (response.status === 409) {
          busy.current = false; await refresh(); busy.current = true
          setDraft(value => value ? { ...value, baseRevision: diskRevision.current } : value)
        }
        throw new Error(data.error || '评论未保存，请重试。')
      }
      setSnapshot(parseSnapshot(data.snapshot, projectId)); diskRevision.current = data.revision
      setStorageIssue(false)
      return true
    } catch (error) {
      setNotice(error instanceof Error ? error.message : '保存失败，输入内容已保留，请启动本地预览后重试。')
      return false
    } finally { busy.current = false; setSaving(false) }
  }

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => {
      if (!staticReadOnly.current) void refresh()
    }, 2000)
    const focus = () => {
      if (!staticReadOnly.current) void refresh()
    }
    window.addEventListener('focus', focus)
    return () => { ++requestVersion.current; clearInterval(timer); window.removeEventListener('focus', focus) }
  }, [projectId])

  useEffect(() => { setDraft(null); setPicking(false); setListOpen(false) }, [pageId])
  useEffect(() => { if (draft) inputRef.current?.focus({ preventScroll: true }) }, [draft?.id, draft?.anchor])
  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setDraft(null); setPicking(false); setListOpen(false) } }
    const panelWindow = dockHost?.ownerDocument.defaultView
    window.addEventListener('keydown', escape)
    panelWindow?.addEventListener('keydown', escape)
    const detach = () => panelWindow?.removeEventListener('keydown', escape)
    window.addEventListener('pagehide', detach)
    return () => { window.removeEventListener('keydown', escape); window.removeEventListener('pagehide', detach); detach() }
  }, [dockHost])

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    let frame = 0
    const update = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => setRevision(value => value + 1)) }
    const resize = new ResizeObserver(update)
    resize.observe(viewport)
    const content = viewport.querySelector('.mp-content')
    if (content) resize.observe(content)
    const mutation = new MutationObserver(update)
    const phone = viewport.firstElementChild
    if (phone) mutation.observe(phone, { childList: true, subtree: true, attributes: true, characterData: true })
    viewport.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    update()
    return () => { cancelAnimationFrame(frame); resize.disconnect(); mutation.disconnect(); viewport.removeEventListener('scroll', update, true); window.removeEventListener('resize', update) }
  }, [pageId])

  function pick(event: MouseEvent<HTMLDivElement>) {
    if (!picking || (event.target as HTMLElement).closest('.review-pin, .review-editor')) return
    event.preventDefault(); event.stopPropagation()
    const viewport = viewportRef.current
    if (!viewport) return
    setDraft({ anchor: anchorAt(viewport, event.target as HTMLElement, event.clientX, event.clientY), body: '', baseRevision: diskRevision.current })
    setPicking(false); setListOpen(false)
  }

  async function save() {
    if (!draft?.body.trim()) return
    const now = new Date().toISOString()
    const old = comments.find(item => item.id === draft.id)
    const item: ReviewComment = { id: old?.id || (typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `comment-${Date.now()}-${Math.random().toString(36).slice(2)}`), pageId, pageLabel, body: draft.body.trim(), createdAt: old?.createdAt || now, updatedAt: now, anchor: draft.anchor }
    if (await commit({ action: 'upsert', comment: item }, draft.baseRevision)) {
      setDraft(null); setNotice('评论已保存到项目文件夹，其他浏览器会自动同步。')
    }
  }

  async function remove(id: string) {
    if (!window.confirm('删除这条评论？此操作会同步到项目评论文件和其他浏览器。')) return
    if (await commit({ action: 'delete', id }, draft?.baseRevision)) {
      setDraft(null); setNotice('评论已从项目文件中删除。')
    }
  }

  function exportComments() {
    const blob = new Blob([JSON.stringify({ schemaVersion: 1, projectId, comments }, null, 2) + '\n'], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url; link.download = 'preview-comments.json'; link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setNotice('已导出评论备份。可在本地预览地址点击“导入”保存到项目文件夹。')
  }

  async function importComments(file?: File) {
    if (!file) return
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error('评论文件超过 10MB，请检查文件。')
      const imported = parseSnapshot(JSON.parse(await file.text()), projectId)
      if (await commit({ action: 'import', snapshot: imported })) {
        setNotice(`已将 ${imported.comments.length} 条评论合并到项目文件；其余评论保留。`)
      }
    } catch (error) { setNotice(error instanceof Error ? error.message : '文件无法读取，原评论已保留。') }
    if (fileRef.current) fileRef.current.value = ''
  }

  async function migrateLegacy() {
    try {
      const stored = localStorage.getItem(reviewStorageKey(projectId))
      if (!stored) { setNotice('此地址没有旧缓存。请在原来的文件预览中导出评论，再到这里导入。'); return }
      const local = parseOverrides(JSON.parse(stored), projectId)
      if (await commit({ action: 'migrate', snapshot: { schemaVersion: 1, projectId, comments: local.comments }, deletedIds: local.deletedIds })) {
        localStorage.removeItem(reviewStorageKey(projectId))
        setNotice('旧评论已迁移到项目文件，旧浏览器缓存已清除。')
      }
    } catch (error) { setNotice(error instanceof Error ? error.message : '迁移失败，旧评论已保留。') }
  }

  function edit(item: ReviewComment) {
    setPicking(false); setListOpen(false)
    const viewport = viewportRef.current
    if (viewport) {
      const point = position(viewport, item.anchor)
      const scroll = scrollArea(viewport)
      if (scroll && item.anchor.area === 'content' && (point.y < 60 || point.y > viewport.clientHeight - 80)) scroll.scrollTop += point.y - viewport.clientHeight * .35
    }
    setDraft({ id: item.id, anchor: item.anchor, body: item.body, baseRevision: diskRevision.current })
    setRevision(value => value + 1)
  }

  const viewport = viewportRef.current
  const draftPoint = draft && viewport ? position(viewport, draft.anchor) : null
  const editorWidth = Math.min(304, (viewport?.clientWidth || 390) - 24)
  const editorStyle = draftPoint && viewport ? {
    width: editorWidth,
    left: clamp(draftPoint.x - editorWidth / 2, 12, Math.max(12, viewport.clientWidth - editorWidth - 12)),
    top: clamp(draftPoint.y + 20, 12, Math.max(12, viewport.clientHeight - 282))
  } : undefined
  // revision schedules a render after scrolling or changes in page layout.
  void revision

  const reviewTools = visible && (
    <div className={docked ? 'review-dock' : 'review-floating'}>
      <header className='review-toolbar'>
        <div className='review-toolbar-title'><strong>页面评论</strong><span className='review-page-label'>{pageLabel}</span></div>
        <button type='button' className='review-close' aria-label='收起评论栏' onClick={() => { setVisible(false); setPicking(false); setDraft(null); setListOpen(false) }}>×</button>
      </header>
      <div className='review-controls'>
        <button type='button' className={`review-add ${picking ? 'is-on' : ''}`} aria-pressed={picking} onClick={() => { setPicking(value => !value); setDraft(null); setListOpen(false) }}>{picking ? '取消选点' : '添加评论'}</button>
        <button type='button' aria-expanded={docked || listOpen} onClick={() => { setListOpen(value => !value); setPicking(false); setDraft(null) }}>本页 {pageComments.length}</button>
        <button type='button' onClick={exportComments}>导出评论</button>
        <button type='button' onClick={() => fileRef.current?.click()}>导入</button>
        <button type='button' disabled={saving} onClick={() => void refresh()}>重新读取</button>
        <button type='button' disabled={saving} onClick={migrateLegacy}>迁移旧评论</button>
        <input ref={fileRef} hidden type='file' accept='.json,application/json' onChange={event => void importComments(event.target.files?.[0])} />
      </div>
      <p className={`review-notice ${picking ? 'is-picking' : ''} ${storageIssue ? 'is-warning' : ''}`} role='status'>{picking ? '请在预览页面中点击需要评论的位置。' : notice || '点击“添加评论”，再选择预览中的位置。'}</p>
      {draft && <section className='review-editor' role='dialog' aria-label={draft.id ? '编辑评论' : '添加评论'} style={docked ? undefined : editorStyle}>
        <div className='review-editor-head'><strong>{draft.id ? '评论说明' : '在这里留下说明'}</strong><button type='button' aria-label='关闭评论' onClick={() => setDraft(null)}>×</button></div>
        <textarea ref={inputRef} className='review-input' aria-label='评论内容' placeholder='描述这里的功能、交互或修改建议…' maxLength={5000} value={draft.body} onChange={event => setDraft({ ...draft, body: event.target.value })} onKeyDown={event => { if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') { event.preventDefault(); save() } }} />
        <div className='review-editor-actions'>{draft.id && <button type='button' disabled={saving} onClick={() => remove(draft.id!)}>删除</button>}<span>{draft.body.length} / 5000</span><button type='button' className='review-save' disabled={saving || !draft.body.trim()} onClick={save}>{saving ? '正在保存…' : '保存评论'}</button></div>
      </section>}
      {(docked || listOpen) && <section className='review-list' aria-label='本页评论'>
        <div className='review-editor-head'><strong>本页评论 · {pageComments.length}</strong>{!docked && <button type='button' aria-label='关闭列表' onClick={() => setListOpen(false)}>×</button>}</div>
        {pageComments.length ? pageComments.map((item, index) => <button type='button' className={`review-list-item ${draft?.id === item.id ? 'is-active' : ''}`} key={item.id} onClick={() => edit(item)}><span>{index + 1}</span><span>{item.body}<small>{new Date(item.updatedAt).toLocaleString('zh-CN')}</small></span></button>) : <p className='review-empty'>还没有评论。点击“添加评论”，再选择页面中的位置。</p>}
      </section>}
    </div>
  )

  return (
    <div className={`review-workspace ${picking ? 'review-picking' : ''} ${draft ? 'review-drafting' : ''}`}>
      <div ref={viewportRef} className={`review-viewport ${picking ? 'is-picking' : ''}`} onClickCapture={pick}>
        {children}
        {pageComments.map((item, index) => {
          const point = viewport ? position(viewport, item.anchor) : null
          if (!point || point.y < 0 || point.y > (viewport?.clientHeight || 0)) return null
          const scroll = viewport && item.anchor.area === 'content' ? scrollArea(viewport) : null
          if (scroll && viewport) {
            const rect = scroll.getBoundingClientRect()
            const top = viewport.getBoundingClientRect().top
            if (point.y < rect.top - top || point.y > rect.bottom - top) return null
          }
          return <button key={item.id} type='button' className='review-pin' style={{ left: clamp(point.x, 14, (viewport?.clientWidth || 390) - 14), top: clamp(point.y, 14, (viewport?.clientHeight || 844) - 14) }} aria-label={`评论 ${index + 1}：${item.body}`} onClick={() => { setVisible(true); edit(item) }}>{index + 1}</button>
        })}
      </div>
      {dockMount ? createPortal(reviewTools, dockMount) : reviewTools}
    </div>
  )
}
