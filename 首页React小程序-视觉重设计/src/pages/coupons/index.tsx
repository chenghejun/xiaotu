import { useEffect, useState } from 'react'
import { Button, Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import CustomizationShell from '../../components/CustomizationShell'
import {
  defaultInviteSettings,
  getWalletCoupons,
  loadFriendClaimed,
  loadInviteSettings,
  resolveRoleRewards,
  WalletCouponItem,
} from '../../utils/invite-rewards'
import './index.scss'

type WalletTab = 'available' | 'used'

export default function CouponsPage() {
  const params = Taro.getCurrentInstance().router?.params
  const previewQuery = process.env.TARO_ENV === 'h5' && typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
  const target: 'profile' | 'friend' = (params?.target || previewQuery?.get('target')) === 'friend' ? 'friend' : 'profile'
  const [tab, setTab] = useState<WalletTab>('available')
  const [settings, setSettings] = useState(() => defaultInviteSettings)
  const [friendClaimed, setFriendClaimed] = useState(false)

  const syncState = () => {
    setSettings(loadInviteSettings())
    setFriendClaimed(loadFriendClaimed())
  }

  useEffect(syncState, [])
  useDidShow(syncState)

  const available = getWalletCoupons(settings, target, 'available', friendClaimed)
  const usedList = getWalletCoupons(settings, target, 'used', friendClaimed)
  const currentList = tab === 'available' ? available : usedList
  const inviterRewards = resolveRoleRewards(settings.inviter)
  const summaryCaption = target === 'friend'
    ? '项 · 领取的礼券均已存入账户'
    : '项 · 含满减券与抵扣券'

  const openInvitePage = () => {
    Taro.navigateTo({ url: '/pages/invite/index' })
  }

  const useCoupon = (item: WalletCouponItem) => {
    if (item.kind === 'points') {
      Taro.showToast({ title: `已选「${item.amount}${item.unit}」，可用于 AI 生成消费`, icon: 'none', duration: 1400 })
      setTimeout(() => {
        Taro.navigateTo({ url: '/pages/index/index?tab=templates' })
      }, 350)
      return
    }
    Taro.showToast({ title: `已选「${item.label}」，正在前往挑选商品`, icon: 'none', duration: 1400 })
    setTimeout(() => {
      Taro.navigateTo({ url: '/pages/index/index?tab=products' })
    }, 350)
  }

  return (
    <CustomizationShell title='我的优惠券' previewId='my-coupons' backUrl='/pages/index/index?tab=profile'>
      <View className='coupons-page'>
        <View className='coupons-hero'>
          <View className='coupons-hero-copy'>
            <Text className='coupons-hero-label'>当前可用奖励</Text>
            <View className='coupons-summary-total'>
              <Text className='coupons-summary-count'>{available.length}</Text>
              <Text className='coupons-summary-unit'>{summaryCaption}</Text>
            </View>
          </View>
          <View className='coupons-mini-deck' aria-hidden='true'>
            <View className='coupons-deck-back' />
            <View className='coupons-deck-front'>
              <Text className='coupons-deck-text'>¥ 礼</Text>
            </View>
          </View>
        </View>

        <View className='coupons-sheet'>
          <View className='coupons-tabs-bar'>
            <View className='coupons-tabs' aria-label='卡券状态'>
              <Button
                className={`coupons-tab ${tab === 'available' ? 'coupons-tab--active' : ''}`}
                onClick={() => setTab('available')}
              >可使用 ({available.length})</Button>
              <Button
                className={`coupons-tab ${tab === 'used' ? 'coupons-tab--active' : ''}`}
                onClick={() => setTab('used')}
              >已使用 ({usedList.length})</Button>
            </View>
            <Button className='coupons-get-more' onClick={openInvitePage}>领更多 ›</Button>
          </View>

          <View className='coupons-content'>
            {currentList.length ? (
              <>
                <View className='coupons-list'>
                  {currentList.map(item => (
                    <View
                      className={`wallet-coupon wallet-coupon--${item.kind} ${item.used ? 'wallet-coupon--used' : ''}`}
                      key={item.id}
                    >
                      <View className='wallet-coupon-stub'>
                        {item.kind === 'points' ? (
                          <View className='wallet-coupon-amount-row'>
                            <Text className='wallet-coupon-amount'>{item.amount}</Text>
                            <Text className='wallet-coupon-unit'>{item.unit}</Text>
                          </View>
                        ) : (
                          <View className='wallet-coupon-amount-row'>
                            <Text className='wallet-coupon-currency'>¥</Text>
                            <Text className='wallet-coupon-amount'>{item.amount}</Text>
                          </View>
                        )}
                        {item.kind !== 'points' && (
                          <Text className='wallet-coupon-threshold'>{item.thresholdTag}</Text>
                        )}
                      </View>
                      <View className='wallet-coupon-main'>
                        <View className='wallet-coupon-top'>
                          <View className='wallet-coupon-title-group'>
                            <Text className='wallet-coupon-name'>{item.label}</Text>
                          </View>
                        </View>
                        <View className='wallet-coupon-bottom'>
                          <View className='wallet-coupon-meta'>
                            <Text className='wallet-coupon-scope'>{item.scope || item.note}</Text>
                            <Text className={`wallet-coupon-validity ${item.used ? 'wallet-coupon-validity--used' : ''}`}>
                              {item.validity || (item.used ? '已使用' : '有效期内可使用')}
                            </Text>
                          </View>
                          {item.used ? (
                            <Text className='wallet-coupon-used-tag'>已使用</Text>
                          ) : (
                            <Button
                              className={`wallet-coupon-use wallet-coupon-use--${item.kind}`}
                              onClick={() => useCoupon(item)}
                            >去使用</Button>
                          )}
                        </View>
                      </View>
                    </View>
                  ))}
                </View>

                <View className='coupons-invite-strip' onClick={openInvitePage} role='button' aria-label='邀请好友再得好礼'>
                  <View className='coupons-invite-strip-copy'>
                    <Text className='coupons-invite-strip-strong'>邀请好友</Text>
                    <Text className='coupons-invite-strip-text'>
                      每位最高再得 {inviterRewards[0].summary}
                    </Text>
                  </View>
                  <Text className='coupons-invite-strip-link'>去邀请 ›</Text>
                </View>
              </>
            ) : (
              <View className='coupons-empty'>
                <View className='coupons-empty-badge' aria-hidden='true'>
                  <Text className='coupons-empty-badge-text'>券</Text>
                </View>
                <Text className='coupons-empty-title'>
                  {tab === 'used' ? '暂无对应已使用记录' : '暂无该类型可用奖励'}
                </Text>
                <Text className='coupons-empty-desc'>邀请好友完成注册后，赠送的满减券与抵扣券会自动存入这里</Text>
                {tab === 'available' && (
                  <Button className='coupons-empty-action' onClick={openInvitePage}>
                    去邀请好友领好礼 ›
                  </Button>
                )}
              </View>
            )}
          </View>
        </View>
      </View>
    </CustomizationShell>
  )
}
