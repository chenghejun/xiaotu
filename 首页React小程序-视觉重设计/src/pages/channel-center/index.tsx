import { useEffect, useRef, useState } from 'react'
import { Button, Image, Picker, ScrollView, Text, View } from '@tarojs/components'
import Taro, { useShareAppMessage, useShareTimeline } from '@tarojs/taro'
import emptyLedger from '../../assets/channel-center/empty-ledger.png'
import huadongQr from '../../assets/channel-center/huadong-qr.jpg'
import settlementVoucher from '../../assets/channel-center/settlement-voucher.png'
import xingheQr from '../../assets/channel-center/xinghe-qr.jpg'
import yuanhangQr from '../../assets/channel-center/yuanhang-qr.jpg'
import shareCover from '../../assets/customization-dogs.jpg'
import './index.scss'

type Section = 'promotion' | 'channels' | 'flows' | 'settlement'
type FlowType = 'register' | 'recharge' | 'consume' | 'purchase'
type TimeRange = 'all' | 'today' | 'yesterday' | 'last7' | 'last30' | 'custom'
type MetricItem = { label: string; value: string; tone?: 'brand' | 'success' }
type FlowRow = { title: string; time: string; amount?: string; meta?: string; status?: string }
type FlowGroup = { name: string; level: string; count: string; tone: 'direct' | 'secondary'; rows: FlowRow[]; remaining?: string; extraRows?: FlowRow[]; emptyText?: string }

const formatDateInput = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const timeRangeOptions: { id: TimeRange; label: string }[] = [
  { id: 'all', label: '全部时间' },
  { id: 'today', label: '今天' },
  { id: 'yesterday', label: '昨天' },
  { id: 'last7', label: '近7天' },
  { id: 'last30', label: '近30天' },
  { id: 'custom', label: '自定义' },
]

const channelCode = 'HD100'
// 正式环境由后端调用微信 urllink.generate 下发当前渠道专属 URL Link
const miniProgramUrl = `https://wxaurl.cn/${channelCode}`
const sharePath = `/pages/index/index?tab=templates&channelCode=${channelCode}`
const shareTitle = '欣禾惠享｜邀请你体验专属定制'
const toZeroMetric = (item: MetricItem): MetricItem => ({
  ...item,
  value: item.value.endsWith('人') ? '0 人' : '¥0.00',
})

const getVisualLength = (value: string) =>
  Array.from(value).reduce((sum, char) => sum + (/[\u0000-\u00ff]/.test(char) ? 0.55 : 1), 0)

const metrics: MetricItem[] = [
  { label: '直属注册人数', value: '36 人' },
  { label: '充值禾苗金额', value: '¥11,818.00' },
  { label: '消费禾苗金额', value: '¥2,800.00' },
  { label: '商品购买金额', value: '¥1,200.00' },
  { label: '实际已结算', value: '¥3,200.00', tone: 'success' },
  { label: '待结算金额', value: '¥800.00', tone: 'brand' },
]

const emptyMetrics: MetricItem[] = metrics.map(toZeroMetric)

const flowEmptyMeta: Record<FlowType, { total: string; title: string; description: string }> = {
  register: {
    total: '共0人',
    title: '暂无注册流水',
    description: '好友通过你的推广分享首次进入小程序后，将在此记录注册明细',
  },
  recharge: {
    total: '共 ¥0.00',
    title: '暂无充值禾苗流水',
    description: '渠道用户完成禾苗充值后，将在此展示对应的充值记录',
  },
  consume: {
    total: '共 ¥0.00',
    title: '暂无消费禾苗流水',
    description: '用户使用禾苗体验定制消费后，将在此展示实际消耗明细',
  },
  purchase: {
    total: '共 ¥0.00',
    title: '暂无商品购买流水',
    description: '渠道用户下单购买定制商品后，将在此展示订单状态与金额',
  },
}

const subchannels: { name: string; qr: string; stats: MetricItem[] }[] = [
  {
    name: '星河推广',
    qr: xingheQr,
    stats: [
      { label: '注册人数', value: '23 人' },
      { label: '充值禾苗金额', value: '¥900.00' },
      { label: '消费禾苗金额', value: '¥800.00' },
      { label: '商品购买金额', value: '¥900.00' },
      { label: '实际已结算', value: '¥900.00', tone: 'success' },
      { label: '待结算金额', value: '¥800.00', tone: 'brand' },
    ],
  },
  {
    name: '远航推广',
    qr: yuanhangQr,
    stats: [
      { label: '注册人数', value: '12 人' },
      { label: '充值禾苗金额', value: '¥500.00' },
      { label: '消费禾苗金额', value: '¥200.00' },
      { label: '商品购买金额', value: '¥300.00' },
      { label: '实际已结算', value: '¥100.00', tone: 'success' },
      { label: '待结算金额', value: '¥400.00', tone: 'brand' },
    ],
  },
]

const zeroSubchannels = subchannels.map(channel => ({
  ...channel,
  stats: channel.stats.map(toZeroMetric),
}))

const flowTabs: { id: FlowType; label: string; total: string }[] = [
  { id: 'register', label: '注册', total: '共72人' },
  { id: 'recharge', label: '充值禾苗', total: '共 ¥800.00' },
  { id: 'consume', label: '消费禾苗', total: '共 ¥800.00' },
  { id: 'purchase', label: '商品购买', total: '共 ¥800.00' },
]

const makeFlowTime = (index: number) => {
  const day = Math.max(10, 29 - Math.floor(index / 2))
  const hour = String(18 - (index % 9)).padStart(2, '0')
  const minute = String(50 - ((index * 7) % 45)).padStart(2, '0')
  return `11-${String(day).padStart(2, '0')} ${hour}:${minute}`
}

const registerDirectExtraRows: FlowRow[] = Array.from({ length: 34 }, (_, index) => ({
  title: `U${index < 24 ? 10025 - index : 10000 - (index - 24)}`,
  time: makeFlowTime(index),
}))

const registerSecondaryExtraRows: FlowRow[] = Array.from({ length: 21 }, (_, index) => ({
  title: `U${20003 + index}`,
  time: makeFlowTime(index + 2),
}))

const rechargeAmounts = ['¥128', '¥298', '¥68', '¥598']
const rechargeDirectExtraRows: FlowRow[] = Array.from({ length: 25 }, (_, index) => ({
  title: `CZ-A${String(index < 24 ? 25 - index : 0).padStart(3, '0')}`,
  time: makeFlowTime(index),
  amount: rechargeAmounts[index % rechargeAmounts.length],
}))

const flowGroups: Record<FlowType, FlowGroup[]> = {
  register: [
    { name: '华东渠道', level: '一级直属', count: '36 人', tone: 'direct', remaining: '查看其余 34 人', rows: [
      { title: 'U10026', time: '11-30 12:55' },
      { title: 'U10001', time: '11-30 09:00' },
    ], extraRows: registerDirectExtraRows },
    { name: '星河推广', level: '二级渠道', count: '23 人', tone: 'secondary', remaining: '查看其余 21 人', rows: [
      { title: 'U20001', time: '11-30 09:00' },
      { title: 'U20002', time: '11-29 10:07' },
    ], extraRows: registerSecondaryExtraRows },
  ],
  recharge: [
    { name: '华东渠道', level: '一级直属', count: '27 笔', tone: 'direct', remaining: '查看其余 25 笔', rows: [
      { title: 'CZ-A026', time: '11-30 12:55', amount: '¥68' },
      { title: 'CZ-A001', time: '11-30 09:00', amount: '¥598' },
    ], extraRows: rechargeDirectExtraRows },
    { name: '星河推广', level: '二级渠道', count: '3 笔', tone: 'secondary', remaining: '查看其余 1 笔', rows: [
      { title: 'CZ-X1', time: '11-28 11:14', amount: '¥300' },
      { title: 'CZ-X2', time: '11-27 12:21', amount: '¥300' },
    ], extraRows: [
      { title: 'CZ-X3', time: '11-26 10:15', amount: '¥198' },
    ] },
  ],
  consume: [
    { name: '华东渠道', level: '一级直属', count: '6 笔', tone: 'direct', remaining: '查看其余 4 笔', rows: [
      { title: 'XF-A1', time: '11-30 09:00', amount: '¥500' },
      { title: 'XF-A2', time: '11-29 10:07', amount: '¥500' },
    ], extraRows: [
      { title: 'XF-A3', time: '11-28 16:40', amount: '¥300' },
      { title: 'XF-A4', time: '11-27 14:22', amount: '¥200' },
      { title: 'XF-A5', time: '11-25 11:10', amount: '¥500' },
      { title: 'XF-A6', time: '11-23 09:45', amount: '¥200' },
    ] },
    { name: '星河推广', level: '二级渠道', count: '3 笔', tone: 'secondary', remaining: '查看其余 1 笔', rows: [
      { title: 'XF-X1', time: '11-27 12:21', amount: '¥300' },
      { title: 'XF-X2', time: '11-26 13:28', amount: '¥300' },
    ], extraRows: [
      { title: 'XF-X3', time: '11-25 15:18', amount: '¥200' },
    ] },
  ],
  purchase: [
    { name: '华东渠道', level: '一级直属', count: '3 笔', tone: 'direct', remaining: '查看其余 1 笔', rows: [
      { title: '定制画框', time: '11-30 09:00', meta: '用户 U10029', amount: '¥299', status: '已支付' },
      { title: '定制画册', time: '11-29 10:07', meta: '用户 U10027', amount: '¥600', status: '已完成' },
    ], extraRows: [
      { title: '宠物定制帆布包', time: '11-28 15:20', meta: '用户 U10018', amount: '¥301', status: '已完成' },
    ] },
    { name: '星河推广', level: '二级渠道', count: '2 笔', tone: 'secondary', rows: [
      { title: '定制画册', time: '11-27 12:21', meta: '用户 U20004', amount: '¥450', status: '已完成' },
      { title: '艺术微喷装裱', time: '11-26 13:28', meta: '用户 U20005', amount: '¥450', status: '已完成' },
    ] },
  ],
}

const sectionItems: { id: Section; label: string }[] = [
  { id: 'promotion', label: '推广' },
  { id: 'channels', label: '渠道' },
  { id: 'flows', label: '流水' },
  { id: 'settlement', label: '结算' },
]

function NavIcon({ section }: { section: Section }) {
  if (section === 'promotion') return <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><path d='M7 7h10v10' /><path d='M7 17 17 7' /></svg>
  if (section === 'channels') return <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><rect x='16' y='16' width='6' height='6' rx='1' /><rect x='2' y='16' width='6' height='6' rx='1' /><rect x='9' y='2' width='6' height='6' rx='1' /><path d='M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3' /><path d='M12 12V8' /></svg>
  if (section === 'flows') return <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><path d='M2 5h20' /><path d='M6 12h12' /><path d='M9 19h6' /></svg>
  return <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><path d='M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1' /><path d='M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4' /></svg>
}

function ChannelEmptyState({
  title,
  description,
  actionLabel,
  onAction,
  compact,
}: {
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
  compact?: boolean
}) {
  return <View className={`channel-empty-card ${compact ? 'channel-empty-card--compact' : ''}`}>
    <Image className='channel-empty-icon' src={emptyLedger} mode='aspectFit' aria-hidden='true' />
    <View className='channel-empty-copy'>
      <Text className='channel-empty-title'>{title}</Text>
      <Text className='channel-empty-desc'>{description}</Text>
    </View>
    {actionLabel && onAction && <View className='channel-empty-action' onClick={onAction} role='button'><Text>{actionLabel}</Text></View>}
  </View>
}

function FlowGroupView({ group }: { group: FlowGroup }) {
  const [collapsed, setCollapsed] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const extraRows = group.extraRows || []
  const hasRows = group.rows.length > 0
  const visibleRows = expanded && extraRows.length ? [...group.rows, ...extraRows] : group.rows
  return <View className={`channel-flow-group channel-flow-group--${group.tone}`}>
    <View
      className={`channel-flow-group-heading ${hasRows ? '' : 'channel-flow-group-heading--static'}`}
      onClick={hasRows ? () => setCollapsed(value => !value) : undefined}
      role={hasRows ? 'button' : undefined}
      aria-expanded={hasRows ? !collapsed : undefined}
    >
      <View className='channel-flow-group-name'><Text className='channel-flow-group-title'>{group.name}</Text><Text className={`channel-flow-group-level channel-flow-group-level--${group.tone}`}>{group.level}</Text></View>
      <View className='channel-flow-group-side'>
        <Text className='channel-flow-group-count'>{group.count}</Text>
        {hasRows && <View className={`channel-flow-chevron ${collapsed ? '' : 'channel-flow-chevron--up'}`} aria-hidden='true'><View className='channel-flow-chevron-icon' /></View>}
      </View>
    </View>
    {!collapsed && <View className='channel-flow-rows'>
      {hasRows ? visibleRows.map((row, index) => <View className='channel-flow-row' key={`${row.title}-${index}`}>
        <View className='channel-flow-row-main'><Text>{row.title}</Text><Text>{row.amount || (row.meta ? '' : row.time)}</Text></View>
        {(row.amount || row.meta || row.status) && <View className='channel-flow-row-meta'>
          <Text>{row.meta ? `${row.meta} · ${row.time}` : row.amount ? row.time : ''}</Text>
          {row.status && <Text className={row.status === '已支付' ? 'channel-status--paid' : 'channel-status--complete'}>{row.status}</Text>}
        </View>}
      </View>) : <View className='channel-flow-empty-row'><Text>{group.emptyText || '暂无相关流水'}</Text></View>}
      {group.remaining && extraRows.length > 0 && <View className='channel-flow-more' onClick={() => setExpanded(value => !value)} role='button' aria-expanded={expanded}>
        <Text>{expanded ? '收起' : group.remaining}</Text>
        <View className={`channel-flow-chevron channel-flow-chevron--inline ${expanded ? 'channel-flow-chevron--up' : ''}`} aria-hidden='true'>
          <View className='channel-flow-chevron-icon' />
        </View>
      </View>}
    </View>}
  </View>
}

export default function ChannelCenterPage() {
  const route = Taro.getCurrentInstance().router?.params
  const previewQuery = process.env.TARO_ENV === 'h5' && typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
  const initialView = route?.view || previewQuery?.get('view')
  const initialFlow = route?.flow || previewQuery?.get('flow')
  const emptyParam = route?.empty || previewQuery?.get('empty')
  const zeroParam = route?.zero || previewQuery?.get('zero')
  const promoChannelName = (previewQuery?.get('channelName') || route?.channelName || '').trim() || '华东地区宠物生活新零售核心战略合作伙伴直属推广运营中心（总代）'
  const isEmptyState = emptyParam === '1'
  const isZeroDataState = !isEmptyState && (zeroParam === '1' || emptyParam === 'zero')
  const hasZeroValues = isEmptyState || isZeroDataState
  const [section, setSection] = useState<Section>(
    initialView === 'channels' || initialView === 'flows' || initialView === 'settlement' || initialView === 'promotion'
      ? initialView
      : hasZeroValues
        ? 'channels'
        : 'promotion',
  )
  const [flowType, setFlowType] = useState<FlowType>(initialFlow === 'recharge' || initialFlow === 'consume' || initialFlow === 'purchase' ? initialFlow : 'register')
  const [linkCopied, setLinkCopied] = useState(false)
  const [showSettlementDetail, setShowSettlementDetail] = useState(false)
  const [lightboxImage, setLightboxImage] = useState<string | null>(null)
  const [showTimeFilter, setShowTimeFilter] = useState(false)
  const [timeRange, setTimeRange] = useState<TimeRange>('all')
  const [pendingTimeRange, setPendingTimeRange] = useState<TimeRange>('all')
  const [todayDate] = useState(() => formatDateInput(new Date()))
  const [rangeStart, setRangeStart] = useState(() => formatDateInput(new Date(new Date().getFullYear(), new Date().getMonth(), 1)))
  const [rangeEnd, setRangeEnd] = useState(() => formatDateInput(new Date()))
  const [pendingRangeStart, setPendingRangeStart] = useState(rangeStart)
  const [pendingRangeEnd, setPendingRangeEnd] = useState(rangeEnd)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isWeapp = process.env.TARO_ENV === 'weapp'

  useEffect(() => () => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
  }, [])

  useShareAppMessage(() => ({
    title: shareTitle,
    path: sharePath,
    imageUrl: shareCover,
  }))

  useShareTimeline(() => ({
    title: shareTitle,
    query: `tab=templates&channelCode=${channelCode}`,
    imageUrl: shareCover,
  }))

  useEffect(() => {
    if (process.env.TARO_ENV === 'h5' && typeof window !== 'undefined' && window.parent !== window) {
      const view = isEmptyState
        ? 'channel-empty'
        : isZeroDataState
          ? 'channel-zero-data'
          : section === 'flows' ? `channel-flow-${flowType}` : `channel-${section}`
      window.parent.postMessage({ type: 'xiaotu:preview-view', view }, '*')
    }
  }, [isEmptyState, isZeroDataState, section, flowType])

  const goBack = async () => {
    try { await Taro.navigateBack() }
    catch { await Taro.redirectTo({ url: '/pages/index/index?tab=profile' }) }
  }
  const openTimeFilter = () => {
    setPendingTimeRange(timeRange)
    setPendingRangeStart(rangeStart)
    setPendingRangeEnd(rangeEnd)
    setShowTimeFilter(true)
  }
  const applyTimeFilter = () => {
    if (pendingTimeRange === 'custom' && pendingRangeStart > pendingRangeEnd) {
      Taro.showToast({ title: '开始日期不能晚于结束日期', icon: 'none' })
      return
    }
    setTimeRange(pendingTimeRange)
    setRangeStart(pendingRangeStart)
    setRangeEnd(pendingRangeEnd)
    setShowTimeFilter(false)
  }
  const closeSettlementDetail = () => {
    setLightboxImage(null)
    setShowSettlementDetail(false)
  }
  const copyText = async (data: string, successTitle: string) => {
    try {
      await Taro.setClipboardData({ data })
      Taro.showToast({ title: successTitle, icon: 'success' })
      return true
    } catch {
      Taro.showToast({ title: '复制失败，请重试', icon: 'none' })
      return false
    }
  }
  const saveImageWithAuth = async (filePath: string, successTitle: string) => {
    const settings = await Taro.getSetting()
    if (settings.authSetting?.['scope.writePhotosAlbum'] === false) {
      const modal = await Taro.showModal({
        title: '需要相册权限',
        content: '请在设置中开启“保存到相册”权限后重试',
        confirmText: '去设置',
      })
      if (!modal.confirm) return false
      const updated = await Taro.openSetting()
      if (!updated.authSetting?.['scope.writePhotosAlbum']) return false
    }
    try {
      await Taro.saveImageToPhotosAlbum({ filePath })
      Taro.showToast({ title: successTitle, icon: 'success' })
      return true
    } catch (error) {
      if (/auth deny|authorize/i.test(String((error as { errMsg?: string })?.errMsg || error))) {
        const modal = await Taro.showModal({
          title: '需要相册权限',
          content: '开启相册权限后即可保存图片',
          confirmText: '去设置',
        })
        if (modal.confirm) await Taro.openSetting()
        return false
      }
      throw error
    }
  }
  const shareFromBrowser = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: shareTitle, text: `${shareTitle} ${miniProgramUrl}`, url: miniProgramUrl })
      } else {
        await copyInvite()
      }
    } catch (error) {
      if (!/abort|cancel/i.test(String((error as { name?: string })?.name || error))) {
        Taro.showToast({ title: '暂时无法分享，请复制下方链接或下载二维码', icon: 'none' })
      }
    }
  }
  const saveQr = async (image: string, name: string) => {
    try {
      if (!isWeapp && typeof document !== 'undefined') {
        const link = document.createElement('a')
        link.href = image
        link.download = `${name}-小程序码.jpg`
        document.body.appendChild(link)
        link.click()
        link.remove()
        Taro.showToast({ title: '已下载小程序二维码', icon: 'success' })
        return
      }
      const info = await Taro.getImageInfo({ src: image })
      await saveImageWithAuth(info.path, '小程序码已保存')
    } catch {
      Taro.showToast({ title: '保存失败，请检查相册权限', icon: 'none' })
    }
  }
  const copyInvite = async () => {
    const ok = await copyText(miniProgramUrl, '已复制小程序推广链接')
    if (!ok) return
    setLinkCopied(true)
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    copyTimerRef.current = setTimeout(() => setLinkCopied(false), 2000)
  }

  const visibleMetrics = hasZeroValues ? emptyMetrics : metrics
  const visibleSubchannels = isZeroDataState ? zeroSubchannels : subchannels
  const isLongPromoChannel = getVisualLength(promoChannelName) > 10
  const renderPromotion = () => <View className='channel-promotion'>
    {isLongPromoChannel ? <View className='channel-heading channel-heading--stacked'>
      <View className='channel-heading-top'>
        <Text className='channel-heading-title'>我的推广</Text>
        <Text className='channel-identity-level channel-identity-level--pill'>一级渠道</Text>
      </View>
      <View className='channel-identity-strip' aria-label={`一级渠道 ${promoChannelName}`}>
        <View className='channel-identity-accent' />
        <Text className='channel-identity-strip-text'>{promoChannelName}</Text>
      </View>
    </View> : <View className='channel-heading'>
      <Text className='channel-heading-title'>我的推广</Text>
      <View className='channel-identity-pill' aria-label={`一级渠道 ${promoChannelName}`}>
        <Text className='channel-identity-level'>一级渠道</Text>
        <Text className='channel-identity-name'>{promoChannelName}</Text>
      </View>
    </View>}
    <View className='channel-metrics'>
      {visibleMetrics.map(item => <View className={`channel-metric ${item.tone ? `channel-metric--${item.tone}` : ''}`} key={item.label}>
        <View className='channel-metric-head'>
          {item.tone && <View className={`channel-metric-dot channel-metric-dot--${item.tone}`} />}
          <Text className='channel-metric-label'>{item.label}</Text>
        </View>
        <Text className={`channel-metric-value ${item.tone ? `channel-metric-value--${item.tone}` : ''} ${hasZeroValues ? 'channel-metric-value--empty' : ''}`}>{item.value}</Text>
      </View>)}
    </View>
    <Text className='channel-explain'>充值禾苗真实消费后才进入结算。商品订单完成后计入结算。</Text>
    {hasZeroValues && <ChannelEmptyState
      compact
      title='暂无推广业绩数据'
      description={isZeroDataState
        ? '当前渠道已生效，分享小程序后将实时统计注册与消费归属'
        : '通过下方任意方式分享小程序后，系统将自动统计注册与消费归属'}
    />}
    <View className='channel-promo-info'>
      <Text className='channel-section-title'>推广信息</Text>
      <View className='channel-promo-divider' />
      {isWeapp
        ? <Button className='channel-primary-button' openType='share'>分享小程序给好友</Button>
        : <View className='channel-primary-button' onClick={shareFromBrowser} role='button'>分享小程序给好友</View>}
      <View className='channel-qr-line'>
        <View className='channel-qr-thumb' onClick={() => setLightboxImage(huadongQr)} role='button' aria-label='放大查看小程序二维码'>
          <Image className='channel-qr-image' src={huadongQr} mode='aspectFit' showMenuByLongpress />
        </View>
        <View className='channel-qr-copy'>
          <Text className='channel-qr-title'>小程序二维码</Text>
          <Text className='channel-qr-hint'>专属渠道小程序码，长按识别或下载</Text>
          <View className='channel-outline-button' onClick={() => saveQr(huadongQr, '华东渠道')} role='button' aria-label='下载小程序二维码'>下载</View>
        </View>
      </View>
      <View className='channel-link-box'>
        <View className='channel-link-main'>
          <svg className='channel-link-icon' viewBox='0 0 20 20' fill='none' stroke='currentColor' strokeWidth='1.6' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
            <path d='M8.5 11.5a4.2 4.2 0 0 0 5.9 0l2.1-2.1a4.2 4.2 0 0 0-5.9-5.9L9.4 4.7' />
            <path d='M11.5 8.5a4.2 4.2 0 0 0-5.9 0l-2.1 2.1a4.2 4.2 0 0 0 5.9 5.9l1.2-1.2' />
          </svg>
          <Text className='channel-link-text' selectable>{miniProgramUrl}</Text>
        </View>
        <View className={`channel-link-copy ${linkCopied ? 'channel-link-copy--done' : ''}`} onClick={copyInvite} role='button'>
          <Text>{linkCopied ? '已复制 ✓' : '复制链接'}</Text>
        </View>
      </View>
    </View>
  </View>

  const renderChannels = () => <View className='channel-channels'>
    <View className='channel-heading'>
      <Text className='channel-heading-title'>下级渠道管理</Text>
      <View
        className={`channel-identity-pill ${isEmptyState ? 'channel-identity-pill--muted' : ''}`}
        aria-label={isEmptyState ? '0 个二级渠道' : '2 个二级渠道'}
      >
        <Text className='channel-identity-level'>{isEmptyState ? '0 个' : '2 个'}</Text>
        <Text className='channel-identity-name'>二级渠道</Text>
      </View>
    </View>
    {isEmptyState ? <ChannelEmptyState
      title='暂无下级渠道'
      description='当前尚未绑定二级渠道，开通后可在此查看渠道业绩并下载渠道码'
      actionLabel='去分享推广'
      onAction={() => setSection('promotion')}
    /> : <>
      {isZeroDataState && <View className='channel-zero-notice'>
        <View className='channel-zero-notice-dot' />
        <Text className='channel-zero-notice-text'>已开通 {visibleSubchannels.length} 个二级渠道，当前暂未产生推广与结算数据</Text>
      </View>}
      {visibleSubchannels.map(item => <View className='channel-sub-card' key={item.name}>
        <View className='channel-sub-head'>
          <View className='channel-sub-meta'><Text className='channel-sub-name'>{item.name}</Text><Text className='channel-sub-parent'>上级 华东渠道</Text></View>
          <View className='channel-sub-save' onClick={() => saveQr(item.qr, item.name)} role='button'>下载小程序二维码</View>
        </View>
        <View className='channel-sub-stats'>{item.stats.map((stat, index) => {
          const tone = stat.tone || ''
          const isOddLast = item.stats.length % 2 === 1 && index === item.stats.length - 1
          return <View className={`channel-sub-stat ${tone ? `channel-sub-stat--${tone}` : ''} ${isOddLast ? 'channel-sub-stat--full' : ''}`} key={stat.label}><Text className='channel-sub-stat-label'>{stat.label}</Text><Text className={`channel-sub-stat-value ${isZeroDataState ? 'channel-sub-stat-value--empty' : ''}`}>{stat.value}</Text></View>
        })}</View>
      </View>)}
    </>}
  </View>

  const activeFlow = flowTabs.find(item => item.id === flowType) || flowTabs[0]
  const emptyFlow = flowEmptyMeta[flowType]
  const zeroFlowCount = flowType === 'register' ? '0 人' : '0 笔'
  const zeroFlowGroups: FlowGroup[] = [
    { name: '华东渠道', level: '一级直属', count: zeroFlowCount, tone: 'direct', rows: [], emptyText: emptyFlow.title },
    ...subchannels.map(item => ({ name: item.name, level: '二级渠道', count: zeroFlowCount, tone: 'secondary' as const, rows: [], emptyText: emptyFlow.title })),
  ]
  const selectedTimeRange = timeRangeOptions.find(item => item.id === timeRange)?.label || '全部时间'
  const timeRangeText = timeRange === 'custom' ? `${rangeStart.slice(5).replace('-', '/')} - ${rangeEnd.slice(5).replace('-', '/')}` : selectedTimeRange
  const renderFlows = () => <View className='channel-flows'>
    <View className='channel-flow-tabs' role='tablist' aria-label='流水类型'>
      {flowTabs.map(item => <View className={`channel-flow-tab ${flowType === item.id ? 'channel-flow-tab--active' : ''}`} key={item.id} onClick={() => setFlowType(item.id)} role='tab' aria-selected={flowType === item.id}><Text>{item.label}</Text></View>)}
    </View>
    <View className='channel-flow-toolbar'>
      <View className='channel-flow-total'>
        <Text className='channel-flow-total-value'>{hasZeroValues ? emptyFlow.total : activeFlow.total}</Text>
      </View>
      <View className='channel-time-filter-button' onClick={openTimeFilter} role='button' aria-label='时间筛选'>
        <svg viewBox='0 0 20 20' fill='none' stroke='currentColor' strokeWidth='1.6' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><rect x='3' y='5' width='14' height='12' rx='2' /><path d='M6.5 3v4M13.5 3v4M3 8.5h14' /></svg>
        <Text>{timeRangeText}</Text>
        <View className='channel-flow-chevron channel-flow-chevron--filter' aria-hidden='true'><View className='channel-flow-chevron-icon' /></View>
      </View>
    </View>
    <View className='channel-flow-groups' key={flowType}>
      {isEmptyState ? <ChannelEmptyState
        title={emptyFlow.title}
        description={emptyFlow.description}
        actionLabel='去分享推广'
        onAction={() => setSection('promotion')}
      /> : (isZeroDataState ? zeroFlowGroups : flowGroups[flowType]).map(group => <FlowGroupView key={group.name} group={group} />)}
    </View>
  </View>

  const renderSettlement = () => <View className='channel-settlement'>
    <Text className='channel-heading-title'>结算记录</Text>
    <View className='channel-settlement-overview'>
      <Text className='channel-settlement-overview-label'>待结算金额</Text>
      <Text className={`channel-settlement-overview-value ${hasZeroValues ? 'channel-settlement-overview-value--empty' : ''}`}>{hasZeroValues ? '¥0.00' : '¥2,000.00'}</Text>
      <View className='channel-settlement-line' />
      <View className='channel-settlement-facts'><View><Text>已结算金额</Text><Text>{hasZeroValues ? '¥0.00' : '¥4,200.00'}</Text></View><View><Text>结算记录</Text><Text>{hasZeroValues ? '0 笔' : '3 笔'}</Text></View></View>
    </View>
    <Text className='channel-settlement-note'>禾苗充值后未消费的部分不计入待结算。商品订单完成后计入。</Text>
    <View className='channel-settlement-section-head'><Text>结算明细</Text><Text>{hasZeroValues ? '0 笔' : '3 笔'}</Text></View>
    {hasZeroValues ? <ChannelEmptyState
      title='暂无结算明细'
      description={isZeroDataState
        ? '当前渠道暂未产生可结算收益，完成消费与线下打款后将在此展示明细与凭证'
        : '待渠道产生可结算收益并完成线下打款后，将在此展示结算记录与凭证'}
    /> : <View className='channel-settlement-record'>
      <Text className='channel-settlement-record-title'>华东渠道</Text>
      <View className='channel-settlement-amount'><Text>线下实际付款</Text><Text>¥3,200.00</Text></View>
      <View className='channel-settlement-record-foot'>
        <Text>2026-11-29 · 银行转账</Text>
        <View className='channel-settlement-detail-trigger' onClick={() => setShowSettlementDetail(true)} role='button'>
          <Text>详情 ›</Text>
        </View>
      </View>
    </View>}
  </View>

  return <View className={`channel-page ${process.env.TARO_ENV === 'weapp' ? 'channel-page--weapp' : ''}`}>
    {process.env.TARO_ENV !== 'weapp' && <View className='channel-status'><Text>10:00</Text><View className='channel-status-symbols'><View className='channel-signal'><View /><View /><View /><View /></View><View className='channel-wifi' /><View className='channel-battery'><View /></View></View></View>}
    <View className='channel-header'><View className='channel-back' onClick={goBack} role='button' aria-label='返回'><View /></View><Text>渠道中心</Text>{process.env.TARO_ENV !== 'weapp' && <View className='channel-capsule'><View className='channel-capsule-dots'><View /><View /><View /></View><View className='channel-capsule-rule' /><View className='channel-capsule-target'><View /></View></View>}</View>
    <ScrollView className='channel-content' scrollY key={section}>
      {section === 'promotion' && renderPromotion()}
      {section === 'channels' && renderChannels()}
      {section === 'flows' && renderFlows()}
      {section === 'settlement' && renderSettlement()}
    </ScrollView>
    <View className='channel-bottom-nav' role='tablist' aria-label='渠道中心导航'>
      {sectionItems.map(item => <View className={`channel-nav-item ${section === item.id ? 'channel-nav-item--active' : ''}`} key={item.id} onClick={() => setSection(item.id)} role='tab' aria-selected={section === item.id}><NavIcon section={item.id} /><Text>{item.label}</Text></View>)}
      {process.env.TARO_ENV !== 'weapp' && <View className='channel-safe-bar' />}
    </View>
    {showTimeFilter && <View className='channel-time-filter-mask' onClick={() => setShowTimeFilter(false)}>
      <View className='channel-time-filter-sheet' onClick={event => event.stopPropagation()}>
        <View className='channel-time-filter-heading'><Text>时间筛选</Text><View onClick={() => setShowTimeFilter(false)} role='button' aria-label='关闭'>×</View></View>
        <Text className='channel-time-filter-caption'>选择要查看的流水时间</Text>
        <View className='channel-time-filter-options'>
          {timeRangeOptions.map(option => <View className={`channel-time-filter-option ${pendingTimeRange === option.id ? 'channel-time-filter-option--active' : ''}`} key={option.id} onClick={() => setPendingTimeRange(option.id)} role='button' aria-pressed={pendingTimeRange === option.id}>
            <Text>{option.label}</Text>
          </View>)}
        </View>
        {pendingTimeRange === 'custom' && <View className='channel-date-range'>
          <View className='channel-date-field'><Text>开始日期</Text><Picker mode='date' value={pendingRangeStart} start='2000-01-01' end={todayDate} onChange={event => setPendingRangeStart(event.detail.value)}><View className='channel-date-picker'>{pendingRangeStart.replace(/-/g, '/')} <Text>⌄</Text></View></Picker></View>
          <Text className='channel-date-range-separator'>至</Text>
          <View className='channel-date-field'><Text>结束日期</Text><Picker mode='date' value={pendingRangeEnd} start='2000-01-01' end={todayDate} onChange={event => setPendingRangeEnd(event.detail.value)}><View className='channel-date-picker'>{pendingRangeEnd.replace(/-/g, '/')} <Text>⌄</Text></View></Picker></View>
        </View>}
        <View className='channel-time-filter-actions'>
          <View className='channel-time-filter-cancel' onClick={() => setShowTimeFilter(false)} role='button'>取消</View>
          <View className='channel-time-filter-apply' onClick={applyTimeFilter} role='button'>确定</View>
        </View>
      </View>
    </View>}
    {showSettlementDetail && <View className='channel-settlement-detail-mask' onClick={closeSettlementDetail}>
      <View className='channel-settlement-detail-sheet' onClick={event => event.stopPropagation()}>
        <View className='channel-settlement-detail-heading'>
          <Text>结算详情</Text>
          <View className='channel-settlement-detail-close' onClick={closeSettlementDetail} role='button' aria-label='关闭'>×</View>
        </View>
        <View className='channel-settlement-detail-hero'>
          <Text className='channel-settlement-detail-hero-label'>结算金额</Text>
          <View className='channel-settlement-detail-hero-value'>
            <Text className='channel-settlement-detail-currency'>¥</Text>
            <Text className='channel-settlement-detail-figure'>8293.00</Text>
          </View>
        </View>
        <View className='channel-settlement-detail-rows'>
          <View className='channel-settlement-detail-row'>
            <Text className='channel-settlement-detail-label'>结算日期</Text>
            <Text className='channel-settlement-detail-value channel-settlement-detail-value--numeric'>2012-12-12 12:12:12</Text>
          </View>
          <View className='channel-settlement-detail-row'>
            <Text className='channel-settlement-detail-label'>结算方式</Text>
            <Text className='channel-settlement-detail-value'>银行转账</Text>
          </View>
        </View>
        <View className='channel-settlement-detail-block'>
          <Text className='channel-settlement-detail-label'>结算凭证</Text>
          <View className='channel-settlement-detail-voucher' onClick={() => setLightboxImage(settlementVoucher)} role='button' aria-label='查看结算凭证大图'>
            <Image className='channel-settlement-detail-voucher-img' src={settlementVoucher} mode='aspectFill' />
            <View className='channel-settlement-detail-voucher-zoom' aria-hidden='true'>
              <View className='channel-voucher-lens' />
              <View className='channel-voucher-handle' />
            </View>
          </View>
        </View>
        <View className='channel-settlement-detail-remark'>
          <Text className='channel-settlement-detail-label'>备注说明</Text>
          <Text className='channel-settlement-detail-remark-text'>这里是备注说明这里是备注说明这里是备注</Text>
        </View>
      </View>
    </View>}
    {lightboxImage && <View className='channel-voucher-lightbox' onClick={() => setLightboxImage(null)} role='button' aria-label='关闭大图预览'>
      <Image className='channel-voucher-lightbox-img' src={lightboxImage} mode='aspectFit' showMenuByLongpress />
    </View>}
  </View>
}
