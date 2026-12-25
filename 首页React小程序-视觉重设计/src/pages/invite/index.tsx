import { useEffect, useState } from 'react'
import { Button, Image, Text, View } from '@tarojs/components'
import Taro, { useDidShow, useShareAppMessage } from '@tarojs/taro'
import CustomizationShell from '../../components/CustomizationShell'
import heroGiftImage from '../../assets/invite/hero-gift.jpg'
import {
  defaultInviteSettings,
  FormattedReward,
  loadFriendClaimed,
  loadInviteSettings,
  resolveRoleRewards,
  RoleRewardConfig,
  saveFriendClaimed,
} from '../../utils/invite-rewards'
import './index.scss'

type InviteStep = 'promotion' | 'received' | 'claimed'

interface InviteRecord {
  id: string
  name: string
  date: string
  pending?: boolean
}

const initialRecords: InviteRecord[] = [
  { id: 'xiaohe', name: '好友小禾', date: '12月10日 14:20 注册' },
  { id: 'xiaolin', name: '好友小林', date: '12月09日 10:35 注册' },
  { id: 'xiaozhou', name: '好友小周', date: '等待好友注册', pending: true },
]

const wechatFriends = [
  { id: 'xiaohe', name: '好友小禾', initial: '禾' },
  { id: 'xiaolin', name: '好友小林', initial: '林' },
  { id: 'xiaozhou', name: '好友小周', initial: '周' },
  { id: 'catgroup', name: '猫友交流群（12）', initial: '群' },
]

const stepMeta: Record<InviteStep, { title: string; navTitle: string; previewId: string }> = {
  promotion: { title: '邀请有礼', navTitle: '邀请有礼', previewId: 'invite-home' },
  received: { title: '好友邀请', navTitle: '好友邀请', previewId: 'invite-received' },
  claimed: { title: '领取成功', navTitle: '领取成功', previewId: 'invite-claimed' },
}

export default function InvitePage() {
  const params = Taro.getCurrentInstance().router?.params
  const previewQuery = process.env.TARO_ENV === 'h5' && typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
  const initialParam = params?.view || previewQuery?.get('view')
  const initialStep: InviteStep =
    initialParam === 'received' || initialParam === 'claimed'
      ? initialParam
      : 'promotion'

  const [step, setStep] = useState<InviteStep>(initialStep)
  const [stack, setStack] = useState<InviteStep[]>([])
  const [settings, setSettings] = useState(() => defaultInviteSettings)
  const [friendClaimed, setFriendClaimed] = useState(false)
  const [rulesOpen, setRulesOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)

  const syncSettings = () => {
    setSettings(loadInviteSettings())
    setFriendClaimed(loadFriendClaimed())
  }

  useEffect(syncSettings, [])
  useDidShow(syncSettings)

  const currentMeta = stepMeta[step]
  useEffect(() => {
    if (process.env.TARO_ENV === 'h5' && typeof window !== 'undefined' && window.parent !== window) {
      window.parent.postMessage({ type: 'xiaotu:preview-view', view: currentMeta.previewId }, '*')
    }
  }, [currentMeta.previewId])

  useShareAppMessage(() => ({
    title: settings.campaign.name || '邀请好友，双方得奖励',
    path: '/pages/invite/index?view=received',
  }))

  const inviterRewards = resolveRoleRewards(settings.inviter)
  const friendRewards = resolveRoleRewards(settings.friend)
  const friendHasPoints = friendRewards.some(item => item.kind === 'points')

  const records = initialRecords.map(item => (
    item.pending && friendClaimed
      ? { ...item, date: '刚刚完成注册', pending: false }
      : item
  ))
  const completedRecords = records.filter(item => !item.pending)

  const navigateStep = (next: InviteStep, push = true) => {
    if (push && next !== step) setStack(prev => [...prev, step])
    setStep(next)
  }

  const handleBack = async () => {
    if (stack.length > 0) {
      const prev = stack[stack.length - 1]
      setStack(list => list.slice(0, -1))
      setStep(prev)
      return
    }
    try {
      await Taro.navigateBack()
    } catch {
      await Taro.redirectTo({ url: '/pages/index/index?tab=profile' })
    }
  }

  const shareButtonProps = process.env.TARO_ENV === 'weapp'
    ? { openType: 'share' as const }
    : { onClick: () => setShareOpen(true) }

  const sendToWechatFriend = (friendName: string) => {
    setShareOpen(false)
    navigateStep('received')
    Taro.showToast({ title: `已发送给「${friendName}」`, icon: 'none' })
  }

  const claimFriendReward = () => {
    setFriendClaimed(true)
    saveFriendClaimed(true)
    navigateStep('claimed')
  }

  const renderVoucherTicket = (
    primary: FormattedReward,
    roleBadge: string,
    threshold: number,
    options?: {
      layer?: 'back' | 'front'
      extra?: FormattedReward | null
      key?: string
      badgeRight?: boolean
      noteOverride?: string
    },
  ) => {
    const extra = options?.extra ?? null
    const isPointsOnly = !extra && primary.kind === 'points'
    const isDeduct = !isPointsOnly && primary.kind === 'deduct'
    const stubTag = isPointsOnly
      ? '平台积分'
      : isDeduct
        ? '无门槛'
        : `满${threshold}可用`
    const kindClass = isPointsOnly
      ? 'invite-voucher--points'
      : isDeduct
        ? 'invite-voucher--deduct'
        : ''
    const layerClass = options?.layer ? `invite-voucher--${options.layer}` : ''

    return (
      <View key={options?.key} className={`invite-voucher ${layerClass} ${kindClass}`}>
        <View className='invite-voucher-stub'>
          <View className='invite-voucher-val-row'>
            {!isPointsOnly && <Text className='invite-voucher-currency'>¥</Text>}
            <Text className='invite-voucher-amount'>{primary.amount}</Text>
            {isPointsOnly && <Text className='invite-voucher-unit'>{primary.unit}</Text>}
          </View>
          <Text className='invite-voucher-tag'>{stubTag}</Text>
        </View>
        <View className='invite-voucher-body'>
          <View className={`invite-voucher-head ${options?.badgeRight ? 'invite-voucher-head--reverse' : ''}`}>
            {options?.badgeRight ? (
              <>
                <Text className='invite-voucher-title'>{primary.label}</Text>
                {roleBadge ? <Text className='invite-voucher-role'>{roleBadge}</Text> : null}
              </>
            ) : (
              <>
                {roleBadge ? <Text className='invite-voucher-role'>{roleBadge}</Text> : null}
                <Text className='invite-voucher-title'>{primary.label}</Text>
              </>
            )}
          </View>
          <Text className='invite-voucher-note'>{options?.noteOverride ?? primary.note}</Text>
          {extra && (
            <View className='invite-voucher-bonus-row'>
              <Text className='invite-voucher-bonus'>+ 另赠 {extra.summary}</Text>
            </View>
          )}
        </View>
      </View>
    )
  }

  const claimedHeroTitle = friendRewards.length > 1
    ? '见面好礼'
    : friendRewards[0].kind === 'points'
      ? `${friendRewards[0].amount} 禾苗积分`
      : friendRewards[0].kind === 'deduct'
        ? `${friendRewards[0].amount}元抵扣券`
        : `${friendRewards[0].amount}元新人礼券`

  const claimedHeroStatus = friendRewards.length > 1
    ? '全部已到账'
    : friendHasPoints
      ? '已到账可用'
      : '已放入卡包'

  const fallbackRewards: Record<FormattedReward['kind'], FormattedReward> = {
    deduct: {
      kind: 'deduct',
      label: '定制抵扣券',
      amount: '20',
      unit: '元',
      note: '无门槛抵扣 · 定制商品 · 14天有效',
      summary: '20元抵扣券',
    },
    full: {
      kind: 'full',
      label: '满减券',
      amount: '10',
      unit: '元',
      note: '满99元可用 · 定制商品 · 7天有效',
      summary: '满99减10元',
    },
    points: {
      kind: 'points',
      label: '禾苗积分',
      amount: '100',
      unit: '禾苗',
      note: '平台积分 · 完成注册各自到账',
      summary: '100禾苗积分',
    },
  }

  const buildShowcaseRewards = (rewards: FormattedReward[], order: ReadonlyArray<FormattedReward['kind']>) =>
    order.map(kind => rewards.find(item => item.kind === kind) ?? fallbackRewards[kind])

  const promotionShowcaseRewards = settings.inviter.type === 'full_deduct'
    ? inviterRewards
    : buildShowcaseRewards(inviterRewards, ['full', 'deduct', 'points'])
  const receivedShowcaseRewards = settings.friend.type === 'full_deduct'
    ? [...friendRewards].reverse()
    : buildShowcaseRewards(friendRewards, ['deduct', 'full', 'points'])

  const getVoucherExpiryNote = (
    kind: FormattedReward['kind'],
    roleRewards: FormattedReward[],
    role: RoleRewardConfig,
  ) => {
    if (kind === 'points') return '永久有效'
    const days = roleRewards.some(reward => reward.kind === kind)
      ? kind === 'deduct' && role.type === 'full_deduct'
        ? role.deductCoupon.days
        : role.coupon.days
      : kind === 'deduct' ? 14 : 7
    return `领取后${days}天有效`
  }

  const friendHeroGiftWord = '见面好礼'

  const openExperienceTab = (tabName: 'templates' | 'products') => {
    Taro.navigateTo({ url: `/pages/index/index?tab=${tabName}` })
  }

  const renderRecordRows = (list: InviteRecord[]) => (
    <View className='invite-record-list'>
      {list.map(item => (
        <View className='invite-record' key={item.id}>
          <View className='invite-record-info'>
            <Text className='invite-record-name'>{item.name}</Text>
            <Text className='invite-record-date'>{item.date}</Text>
          </View>
          <View className={`invite-record-state ${item.pending ? 'invite-record-state--pending' : ''}`}>
            <Text className='invite-record-pill'>{item.pending ? '邀请中' : '已到账'}</Text>
            <Text className='invite-record-state-sub'>{item.pending ? '完成注册后得奖励' : '双方奖励已发放'}</Text>
          </View>
        </View>
      ))}
    </View>
  )

  return (
    <CustomizationShell
      title={currentMeta.navTitle}
      previewId={currentMeta.previewId}
      backUrl='/pages/index/index?tab=profile'
      onBack={handleBack}
    >
      <View className='invite-page invite-page--promotion'>
        {step === 'promotion' && (
          <View className='invite-home'>
            <View className='invite-hero'>
              <View className='invite-hero-glow' />
              <View className='invite-hero-copy'>
                <Text className='invite-hero-kicker'>邀 1 位 · 双方同享好礼</Text>
                <Text className='invite-hero-title'>邀请好友{'\n'}好礼一起拿</Text>
                <Text className='invite-hero-sub'>好友完成注册后，双方同享同等好礼</Text>
              </View>
              <Image className='invite-hero-art' src={heroGiftImage} mode='aspectFit' aria-hidden />
            </View>

            <View className='invite-promotion-body'>
              <View className='invite-card invite-card--floating'>
                <View className='invite-steps'>
                  <View className='invite-step'>
                    <Text className='invite-step-dot'>1</Text>
                    <Text className='invite-step-label'>发给好友</Text>
                  </View>
                  <View className='invite-step-line' />
                  <View className='invite-step'>
                    <Text className='invite-step-dot'>2</Text>
                    <Text className='invite-step-label'>注册验证</Text>
                  </View>
                  <View className='invite-step-line' />
                  <View className='invite-step'>
                    <Text className='invite-step-dot invite-step-dot--done'>✓</Text>
                    <Text className='invite-step-label'>自动到账</Text>
                  </View>
                </View>

                <View className='invite-card-head'>
                  <Text className='invite-card-title'>邀请奖励</Text>
                </View>

                <View className='invite-voucher-stack'>
                  {promotionShowcaseRewards.map(item =>
                    renderVoucherTicket(
                      item,
                      '双方同得',
                      settings.inviter.coupon.threshold,
                      {
                        key: `promotion-${item.kind}`,
                        noteOverride: getVoucherExpiryNote(item.kind, inviterRewards, settings.inviter),
                      },
                    ),
                  )}
                </View>

                <Button className='invite-cta' {...shareButtonProps}>立即邀请好友</Button>
              </View>

              {completedRecords.length > 0 && (
                <View className='invite-card'>
                  <View className='invite-card-head'>
                    <Text className='invite-card-title'>邀请成功</Text>
                  </View>
                  {renderRecordRows(completedRecords)}
                </View>
              )}
            </View>

            <View className='invite-rules'>
              <Button className='invite-rules-toggle' onClick={() => setRulesOpen(open => !open)} aria-expanded={rulesOpen}>
                <Text>活动规则</Text>
                <View className={`invite-chevron ${rulesOpen ? 'invite-chevron--up' : ''}`} aria-hidden='true'>
                  <View className='invite-chevron-icon' />
                </View>
              </Button>
              {rulesOpen && (
                <View className='invite-rules-body'>
                  <Text className='invite-rule-line'>1. 好友首次注册并完成手机号验证后，双方按活动设置获得奖励。</Text>
                  <Text className='invite-rule-line'>2. 奖励支持满减券、抵扣券、禾苗积分或组合发放，具体内容以当前页面展示为准。</Text>
                  <Text className='invite-rule-line'>3. 每位新用户仅可绑定一位邀请人，每个账号限参与一次新人领取。</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {step === 'received' && (
          <View className='invite-received'>
            <View className='invite-hero invite-hero--received'>
              <View className='invite-hero-glow' />
              <View className='invite-hero-copy invite-hero-copy--received'>
                <View className='friend-sender-pill'>
                  <Text className='friend-sender-badge'>88</Text>
                  <Text className='friend-sender-text'>好友 8816 送你一份新人礼</Text>
                </View>
                <View className='friend-hero-headline'>
                  <Text className='friend-hero-lead'>注册即领</Text>
                  <Text className='friend-hero-gift'>{friendHeroGiftWord}</Text>
                </View>
              </View>
              <Image className='invite-hero-art invite-hero-art--received' src={heroGiftImage} mode='aspectFit' aria-hidden />
            </View>

            <View className='invite-promotion-body'>
              <View className='invite-card invite-card--floating'>
                <View className='invite-card-head'>
                  <Text className='invite-card-title'>新用户专属礼遇</Text>
                </View>

                <View className='invite-voucher-stack'>
                  {receivedShowcaseRewards.map(item =>
                    renderVoucherTicket(
                      item,
                      '',
                      settings.friend.coupon.threshold,
                      {
                        key: `received-${item.kind}`,
                        noteOverride: getVoucherExpiryNote(item.kind, friendRewards, settings.friend),
                      },
                    ),
                  )}
                </View>

                <Button className='invite-cta' onClick={claimFriendReward}>立即领取新人好礼</Button>
              </View>
            </View>
          </View>
        )}

        {step === 'claimed' && (
          <View className='invite-claimed'>
            <View className='invite-hero invite-hero--claimed'>
              <View className='invite-hero-glow' />
              <View className='invite-hero-copy invite-hero-copy--claimed'>
                <View className='claimed-status-pill'>
                  <View className='claimed-status-dot' />
                  <Text className='claimed-status-text'>已自动存入账户</Text>
                </View>
                <View className='friend-hero-headline'>
                  <Text className='friend-hero-lead'>{claimedHeroTitle}</Text>
                  <Text className='friend-hero-gift'>{claimedHeroStatus}</Text>
                </View>
              </View>
              <View className='claimed-hero-art-wrap'>
                <Image className='invite-hero-art invite-hero-art--claimed' src={heroGiftImage} mode='aspectFit' aria-hidden />
                <View className='claimed-hero-seal' aria-hidden='true'>
                  <Text className='claimed-hero-seal-text'>✓</Text>
                </View>
              </View>
            </View>

            <View className='invite-promotion-body'>
              <View className='invite-card invite-card--floating'>
                <View className='invite-card-head'>
                  <Text className='invite-card-title'>到账资产明细</Text>
                </View>

                <View className='invite-voucher-stack'>
                  {friendRewards.map((item, idx) =>
                    renderVoucherTicket(
                      item,
                      '已到账',
                      settings.friend.coupon.threshold,
                      {
                        key: `claimed-${item.kind}-${idx}`,
                        badgeRight: true,
                        noteOverride: item.kind === 'points'
                          ? '已存入「我的禾苗」'
                          : '已放入「我的优惠券」',
                      },
                    ),
                  )}
                </View>

                <Button
                  className='invite-cta'
                  onClick={() => openExperienceTab(friendHasPoints ? 'templates' : 'products')}
                >
                  {friendRewards.length > 1
                    ? '去使用好礼，体验 AI 定制'
                    : friendHasPoints
                      ? '去使用积分，体验 AI 定制'
                      : '去挑选定制商品，立即用券'}
                </Button>
              </View>
            </View>
          </View>
        )}
      </View>

      {shareOpen && (
        <View className='invite-share-mask' onClick={() => setShareOpen(false)}>
          <View className='invite-share-sheet' onClick={event => event.stopPropagation()}>
            <View className='wechat-picker-head'>
              <Text className='wechat-picker-title'>选择一个聊天</Text>
              <Button className='wechat-picker-close' onClick={() => setShareOpen(false)}>取消</Button>
            </View>

            <View className='wechat-card-preview'>
              <Image className='wechat-card-thumb' src={heroGiftImage} mode='aspectFill' />
              <View className='wechat-card-meta'>
                <Text className='wechat-card-brand'>猫几 · 小程序</Text>
                <Text className='wechat-card-title'>好友送你一份新人礼，双方同享</Text>
              </View>
            </View>

            <Text className='wechat-picker-section'>最近聊天</Text>
            <View className='wechat-friend-list'>
              {wechatFriends.map(friend => (
                <View
                  className='wechat-friend-row'
                  key={friend.id}
                  onClick={() => sendToWechatFriend(friend.name)}
                  role='button'
                >
                  <View className='wechat-friend-avatar'><Text>{friend.initial}</Text></View>
                  <Text className='wechat-friend-name'>{friend.name}</Text>
                  <Text className='wechat-friend-send'>发送</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}
    </CustomizationShell>
  )
}
