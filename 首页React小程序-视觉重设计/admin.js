(() => {
  const SETTINGS_KEY = 'xinhe-invite-reward-settings-v3'
  const $ = (selector, root = document) => root.querySelector(selector)
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)]

  const overviewDatasets = {
    '7': {
      users: '1,286',
      inviters: '128',
      registered: '46',
      usedCoupons: '18 张',
      usedPoints: '1,200',
      issued: '92 份',
    },
    '30': {
      users: '1,286',
      inviters: '342',
      registered: '149',
      usedCoupons: '64 张',
      usedPoints: '4,800',
      issued: '298 份',
    },
    month: {
      users: '1,286',
      inviters: '264',
      registered: '112',
      usedCoupons: '49 张',
      usedPoints: '3,600',
      issued: '224 份',
    },
  }

  let toastTimer = null
  function toast(message) {
    const el = $('#admin-toast')
    if (!el) return
    el.textContent = message
    el.classList.add('show')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => el.classList.remove('show'), 2100)
  }

  function escapeText(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[char]))
  }

  function rewardSummary(kind, couponPrefix = 'shared-coupon') {
    if (kind === 'points') {
      const points = Math.max(1, Number($('#shared-points').value) || 1)
      return `${points}禾苗积分`
    }
    const amount = Math.max(1, Number($('#' + couponPrefix + '-amount').value) || 1)
    const threshold = Math.max(1, Number($('#shared-coupon-threshold').value) || 1)
    return kind === 'full' ? `满${threshold}减${amount}元` : `${amount}元抵扣券`
  }

  function getSharedSummary() {
    const selected = $('#shared-reward-type').value
    if (selected === 'full_deduct') {
      return `${rewardSummary('full')} + ${rewardSummary('deduct', 'shared-deduct')}`
    }
    if (selected.endsWith('_points')) {
      const couponKind = selected.split('_')[0]
      return `${rewardSummary(couponKind)} + ${rewardSummary('points')}`
    }
    return rewardSummary(selected)
  }

  function updateRecordLabels() {
    const summaryText = getSharedSummary()
    $('#shared-preview-summary').textContent = summaryText
    $$('[data-reward-record="shared"]').forEach(el => { el.textContent = summaryText })
    $('#ov-campaign-name').textContent = $('#campaign-name').value.trim() || '邀请好友，双方得奖励'
  }

  function refreshRewardConfig() {
    const selected = $('#shared-reward-type').value
    const hasPoints = selected === 'points' || selected.endsWith('_points')
    const hasCoupon = selected !== 'points'
    const isDeductOnly = selected.startsWith('deduct')
    const hasDeductCoupon = selected === 'full_deduct'
    $('#shared-coupon-fields').classList.toggle('is-disabled', !hasCoupon)
    $('#shared-coupon-status').textContent = hasCoupon ? '启用中' : '当前模式未赠送优惠券'
    $$('#shared-coupon-fields input, #shared-coupon-fields select').forEach(el => { el.disabled = !hasCoupon })
    $('#shared-coupon-title').textContent = isDeductOnly ? '抵扣券内容（双方均得）' : '满减优惠券内容（双方均得）'
    $('label[for="shared-coupon-amount"]').textContent = isDeductOnly ? '抵扣金额（元）' : '优惠金额（元）'
    $('#shared-threshold-wrap').hidden = !hasCoupon || isDeductOnly
    $('#shared-deduct-fields').hidden = !hasDeductCoupon
    $$('#shared-deduct-fields input, #shared-deduct-fields select').forEach(el => { el.disabled = !hasDeductCoupon })
    $('#shared-points-wrap').hidden = !hasPoints
    $('#shared-reward-hint').textContent = hasDeductCoupon
      ? '两张优惠券将在好友完成登录后，同步发放给双方'
      : hasCoupon && hasPoints
      ? '优惠券与禾苗积分将在好友完成登录后，同步发放给双方'
      : hasPoints
        ? '好友完成登录后，双方账户将同步到账同等禾苗积分'
        : '好友完成登录后，双方卡包将同步到账同等优惠券'
    $('#shared-coupon-hint').textContent = hasDeductCoupon
      ? '满减券与抵扣券将分别发放到邀请人与新用户卡包'
      : hasCoupon
        ? '该优惠券将同时发放到邀请人与新用户卡包'
        : '当前模式不发放优惠券'
    updateRecordLabels()
  }

  function saveRewardSettings() {
    const sharedConfig = {
      type: $('#shared-reward-type').value,
      points: Math.max(1, Number($('#shared-points').value) || 1),
      coupon: {
        name: $('#shared-coupon-name').value.trim(),
        amount: Math.max(1, Number($('#shared-coupon-amount').value) || 1),
        threshold: Math.max(1, Number($('#shared-coupon-threshold').value) || 1),
        scope: $('#shared-coupon-scope').value,
        days: Math.max(1, Number($('#shared-coupon-days').value) || 1),
      },
      deductCoupon: {
        name: $('#shared-deduct-name').value.trim(),
        amount: Math.max(1, Number($('#shared-deduct-amount').value) || 1),
        threshold: 1,
        scope: $('#shared-deduct-scope').value,
        days: Math.max(1, Number($('#shared-deduct-days').value) || 1),
      },
    }
    const settings = {
      campaign: {
        name: $('#campaign-name').value.trim(),
        status: $('#campaign-status').value,
        start: $('#campaign-start').value,
        end: $('#campaign-end').value,
        description: $('#campaign-description').value.trim(),
      },
      shared: sharedConfig,
      inviter: sharedConfig,
      friend: sharedConfig,
    }
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    } catch {
      toast('当前浏览器环境未允许本地持久化配置')
    }
    updateRecordLabels()
  }

  function restoreRewardSettings() {
    let settings = null
    try {
      settings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null')
    } catch {
      settings = null
    }
    if (!settings) return
    if (settings.campaign) {
      for (const key of ['name', 'status', 'start', 'end', 'description']) {
        if (settings.campaign[key] !== undefined && settings.campaign[key] !== null) {
          $('#campaign-' + key).value = settings.campaign[key]
        }
      }
    }
    const saved = settings.shared || settings.inviter
    if (saved) {
      const select = $('#shared-reward-type')
      if ([...select.options].some(opt => opt.value === saved.type)) select.value = saved.type
      if (saved.points) $('#shared-points').value = saved.points
      if (saved.coupon) {
        for (const key of ['name', 'amount', 'threshold', 'scope', 'days']) {
          if (saved.coupon[key] !== undefined && saved.coupon[key] !== null) {
            $('#shared-coupon-' + key).value = saved.coupon[key]
          }
        }
      }
      if (saved.deductCoupon) {
        for (const key of ['name', 'amount', 'scope', 'days']) {
          if (saved.deductCoupon[key] !== undefined && saved.deductCoupon[key] !== null) {
            $('#shared-deduct-' + key).value = saved.deductCoupon[key]
          }
        }
      }
    }
    refreshRewardConfig()
  }

  function syncCampaignChip() {
    const status = $('#campaign-status').value
    const chip = $('#campaign-chip')
    const ovStatus = $('#ov-campaign-status')
    chip.textContent = status
    chip.classList.toggle('is-paused', status === '已暂停')
    chip.classList.toggle('is-muted', status === '未开始' || status === '已结束')
    ovStatus.textContent = status
    ovStatus.className = 'admin-state' + (status === '已暂停' ? ' admin-state--failed' : status !== '进行中' ? ' admin-state--pending' : '')
  }

  function renderOverviewPeriod(period) {
    const data = overviewDatasets[period] || overviewDatasets['7']
    $('#ov-inviters').textContent = data.inviters
    $('#ov-registered').textContent = data.registered
    $('#ov-used-coupons').textContent = data.usedCoupons
    $('#ov-used-points').textContent = `${data.usedPoints} 禾苗`
    $('#ov-row-inviters').textContent = data.inviters
    $('#ov-row-registered').textContent = data.registered
    $('#ov-row-issued').textContent = data.issued
    $('#ov-row-used-coupons').textContent = data.usedCoupons
    $('#ov-row-used-points').textContent = data.usedPoints
  }

  function postPreviewContext() {
    if (window.parent === window) return
    const activePage = $('.admin-page.active')?.id
    let view = 'admin-invite-settings'
    if (activePage === 'overview-admin-page') view = 'admin-overview'
    else if (activePage === 'users-admin-page') view = 'admin-users'
    else if ($('.admin-tab.active')?.dataset.admin === 'records') view = 'admin-invite-records'
    window.parent.postMessage({ type: 'xiaotu:preview-view', view }, '*')
  }

  function setSidePage(page) {
    const valid = page === 'overview' || page === 'users' ? page : 'invite'
    $$('[data-side]').forEach(btn => btn.classList.toggle('active', btn.dataset.side === valid))
    $$('.admin-page').forEach(node => node.classList.remove('active'))
    $('#' + valid + '-admin-page').classList.add('active')
    const crumbs = {
      overview: '运营管理 / 数据概览',
      invite: '运营管理 / 邀请有礼',
      users: '用户资产 / 用户列表',
    }
    $('#admin-breadcrumb').textContent = crumbs[valid]
    postPreviewContext()
  }

  function setInviteTab(tab) {
    const valid = tab === 'records' ? 'records' : 'settings'
    $$('[data-admin]').forEach(btn => {
      const active = btn.dataset.admin === valid
      btn.classList.toggle('active', active)
      btn.setAttribute('aria-selected', String(active))
    })
    $$('.admin-panel').forEach(panel => panel.classList.remove('active'))
    $('#' + valid + '-panel').classList.add('active')
    postPreviewContext()
  }

  function openModal(title, rows) {
    $('#admin-modal-title').textContent = title
    $('#admin-modal-body').innerHTML = rows
      .map(([k, v]) => `<div class="admin-detail-row"><span>${escapeText(k)}</span><strong>${escapeText(v)}</strong></div>`)
      .join('')
    $('#admin-modal-mask').hidden = false
  }

  function closeModal() {
    $('#admin-modal-mask').hidden = true
  }

  function filterRecords() {
    const state = $('#state-filter').value
    const query = $('#search-user').value.toLowerCase().trim()
    let visible = 0
    $$('#record-table-body tr').forEach(row => {
      const match = (state === 'all' || row.dataset.state === state) &&
        (!query || row.dataset.user.toLowerCase().includes(query))
      row.style.display = match ? '' : 'none'
      if (match) visible += 1
    })
    $('#empty-filter').hidden = visible > 0
  }

  function filterUsers() {
    const role = $('#user-role-filter').value
    const query = $('#user-search-input').value.toLowerCase().trim()
    let visible = 0
    $$('#users-table-body tr').forEach(row => {
      const match = (role === 'all' || row.dataset.role === role) &&
        (!query || row.dataset.user.toLowerCase().includes(query))
      row.style.display = match ? '' : 'none'
      if (match) visible += 1
    })
    $('#users-empty-filter').hidden = visible > 0
  }

  function validateCampaign() {
    if (!$('#campaign-name').value.trim()) {
      toast('请填写活动名称')
      $('#campaign-name').focus()
      return false
    }
    const start = $('#campaign-start').value
    const end = $('#campaign-end').value
    if (!start || !end || start > end) {
      toast('请填写正确的活动时间范围')
      $('#campaign-start').focus()
      return false
    }
    const type = $('#shared-reward-type').value
    if (type === 'points' || type.endsWith('_points')) {
      const points = Number($('#shared-points').value)
      if (!Number.isInteger(points) || points < 1) {
        toast('请填写双方赠送的禾苗积分数量')
        $('#shared-points').focus()
        return false
      }
    }
    if (type !== 'points') {
      const name = $('#shared-coupon-name').value.trim()
      const amount = Number($('#shared-coupon-amount').value)
      const threshold = Number($('#shared-coupon-threshold').value)
      const days = Number($('#shared-coupon-days').value)
      if (!name) {
        toast('请填写优惠券名称')
        $('#shared-coupon-name').focus()
        return false
      }
      if (!Number.isInteger(amount) || amount < 1) {
        toast('请填写优惠金额')
        $('#shared-coupon-amount').focus()
        return false
      }
      if (type.startsWith('full') && (!Number.isInteger(threshold) || threshold <= amount)) {
        toast('满减券使用门槛需高于优惠金额')
        $('#shared-coupon-threshold').focus()
        return false
      }
      if (!Number.isInteger(days) || days < 1) {
        toast('请填写优惠券有效天数')
        $('#shared-coupon-days').focus()
        return false
      }
    }
    if (type === 'full_deduct') {
      const name = $('#shared-deduct-name').value.trim()
      const amount = Number($('#shared-deduct-amount').value)
      const days = Number($('#shared-deduct-days').value)
      if (!name) {
        toast('请填写抵扣券名称')
        $('#shared-deduct-name').focus()
        return false
      }
      if (!Number.isInteger(amount) || amount < 1) {
        toast('请填写抵扣金额')
        $('#shared-deduct-amount').focus()
        return false
      }
      if (!Number.isInteger(days) || days < 1) {
        toast('请填写抵扣券有效天数')
        $('#shared-deduct-days').focus()
        return false
      }
    }
    return true
  }

  $('#shared-reward-type').addEventListener('change', refreshRewardConfig)
  $$('#shared-coupon-fields input, #shared-coupon-fields select, #shared-deduct-fields input, #shared-deduct-fields select, #shared-points-wrap input, #campaign-name').forEach(el => {
    el.addEventListener('input', updateRecordLabels)
    el.addEventListener('change', updateRecordLabels)
  })
  $('#campaign-status').addEventListener('change', syncCampaignChip)
  $('#overview-period').addEventListener('change', e => renderOverviewPeriod(e.target.value))
  $$('[data-side]').forEach(btn => btn.addEventListener('click', () => setSidePage(btn.dataset.side)))
  $$('[data-admin]').forEach(btn => btn.addEventListener('click', () => setInviteTab(btn.dataset.admin)))

  $('#save-draft').addEventListener('click', () => {
    saveRewardSettings()
    toast('活动草稿已保存并同步至小程序预览')
  })
  $('#publish-campaign').addEventListener('click', () => {
    if (!validateCampaign()) return
    $('#campaign-status').value = '进行中'
    syncCampaignChip()
    saveRewardSettings()
    toast('活动配置已发布，小程序端已同步最新奖励')
  })

  $('#state-filter').addEventListener('change', filterRecords)
  $('#search-user').addEventListener('input', filterRecords)
  $('#date-filter').addEventListener('change', () => toast('已切换时间范围（原型数据）'))
  $('#reset-filter').addEventListener('click', () => {
    $('#date-filter').value = 'all'
    $('#state-filter').value = 'all'
    $('#search-user').value = ''
    filterRecords()
  })

  $('#user-role-filter').addEventListener('change', filterUsers)
  $('#user-search-input').addEventListener('input', filterUsers)
  $('#user-reset-btn').addEventListener('click', () => {
    $('#user-role-filter').value = 'all'
    $('#user-search-input').value = ''
    filterUsers()
  })

  $$('[data-detail-row]').forEach(btn => btn.addEventListener('click', () => {
    const cells = $$('td', btn.closest('tr'))
    const summary = getSharedSummary() + '（已发放）'
    openModal('邀请记录详情', [
      ['邀请人 ID', cells[0].textContent],
      ['新用户 ID', cells[1].textContent],
      ['注册时间', cells[2].textContent],
      ['邀请人奖励', summary],
      ['新用户奖励', summary],
    ])
  }))

  $$('.admin-retry-btn').forEach(btn => btn.addEventListener('click', () => {
    const row = btn.closest('tr')
    const failed = row.querySelector('.admin-state--failed')
    if (failed) {
      failed.className = 'admin-state'
      failed.textContent = '已发放'
      row.dataset.state = 'success'
      btn.textContent = '查看'
      btn.classList.remove('admin-retry-btn')
      toast('补发成功，已同步更新奖励状态')
    }
  }))

  $$('[data-user-detail]').forEach(btn => btn.addEventListener('click', () => {
    const cells = $$('td', btn.closest('tr'))
    openModal('用户详情', [
      ['用户 ID', cells[0].textContent],
      ['手机号', cells[1].textContent],
      ['邀请关系', cells[2].textContent],
      ['禾苗余额', cells[3].textContent],
      ['可用优惠券', cells[4].textContent],
      ['注册时间', cells[5].textContent],
    ])
  }))

  $('#admin-modal-close').addEventListener('click', closeModal)
  $('#admin-modal-ok').addEventListener('click', closeModal)
  $('#admin-modal-mask').addEventListener('click', e => {
    if (e.target.id === 'admin-modal-mask') closeModal()
  })

  refreshRewardConfig()
  restoreRewardSettings()
  syncCampaignChip()
  updateRecordLabels()
  renderOverviewPeriod('7')

  const params = new URLSearchParams(window.location.search)
  const initialPage = params.get('page') || 'invite'
  const initialTab = params.get('tab') || 'settings'
  setSidePage(initialPage)
  if (initialPage === 'invite') setInviteTab(initialTab)
})()
