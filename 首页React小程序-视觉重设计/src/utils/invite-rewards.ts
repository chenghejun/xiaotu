import Taro from '@tarojs/taro'

export const REWARD_SETTINGS_KEY = 'xinhe-invite-reward-settings-v3'
export const FRIEND_CLAIMED_KEY = 'xinhe-invite-friend-claimed-v1'

export type CampaignStatus = '未开始' | '进行中' | '已暂停' | '已结束'
export type RewardType = 'full' | 'deduct' | 'full_deduct' | 'points' | 'full_points' | 'deduct_points'
export type RewardKind = 'full' | 'deduct' | 'points'

export interface CouponConfig {
  name: string
  amount: number
  threshold: number
  scope: string
  days: number
}

export interface RoleRewardConfig {
  type: RewardType
  points: number
  coupon: CouponConfig
  deductCoupon: CouponConfig
}

export interface CampaignSettings {
  name: string
  status: CampaignStatus
  start: string
  end: string
  description: string
}

export interface InviteSettings {
  campaign: CampaignSettings
  inviter: RoleRewardConfig
  friend: RoleRewardConfig
}

export interface FormattedReward {
  kind: RewardKind
  label: string
  amount: string
  unit: string
  note: string
  summary: string
}

export interface WalletCouponItem {
  id: string
  kind: RewardKind
  typeLabel: string
  label: string
  amount: string
  unit: string
  thresholdTag: string
  note: string
  source?: string
  scope?: string
  validity?: string
  used?: boolean
}

const defaultDeductCoupon: CouponConfig = {
  name: '定制抵扣券',
  amount: 20,
  threshold: 1,
  scope: '定制商品',
  days: 14,
}

export const defaultInviteSettings: InviteSettings = {
  campaign: {
    name: '邀请好友，双方得奖励',
    status: '进行中',
    start: '2026-12-01',
    end: '2027-01-31',
    description: '好友完成登录后，邀请人与新用户双方均获得相同奖励（支持优惠券、禾苗积分或组合发放）',
  },
  inviter: {
    type: 'full_points',
    points: 100,
    coupon: {
      name: '满减券',
      amount: 10,
      threshold: 99,
      scope: '定制商品',
      days: 7,
    },
    deductCoupon: { ...defaultDeductCoupon },
  },
  friend: {
    type: 'full_points',
    points: 100,
    coupon: {
      name: '满减券',
      amount: 10,
      threshold: 99,
      scope: '定制商品',
      days: 7,
    },
    deductCoupon: { ...defaultDeductCoupon },
  },
}

const VALID_TYPES: RewardType[] = ['full', 'deduct', 'full_deduct', 'points', 'full_points', 'deduct_points']
const VALID_STATUSES: CampaignStatus[] = ['未开始', '进行中', '已暂停', '已结束']

function readStorageRaw(key: string): unknown {
  try {
    if (process.env.TARO_ENV === 'h5' && typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(key)
      return raw ? JSON.parse(raw) : null
    }
    const value = Taro.getStorageSync(key)
    if (!value) return null
    return typeof value === 'string' ? JSON.parse(value) : value
  } catch {
    return null
  }
}

function writeStorageRaw(key: string, value: unknown): void {
  try {
    const serialized = JSON.stringify(value)
    if (process.env.TARO_ENV === 'h5' && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, serialized)
      return
    }
    Taro.setStorageSync(key, serialized)
  } catch {
    // Ignore storage write errors in restricted browser/miniapp contexts.
  }
}

function normalizePositiveInt(value: unknown, fallback: number): number {
  const num = Number(value)
  return Number.isFinite(num) && num >= 1 ? Math.round(num) : fallback
}

function mergeCouponConfig(raw: unknown, fallback: CouponConfig): CouponConfig {
  const rawCoupon = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
  const name = typeof rawCoupon.name === 'string' && rawCoupon.name.trim() ? rawCoupon.name.trim() : fallback.name
  const scope = typeof rawCoupon.scope === 'string' && rawCoupon.scope.trim() ? rawCoupon.scope.trim() : fallback.scope
  return {
    name,
    amount: normalizePositiveInt(rawCoupon.amount, fallback.amount),
    threshold: normalizePositiveInt(rawCoupon.threshold, fallback.threshold),
    scope,
    days: normalizePositiveInt(rawCoupon.days, fallback.days),
  }
}

function mergeRoleConfig(raw: unknown, fallback: RoleRewardConfig): RoleRewardConfig {
  if (!raw || typeof raw !== 'object') return fallback
  const item = raw as Record<string, unknown>
  const type = VALID_TYPES.includes(item.type as RewardType) ? (item.type as RewardType) : fallback.type
  return {
    type,
    points: normalizePositiveInt(item.points, fallback.points),
    coupon: mergeCouponConfig(item.coupon, fallback.coupon),
    deductCoupon: mergeCouponConfig(item.deductCoupon, fallback.deductCoupon),
  }
}

export function loadInviteSettings(): InviteSettings {
  const raw = readStorageRaw(REWARD_SETTINGS_KEY)
  if (!raw || typeof raw !== 'object') return defaultInviteSettings
  const record = raw as Record<string, unknown>
  const rawCampaign = record.campaign && typeof record.campaign === 'object' ? (record.campaign as Record<string, unknown>) : {}
  const status = VALID_STATUSES.includes(rawCampaign.status as CampaignStatus)
    ? (rawCampaign.status as CampaignStatus)
    : defaultInviteSettings.campaign.status
  const sharedSource = record.shared ?? record.inviter
  const inviter = mergeRoleConfig(sharedSource, defaultInviteSettings.inviter)
  const friend = mergeRoleConfig(record.shared ?? record.friend, inviter)
  return {
    campaign: {
      name: typeof rawCampaign.name === 'string' && rawCampaign.name.trim() ? rawCampaign.name.trim() : defaultInviteSettings.campaign.name,
      status,
      start: typeof rawCampaign.start === 'string' && rawCampaign.start ? rawCampaign.start : defaultInviteSettings.campaign.start,
      end: typeof rawCampaign.end === 'string' && rawCampaign.end ? rawCampaign.end : defaultInviteSettings.campaign.end,
      description: typeof rawCampaign.description === 'string' && rawCampaign.description.trim()
        ? rawCampaign.description.trim()
        : defaultInviteSettings.campaign.description,
    },
    inviter,
    friend,
  }
}

export function saveInviteSettings(settings: InviteSettings): void {
  writeStorageRaw(REWARD_SETTINGS_KEY, settings)
}

export function loadFriendClaimed(): boolean {
  return readStorageRaw(FRIEND_CLAIMED_KEY) === true
}

export function saveFriendClaimed(claimed: boolean): void {
  writeStorageRaw(FRIEND_CLAIMED_KEY, claimed)
}

function buildSingleReward(config: RoleRewardConfig, kind: RewardKind): FormattedReward {
  if (kind === 'points') {
    const amount = String(config.points)
    return {
      kind: 'points',
      label: '禾苗积分',
      amount,
      unit: '禾苗',
      note: '平台积分 · 完成注册各自到账',
      summary: `${amount}禾苗积分`,
    }
  }
  const coupon = kind === 'deduct' && config.type === 'full_deduct' ? config.deductCoupon : config.coupon
  const { name, amount, threshold, scope, days } = coupon
  const rule = kind === 'full' ? `满${threshold}元可用` : '无门槛抵扣'
  const summary = kind === 'full' ? `满${threshold}减${amount}元` : `${amount}元抵扣券`
  return {
    kind,
    label: name || (kind === 'deduct' ? '抵扣券' : '满减优惠券'),
    amount: String(amount),
    unit: '元',
    note: `${rule} · ${scope} · ${days}天有效`,
    summary,
  }
}

export function resolveRoleRewards(config: RoleRewardConfig): FormattedReward[] {
  if (config.type === 'full_deduct') {
    return [buildSingleReward(config, 'full'), buildSingleReward(config, 'deduct')]
  }
  if (config.type.endsWith('_points')) {
    const couponKind = config.type.split('_')[0] as 'full' | 'deduct'
    return [buildSingleReward(config, couponKind), buildSingleReward(config, 'points')]
  }
  return [buildSingleReward(config, config.type as RewardKind)]
}

export function formatExpiryTime(days: number): string {
  const date = new Date(Date.now() + Math.max(1, days) * 86400000)
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `有效期至 ${yyyy}-${mm}-${dd}`
}

const rewardTypeLabelMap: Record<RewardKind, string> = {
  points: '禾苗',
  full: '满减券',
  deduct: '抵扣券',
}

const sampleAvailableByKind: Record<RewardKind, WalletCouponItem> = {
  points: {
    id: 'sample-points',
    kind: 'points',
    typeLabel: '禾苗',
    label: '新人禾苗积分',
    amount: '100',
    unit: '禾苗',
    thresholdTag: '平台积分',
    note: '平台积分 · AI 生成与定制消费可用',
    source: '新人礼',
    scope: 'AI 生成 / 定制抵扣',
    validity: formatExpiryTime(365),
  },
  full: {
    id: 'sample-full',
    kind: 'full',
    typeLabel: '满减券',
    label: '新人满减券',
    amount: '10',
    unit: '元',
    thresholdTag: '满99可用',
    note: '满99元可用 · 定制商品 · 7天有效',
    source: '新人礼',
    scope: '定制商品通用',
    validity: formatExpiryTime(7),
  },
  deduct: {
    id: 'sample-deduct',
    kind: 'deduct',
    typeLabel: '抵扣券',
    label: '定制抵扣券',
    amount: '20',
    unit: '元',
    thresholdTag: '无门槛',
    note: '无门槛抵扣 · 定制商品 · 14天有效',
    source: '平台好礼',
    scope: '定制商品直抵',
    validity: formatExpiryTime(14),
  },
}

const sampleUsedCoupons: WalletCouponItem[] = [
  {
    id: 'sample-used-full',
    kind: 'full',
    typeLabel: '满减券',
    label: '满减体验券',
    amount: '30',
    unit: '元',
    thresholdTag: '满199可用',
    note: '满199元可用 · 全场商品 · 已使用',
    source: '活动赠券',
    scope: '全场商品通用',
    validity: '使用于 2026-12-12',
    used: true,
  },
  {
    id: 'sample-used-deduct',
    kind: 'deduct',
    typeLabel: '抵扣券',
    label: '专属抵扣券',
    amount: '15',
    unit: '元',
    thresholdTag: '无门槛',
    note: '无门槛抵扣 · 定制商品 · 已使用',
    source: '会员礼券',
    scope: '定制商品直抵',
    validity: '使用于 2026-12-08',
    used: true,
  },
]

const kindSortOrder: Record<RewardKind, number> = {
  points: 0,
  full: 1,
  deduct: 2,
}

export function getWalletCoupons(
  settings: InviteSettings,
  target: 'profile' | 'friend',
  tab: 'available' | 'used',
  friendClaimed: boolean,
): WalletCouponItem[] {
  if (tab === 'used') return target === 'profile' ? sampleUsedCoupons : []
  const role = target === 'profile' ? settings.inviter : settings.friend
  const liveItems: WalletCouponItem[] = resolveRoleRewards(role)
    .filter(item => item.kind !== 'points')
    .map((item, index) => {
      const coupon = role.type === 'full_deduct' && item.kind === 'deduct' ? role.deductCoupon : role.coupon
      return {
        id: `${target}-${item.kind}-${index}`,
        kind: item.kind,
        typeLabel: rewardTypeLabelMap[item.kind],
        label: item.label,
        amount: item.amount,
        unit: item.unit,
        thresholdTag: item.kind === 'deduct' ? '无门槛' : `满${coupon.threshold}可用`,
        note: item.note,
        source: target === 'profile' ? '邀友奖励' : '新人专享',
        scope: `${coupon.scope}通用`,
        validity: formatExpiryTime(coupon.days),
      }
    })
  if (target === 'friend') return friendClaimed ? liveItems : []
  const presentKinds = new Set(liveItems.map(item => item.kind))
  const fallbackSamples = (['full', 'deduct'] as RewardKind[])
    .filter(kind => !presentKinds.has(kind))
    .map(kind => sampleAvailableByKind[kind])
  return [...liveItems, ...fallbackSamples].sort((a, b) => kindSortOrder[a.kind] - kindSortOrder[b.kind])
}
