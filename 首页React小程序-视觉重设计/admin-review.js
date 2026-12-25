(() => {
  const PROJECT_ID = 'xiaotu-visual-redesign'
  const API = '/__preview/comments'
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max))

  const urlParams = new URLSearchParams(location.search)
  const inferContext = () => {
    const page = urlParams.get('page') || 'overview'
    const tab = urlParams.get('tab') || 'settings'
    if (page === 'invite') {
      return tab === 'records'
        ? { id: 'admin-invite-records', label: '后台 · 邀请记录' }
        : { id: 'admin-invite-settings', label: '后台 · 活动设置' }
    }
    if (page === 'users') return { id: 'admin-users', label: '后台 · 用户列表' }
    return { id: 'admin-overview', label: '后台 · 数据概览' }
  }

  let context = inferContext()
  let snapshot = { schemaVersion: 1, projectId: PROJECT_ID, comments: [] }
  let diskRevision = ''
  let staticReadOnly = false
  let busy = false
  let requestVersion = 0
  let notice = ''
  let storageIssue = false
  let picking = false
  let listOpen = false
  let draft = null

  function getDockHost() {
    try {
      if (window.parent !== window && window.parent.location.protocol === 'file:') return null
      return window.parent !== window ? window.parent.document.getElementById('review-panel-root') : null
    } catch {
      return null
    }
  }

  const dockHost = getDockHost()
  const docked = Boolean(dockHost)
  const dockMount = docked ? dockHost.ownerDocument.createElement('div') : document.createElement('div')
  const doc = dockMount.ownerDocument
  const dockRoot = el(doc, 'div', { className: docked ? 'review-dock' : 'review-floating' })
  let visible = docked ? dockHost.dataset.open === 'true' : false
  let activeEditor = null

  if (docked) {
    dockHost.replaceChildren(dockMount)
    window.addEventListener('pagehide', () => dockMount.remove())
  } else {
    document.body.appendChild(dockMount)
  }

  const pinLayer = document.createElement('div')
  pinLayer.className = 'review-workspace'
  pinLayer.style.cssText = 'position:fixed;inset:0;width:auto;height:auto;pointer-events:none;z-index:10002;'
  document.body.appendChild(pinLayer)

  const pickStyle = document.createElement('style')
  pickStyle.textContent = 'html.admin-review-picking, html.admin-review-picking * { cursor: crosshair !important; } .admin-review-pin { pointer-events: auto !important; }'
  document.head.appendChild(pickStyle)

  const fileInput = doc.createElement('input')
  fileInput.type = 'file'
  fileInput.hidden = true
  fileInput.accept = '.json,application/json'
  fileInput.addEventListener('change', event => {
    const file = event.target.files?.[0]
    if (file) void importComments(file)
  })

  function isValidSnapshot(data) {
    return Boolean(data && data.schemaVersion === 1 && data.projectId === PROJECT_ID && Array.isArray(data.comments))
  }

  function getElementPath(target) {
    const parts = []
    let node = target
    while (node && node !== document.body && node !== document.documentElement) {
      const parent = node.parentElement
      if (!parent) break
      parts.unshift(Array.from(parent.children).indexOf(node))
      node = parent
    }
    return 'layout-' + parts.join('-')
  }

  function resolveElement(elementId) {
    if (!elementId) return null
    const matched = Array.from(document.querySelectorAll('[data-review-anchor]')).find(item => item.dataset.reviewAnchor === elementId)
    if (matched) return matched
    if (elementId.startsWith('layout-')) {
      let node = document.body
      for (const part of elementId.slice(7).split('-')) {
        const idx = Number(part)
        if (!Number.isInteger(idx) || idx < 0) return null
        node = node?.children[idx]
      }
      return node instanceof HTMLElement ? node : null
    }
    return null
  }

  function computePosition(anchor) {
    const el = resolveElement(anchor.elementId)
    if (el && el.getClientRects().length) {
      const rect = el.getBoundingClientRect()
      return {
        x: rect.left + rect.width * anchor.rx,
        y: rect.top + rect.height * anchor.ry,
      }
    }
    return {
      x: window.innerWidth * anchor.x,
      y: anchor.y - (anchor.area === 'content' ? window.scrollY : 0),
    }
  }

  function anchorAt(target, clientX, clientY) {
    let el = target.closest('[data-review-anchor]')
    if (!el && document.body.contains(target)) {
      target.dataset.reviewAnchor = getElementPath(target)
      el = target
    }
    const rect = el?.getBoundingClientRect()
    return {
      elementId: el && document.body.contains(el) ? el.dataset.reviewAnchor : undefined,
      rx: rect ? clamp((clientX - rect.left) / Math.max(rect.width, 1), 0, 1) : 0,
      ry: rect ? clamp((clientY - rect.top) / Math.max(rect.height, 1), 0, 1) : 0,
      area: 'content',
      x: clamp(clientX / Math.max(window.innerWidth, 1), 0, 1),
      y: Math.max(0, clientY + window.scrollY),
    }
  }

  function pageComments() {
    return snapshot.comments.filter(item => item.pageId === context.id)
  }

  function syncBodyPicking() {
    document.documentElement.classList.toggle('admin-review-picking', picking)
  }

  function renderPins() {
    pinLayer.innerHTML = ''
    const items = pageComments()
    items.forEach((item, index) => {
      const pt = computePosition(item.anchor)
      if (pt.y < 0 || pt.y > window.innerHeight || pt.x < 0 || pt.x > window.innerWidth) return
      const pin = document.createElement('button')
      pin.type = 'button'
      pin.className = 'review-pin admin-review-pin'
      pin.style.left = `${clamp(pt.x, 14, window.innerWidth - 14)}px`
      pin.style.top = `${clamp(pt.y, 14, window.innerHeight - 14)}px`
      pin.setAttribute('aria-label', `评论 ${index + 1}：${item.body}`)
      pin.textContent = String(index + 1)
      pin.addEventListener('click', event => {
        event.stopPropagation()
        visible = true
        notifyState()
        editComment(item)
      })
      pinLayer.appendChild(pin)
    })
  }

  function notifyState() {
    if (docked) window.parent.postMessage({ type: 'xiaotu:review-state', open: visible }, '*')
  }

  function el(doc, tag, props = {}, children = []) {
    const node = doc.createElement(tag)
    Object.entries(props).forEach(([key, value]) => {
      if (key === 'className') node.className = value
      else if (key === 'textContent') node.textContent = value
      else if (key === 'value') node.value = value
      else if (key === 'disabled') node.disabled = Boolean(value)
      else if (key.startsWith('on') && typeof value === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), value)
      } else if (value !== undefined && value !== null) {
        node.setAttribute(key, String(value))
      }
    })
    children.forEach(child => {
      if (child) node.appendChild(child)
    })
    return node
  }

  function createEditor(currentDraft) {
    let composing = false
    const textarea = el(doc, 'textarea', {
      className: 'review-input',
      'aria-label': '评论内容',
      placeholder: '描述这里的功能、交互或修改建议…',
      maxlength: '5000',
      value: currentDraft.body,
    })
    const countSpan = el(doc, 'span')
    const saveBtn = el(doc, 'button', {
      type: 'button',
      className: 'review-save',
      onClick: () => void saveDraft(),
    })
    const deleteBtn = currentDraft.id ? el(doc, 'button', {
      type: 'button',
      textContent: '删除',
      onClick: () => void removeComment(currentDraft.id),
    }) : null

    function updateActions() {
      countSpan.textContent = `${currentDraft.body.length} / 5000`
      saveBtn.disabled = busy || composing || !currentDraft.body.trim()
      saveBtn.textContent = busy ? '正在保存…' : '保存评论'
      if (deleteBtn) deleteBtn.disabled = busy
    }

    function syncInput() {
      currentDraft.body = textarea.value
      updateActions()
    }

    textarea.addEventListener('compositionstart', () => {
      composing = true
      updateActions()
    })
    textarea.addEventListener('compositionend', () => {
      composing = false
      syncInput()
    })
    textarea.addEventListener('input', event => {
      if (!composing && !event.isComposing) syncInput()
    })
    textarea.addEventListener('keydown', event => {
      if (composing || event.isComposing || event.keyCode === 229) return
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        event.preventDefault()
        void saveDraft()
      }
    })

    const node = el(doc, 'section', {
      className: 'review-editor',
      role: 'dialog',
      'aria-label': currentDraft.id ? '编辑评论' : '添加评论',
    }, [
      el(doc, 'div', { className: 'review-editor-head' }, [
        el(doc, 'strong', { textContent: currentDraft.id ? '评论说明' : '在这里留下说明' }),
        el(doc, 'button', {
          type: 'button',
          'aria-label': '关闭评论',
          textContent: '×',
          onClick: () => {
            draft = null
            renderDock()
          },
        }),
      ]),
      textarea,
      el(doc, 'div', { className: 'review-editor-actions' }, [deleteBtn, countSpan, saveBtn]),
    ])
    return { draft: currentDraft, node, textarea, updateActions, isComposing: () => composing }
  }

  function renderDock() {
    syncBodyPicking()
    renderPins()
    if (!visible) {
      activeEditor = null
      dockRoot.remove()
      dockRoot.replaceChildren()
      return
    }

    const items = pageComments()

    const toolbar = el(doc, 'header', { className: 'review-toolbar' }, [
      el(doc, 'div', { className: 'review-toolbar-title' }, [
        el(doc, 'strong', { textContent: '页面评论' }),
        el(doc, 'span', { className: 'review-page-label', textContent: context.label }),
      ]),
      el(doc, 'button', {
        type: 'button',
        className: 'review-close',
        'aria-label': '收起评论栏',
        textContent: '×',
        onClick: () => {
          visible = false
          picking = false
          draft = null
          listOpen = false
          notifyState()
          renderDock()
        },
      }),
    ])

    const controls = el(doc, 'div', { className: 'review-controls' }, [
      el(doc, 'button', {
        type: 'button',
        className: `review-add ${picking ? 'is-on' : ''}`,
        'aria-pressed': String(picking),
        textContent: picking ? '取消选点' : '添加评论',
        onClick: () => {
          picking = !picking
          draft = null
          listOpen = false
          renderDock()
        },
      }),
      el(doc, 'button', {
        type: 'button',
        'aria-expanded': String(docked || listOpen),
        textContent: `本页 ${items.length}`,
        onClick: () => {
          listOpen = !listOpen
          picking = false
          draft = null
          renderDock()
        },
      }),
      el(doc, 'button', { type: 'button', textContent: '导出评论', onClick: exportComments }),
      el(doc, 'button', { type: 'button', textContent: '导入', onClick: () => fileInput.click() }),
      el(doc, 'button', { type: 'button', disabled: busy, textContent: '重新读取', onClick: () => void refresh() }),
      fileInput,
    ])

    const noticeEl = el(doc, 'p', {
      className: `review-notice ${picking ? 'is-picking' : ''} ${storageIssue ? 'is-warning' : ''}`,
      role: 'status',
      textContent: picking ? '请在后台页面中点击需要评论的位置。' : notice || '点击“添加评论”，再选择页面中的位置。',
    })

    const [oldToolbar, oldControls, oldNotice] = dockRoot.children
    if (oldToolbar) {
      oldToolbar.replaceWith(toolbar)
      oldControls.replaceWith(controls)
      oldNotice.replaceWith(noticeEl)
    } else {
      dockRoot.append(toolbar, controls, noticeEl)
    }

    const oldList = dockRoot.querySelector('.review-list')
    // Keep the text area attached while syncing comments so the browser can finish IME composition.
    if ((activeEditor?.draft ?? null) !== draft) {
      activeEditor?.node.remove()
      activeEditor = draft ? createEditor(draft) : null
      if (activeEditor) {
        const { node, textarea } = activeEditor
        dockRoot.insertBefore(node, oldList)
        requestAnimationFrame(() => {
          if (textarea.isConnected) textarea.focus({ preventScroll: true })
        })
      }
    }
    activeEditor?.updateActions()

    if (docked || listOpen) {
      const list = el(doc, 'section', { className: 'review-list', 'aria-label': '本页评论' }, [
        el(doc, 'div', { className: 'review-editor-head' }, [
          el(doc, 'strong', { textContent: `本页评论 · ${items.length}` }),
          !docked
            ? el(doc, 'button', {
                type: 'button',
                'aria-label': '关闭列表',
                textContent: '×',
                onClick: () => {
                  listOpen = false
                  renderDock()
                },
              })
            : null,
        ]),
      ])

      if (items.length) {
        items.forEach((item, index) => {
          list.appendChild(
            el(doc, 'button', {
              type: 'button',
              className: `review-list-item ${draft?.id === item.id ? 'is-active' : ''}`,
              onClick: () => editComment(item),
            }, [
              el(doc, 'span', { textContent: String(index + 1) }),
              el(doc, 'span', {}, [
                doc.createTextNode(item.body),
                el(doc, 'small', { textContent: new Date(item.updatedAt).toLocaleString('zh-CN') }),
              ]),
            ]),
          )
        })
      } else {
        list.appendChild(el(doc, 'p', { className: 'review-empty', textContent: '还没有评论。点击“添加评论”，再选择页面中的位置。' }))
      }
      if (oldList) oldList.replaceWith(list)
      else dockRoot.appendChild(list)
    } else {
      oldList?.remove()
    }

    if (!dockRoot.isConnected) dockMount.appendChild(dockRoot)
  }

  async function refresh() {
    if (busy) return
    const version = ++requestVersion
    try {
      if (location.protocol === 'file:') {
        throw new Error('请在本地预览地址保存评论。')
      }
      const response = await fetch(API, { cache: 'no-store' })
      if (!response.ok) {
        const isLocal = ['127.0.0.1', 'localhost'].includes(location.hostname)
        if (response.status === 404 && !isLocal) {
          staticReadOnly = true
          if (version !== requestVersion) return
          storageIssue = false
          notice = '在线只读预览模式：新增保存需在本地预览服务运行。'
          renderDock()
          return
        }
        throw new Error('无法连接评论文件，请确认本地预览服务正在运行。')
      }
      staticReadOnly = false
      const data = await response.json()
      if (!isValidSnapshot(data.snapshot)) throw new Error('评论数据格式不正确。')
      if (version !== requestVersion) return
      const needsRender = diskRevision !== data.revision || storageIssue
      diskRevision = data.revision
      snapshot = data.snapshot
      storageIssue = false
      if (needsRender) renderDock()
    } catch (error) {
      if (version !== requestVersion) return
      storageIssue = true
      notice = error instanceof Error ? error.message : '无法读取项目评论文件。'
      renderDock()
    }
  }

  async function commit(operation, expectedRevision = diskRevision) {
    if (busy) return false
    if (!diskRevision || location.protocol === 'file:') {
      notice = '请先启动本地预览服务，待评论文件读取完成后再保存。'
      storageIssue = true
      renderDock()
      return false
    }
    busy = true
    ++requestVersion
    renderDock()
    try {
      const response = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...operation, revision: expectedRevision }),
      })
      const data = await response.json()
      if (!response.ok) {
        if (response.status === 409) {
          busy = false
          await refresh()
          busy = true
          if (draft) draft.baseRevision = diskRevision
        }
        throw new Error(data.error || '评论未保存，请重试。')
      }
      snapshot = data.snapshot
      diskRevision = data.revision
      storageIssue = false
      return true
    } catch (error) {
      notice = error instanceof Error ? error.message : '保存失败，请重试。'
      return false
    } finally {
      busy = false
      renderDock()
    }
  }

  async function saveDraft() {
    if (activeEditor?.isComposing() || !draft?.body.trim()) return
    const now = new Date().toISOString()
    const old = snapshot.comments.find(item => item.id === draft.id)
    const comment = {
      id: old?.id || (typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `comment-${Date.now()}-${Math.random().toString(36).slice(2)}`),
      pageId: context.id,
      pageLabel: context.label,
      body: draft.body.trim(),
      createdAt: old?.createdAt || now,
      updatedAt: now,
      anchor: draft.anchor,
    }
    if (await commit({ action: 'upsert', comment }, draft.baseRevision)) {
      draft = null
      notice = '评论已保存到项目文件夹，其他浏览器会自动同步。'
      renderDock()
    }
  }

  async function removeComment(id) {
    if (!window.confirm('删除这条评论？此操作会同步到项目评论文件和其他浏览器。')) return
    if (await commit({ action: 'delete', id }, draft?.baseRevision)) {
      draft = null
      notice = '评论已从项目文件中删除。'
      renderDock()
    }
  }

  function editComment(item) {
    picking = false
    listOpen = false
    const target = resolveElement(item.anchor.elementId)
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
    draft = {
      id: item.id,
      anchor: item.anchor,
      body: item.body,
      baseRevision: diskRevision,
    }
    renderDock()
  }

  function exportComments() {
    const blob = new Blob([JSON.stringify({ schemaVersion: 1, projectId: PROJECT_ID, comments: snapshot.comments }, null, 2) + '\n'], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'preview-comments.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    notice = '已导出评论备份。'
    renderDock()
  }

  async function importComments(file) {
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error('评论文件超过 10MB，请检查文件。')
      const imported = JSON.parse(await file.text())
      if (!isValidSnapshot(imported)) throw new Error('评论文件格式不正确。')
      if (await commit({ action: 'import', snapshot: imported })) {
        notice = `已将 ${imported.comments.length} 条评论合并到项目文件；其余评论保留。`
        renderDock()
      }
    } catch (error) {
      notice = error instanceof Error ? error.message : '文件无法读取，原评论已保留。'
      renderDock()
    }
    fileInput.value = ''
  }

  document.addEventListener('click', event => {
    if (!picking) return
    const target = event.target
    if (!(target instanceof HTMLElement)) return
    if (target.closest('.review-pin, .review-editor, .review-dock, .review-floating')) return
    event.preventDefault()
    event.stopPropagation()
    draft = {
      anchor: anchorAt(target, event.clientX, event.clientY),
      body: '',
      baseRevision: diskRevision,
    }
    picking = false
    listOpen = false
    renderDock()
  }, true)

  const handleEscape = event => {
    if (activeEditor?.isComposing() || event.isComposing || event.keyCode === 229) return
    if (event.key === 'Escape') {
      picking = false
      draft = null
      listOpen = false
      renderDock()
    }
  }
  window.addEventListener('keydown', handleEscape)
  dockHost?.ownerDocument.defaultView?.addEventListener('keydown', handleEscape)

  window.addEventListener('message', event => {
    if (event.source !== window.parent) return
    if (event.data?.type === 'xiaotu:review-toggle') {
      visible = typeof event.data.open === 'boolean' ? event.data.open : !visible
      picking = false
      draft = null
      listOpen = false
      renderDock()
    }
    if (event.data?.type === 'xiaotu:review-context' && event.data.id) {
      context = { id: String(event.data.id), label: String(event.data.label || event.data.id) }
      picking = false
      draft = null
      listOpen = false
      renderDock()
    }
  })

  let raf = 0
  const schedulePins = () => {
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(renderPins)
  }
  window.addEventListener('scroll', schedulePins, true)
  window.addEventListener('resize', schedulePins)
  new MutationObserver(mutations => {
    if (mutations.some(mutation => !pinLayer.contains(mutation.target))) schedulePins()
  }).observe(document.body, { childList: true, subtree: true, attributes: true })

  renderDock()
  void refresh()
  const timer = window.setInterval(() => {
    if (!staticReadOnly) void refresh()
  }, 2000)
  window.addEventListener('focus', () => {
    if (!staticReadOnly) void refresh()
  })
  window.addEventListener('pagehide', () => clearInterval(timer))

  if (window.parent !== window) {
    window.parent.postMessage({ type: 'xiaotu:review-ready' }, '*')
  }
})()
