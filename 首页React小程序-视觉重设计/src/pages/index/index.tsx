import { useEffect, useRef, useState } from 'react'
import { Image, ScrollView, Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import TemplatesTab from '../../components/TemplatesTab'
import './index.scss'

import brandTitle from '../../assets/brand-title.png'
import dogs from '../../assets/customization-dogs.jpg'
import petArt from '../../assets/pet-art-card.jpg'
import tumbler from '../../assets/pet-tumbler.jpg'
import blanket from '../../assets/pet-blanket.jpg'
import notebook from '../../assets/cat-notebook.jpg'
import kittenFeature from '../../assets/product-kitten-feature.jpg'
import kittenProduct from '../../assets/product-kitten.jpg'
import blackCatProduct from '../../assets/product-black-cat.jpg'
import holidayPoster from '../../assets/holiday-poster.jpg'
import profileBackground from '../../assets/profile-background.png'
import profileAvatar from '../../assets/profile-avatar.png'
import profileCustomOne from '../../assets/profile-custom-1.png'
import profileCustomTwo from '../../assets/profile-custom-2.png'
import profileCustomThree from '../../assets/profile-custom-3.png'
import orderPayment from '../../assets/order-payment.png'
import orderShipping from '../../assets/order-shipping.png'
import orderDelivery from '../../assets/order-delivery.png'
import orderComplete from '../../assets/order-complete.png'
import profileFavorite from '../../assets/profile-favorite.png'
import profileCoupon from '../../assets/profile-coupon.png'
import profileAddress from '../../assets/profile-address.png'
import profileAbout from '../../assets/profile-about.png'
import profileService from '../../assets/profile-service.png'

type Category = '推荐' | '宠物用品' | '创意礼物' | '数字写真' | '数字画'
type StoreCategory = '推荐' | '箱包' | '家居' | '娱乐' | '宠物' | '消费电子' | '服装' | '儿童服装' | '鞋帽配饰'
type Tab = 'home' | 'products' | 'templates' | 'profile'

const thumbs = [
  { label: '猫咪插画', image: petArt },
  { label: '宠物保温杯', image: tumbler },
  { label: '宠物抱枕', image: blanket },
  { label: '宠物画框', image: notebook },
]
const categories: Category[] = ['推荐', '宠物用品', '创意礼物', '数字写真', '数字画']
const storeCategories: StoreCategory[] = ['推荐', '箱包', '家居', '娱乐', '宠物', '消费电子', '服装', '儿童服装', '鞋帽配饰']
const storeProducts = [
  { title: '三角零钱包', price: '49.0', image: petArt },
  { title: '圆形零钱包', price: '49.0', image: blackCatProduct },
  { title: '手腕包', price: '59.0', image: tumbler },
  { title: '单肩托特包', price: '64.0', image: blanket },
  { title: '大号手提保温便当包', price: '69.0', image: kittenFeature },
  { title: '圣经包', price: '89.0', image: notebook },
  { title: '旅行手提袋', price: '99.0', image: petArt },
  { title: '便携收纳包', price: '79.0', image: blackCatProduct },
]
const productTitle = '可爱小猫定制手机壁纸'
const orderStatuses = [
  { label: '待付款', icon: orderPayment },
  { label: '待发货', icon: orderShipping },
  { label: '待收货', icon: orderDelivery },
  { label: '已完成', icon: orderComplete },
]
const profileServices = [
  { label: '我的收藏', icon: profileFavorite },
  { label: '我的优惠券', icon: profileCoupon },
  { label: '管理收货地址', icon: profileAddress },
  { label: '关于我们', icon: profileAbout },
  { label: '联系客服', icon: profileService },
]
const profileCustomTitles = ['猫咪插画', '宠物定制水杯', '随身帆布袋']

const resolveChannelCode = (channelCode?: string, scene?: string) => {
  if (channelCode) return channelCode
  if (!scene) return ''
  try {
    const decoded = decodeURIComponent(scene)
    const match = decoded.match(/(?:^|&)(?:channelCode|c)=([^&]+)/)
    if (match?.[1]) return match[1]
    return /^[A-Za-z0-9_-]{2,32}$/.test(decoded) ? decoded : ''
  } catch {
    return ''
  }
}

export default function Index() {
  const previewQuery = process.env.TARO_ENV === 'h5' && typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
  const previewScrolled = previewQuery?.get('preview') === 'scrolled'
  const previewTab = previewQuery?.get('tab')
  const previewEntry = previewQuery?.get('entry')
  const routeParams = Taro.getCurrentInstance().router?.params
  const routeTab = routeParams?.tab
  const routeChannelCode = resolveChannelCode(routeParams?.channelCode, routeParams?.scene)
  const initialTabValue = routeTab || previewTab
  const initialTab: Tab = initialTabValue === 'products' || initialTabValue === 'templates' || initialTabValue === 'profile' ? initialTabValue : 'home'
  const [heroImage, setHeroImage] = useState(dogs)
  const [activeThumb, setActiveThumb] = useState(0)
  const [activeCategory, setActiveCategory] = useState<Category>('推荐')
  const [productCategory, setProductCategory] = useState<Category>('推荐')
  const [hasScrolled, setHasScrolled] = useState(previewScrolled)
  const [showStickyCategories, setShowStickyCategories] = useState(previewScrolled)
  const [activeTab, setActiveTab] = useState<Tab>(initialTab)
  const homeScrollTop = useRef(previewScrolled ? 515 : 0)
  const restoringPreview = useRef(previewScrolled)

  useEffect(() => {
    if (routeChannelCode) Taro.setStorageSync('inviteChannelCode', routeChannelCode)
  }, [routeChannelCode])

  useEffect(() => {
    if (process.env.TARO_ENV !== 'h5' || !previewScrolled) return
    let cancelled = false
    let sizes: ResizeObserver | undefined
    // Taro mounts and hydrates its browser elements after React's effects run.
    const findScrollView = () => {
      const scrollView = document.querySelector<HTMLElement & { componentOnReady?: () => Promise<HTMLElement> }>('.home-scroll')
      const catalog = scrollView?.querySelector<HTMLElement>('.catalog')
      if (!scrollView || !catalog) return
      elements.disconnect()
      const restoreWhenReady = async () => {
        if (scrollView.localName.includes('-')) await customElements.whenDefined(scrollView.localName)
        await scrollView.componentOnReady?.()
        if (cancelled) return
        const restorePosition = () => {
          if (!scrollView.clientHeight || scrollView.scrollHeight - scrollView.clientHeight < 515) return
          homeScrollTop.current = 515
          scrollView.scrollTop = 515
          restoringPreview.current = false
          sizes?.disconnect()
        }
        sizes = new ResizeObserver(restorePosition)
        sizes.observe(scrollView)
        sizes.observe(catalog)
        restorePosition()
      }
      void restoreWhenReady()
    }
    const elements = new MutationObserver(findScrollView)
    elements.observe(document.body, { childList: true, subtree: true })
    findScrollView()
    return () => {
      cancelled = true
      elements.disconnect()
      sizes?.disconnect()
    }
  }, [previewScrolled])

  const reportPreviewView = () => {
    if (process.env.TARO_ENV === 'h5' && typeof window !== 'undefined' && window.parent !== window) {
      let view: string = activeTab
      if (activeTab === 'home' && showStickyCategories) view = 'scrolled'
      else if (activeTab === 'profile' && previewEntry === 'v13') view = 'v13-profile'
      window.parent.postMessage({ type: 'xiaotu:preview-view', view }, '*')
    }
  }
  useEffect(reportPreviewView, [activeTab, showStickyCategories])
  useDidShow(reportPreviewView)

  const showMessage = (message: string) => Taro.showToast({ title: message, icon: 'none', duration: 1300 })
  const openPortrait = () => Taro.navigateTo({ url: '/pages/portrait/index' })
  const openTemplates = () => setActiveTab('templates')
  const openRecharge = () => Taro.navigateTo({ url: '/pages/recharge/index' })
  const openInvite = () => Taro.navigateTo({ url: '/pages/invite/index' })
  const openCoupons = () => Taro.navigateTo({ url: '/pages/coupons/index' })
  const openChannelCenter = () => Taro.navigateTo({ url: '/pages/channel-center/index' })
  const openMyCustomizations = () => Taro.navigateTo({ url: '/pages/my-customizations/index' })
  const selectThumb = (index: number) => {
    setActiveThumb(index)
    setHeroImage(index === 0 ? dogs : thumbs[index].image)
  }
  const onHomeScroll = (event: { detail: { scrollTop: number } }) => {
    if (restoringPreview.current) return
    const top = event.detail.scrollTop
    homeScrollTop.current = top
    setHasScrolled(previous => previous === (top > 80) ? previous : top > 80)
    setShowStickyCategories(previous => previous === (top >= 515) ? previous : top >= 515)
  }
  const switchTab = (tab: Tab) => {
    setActiveTab(tab)
  }
  const categoryItems = (selected = activeCategory, onSelect = setActiveCategory) => categories.map(category => (
    <View key={category} className={`category ${selected === category ? 'active' : ''}`} onClick={() => onSelect(category)}>
      {category}{category === '推荐' && <Text className='star'>★</Text>}
    </View>
  ))
  const productCard = (image: string, key: string, featured = false) => (
    <View className={`product-card ${featured ? 'product-card--featured' : ''}`} key={key}>
      <Image className='product-media' src={image} mode='aspectFill' />
      <View className='product-title'>{productTitle}</View>
      <View className='product-button' onClick={openPortrait}>去定制</View>
    </View>
  )
  const storeProductCard = (item: typeof storeProducts[number], index: number) => (
    <View className='store-product-card' key={`${item.title}-${index}`} onClick={() => Taro.navigateTo({ url: '/pages/product-detail/index' })}>
      <Image className='store-product-image' src={item.image} mode='aspectFit' />
      <View className='store-product-title'>{item.title}</View>
      <View className='store-product-price'><Text>¥</Text> {item.price}</View>
    </View>
  )

  const renderHome = () => (
    <ScrollView className={`home-scroll ${activeTab !== 'home' ? 'page-scroll--hidden' : ''}`} scrollY scrollTop={homeScrollTop.current} onScroll={onHomeScroll}>
      <View className='hero-section'>
        <View className='customization-panel'>
          <Image className='hero-media' src={heroImage} mode='aspectFill' />
          <View className='thumbs'>
            {thumbs.map((item, index) => (
              <View key={item.label} className={`thumb ${activeThumb === index ? 'active' : ''}`} onClick={() => selectThumb(index)}>
                <Image src={item.image} mode='aspectFill' />
              </View>
            ))}
            <View className='more' onClick={openTemplates} role='tab' aria-selected={activeTab === 'templates'}><Text>更</Text><Text>多</Text></View>
          </View>
          <View className='customize-button' onClick={openPortrait}>一键定制</View>
        </View>
      </View>
      <View className='catalog'>
        <View className='categories'>{categoryItems()}</View>
        <View className='products'>
          <View className='product-column'>
            {productCard(kittenFeature, 'kitten-feature', true)}
            {productCard(kittenProduct, 'kitten-two')}
            {productCard(kittenProduct, 'kitten-three')}
          </View>
          <View className='product-column product-column--right'>
            <Image className='poster-card' src={holidayPoster} mode='aspectFill' />
            <View className='scrolled-first-product'>{productCard(blackCatProduct, 'scrolled-black-cat')}</View>
            {productCard(blackCatProduct, 'black-cat-two')}
            {productCard(blackCatProduct, 'black-cat-three')}
          </View>
        </View>
      </View>
    </ScrollView>
  )

  const renderProducts = () => (
    <ScrollView className={`tab-scroll products-scroll ${activeTab !== 'products' ? 'page-scroll--hidden' : ''}`} scrollY>
      <View className='store-page'>
        <View className='store-sidebar'>
          {storeCategories.map(category => <View key={category} className={`store-category ${category === '推荐' ? 'active' : ''}`}>{category}</View>)}
        </View>
        <View className='store-grid'>
          {storeProducts.map(storeProductCard)}
        </View>
      </View>
    </ScrollView>
  )

  const renderProfile = () => (
    <ScrollView className={`tab-scroll profile-scroll ${activeTab !== 'profile' ? 'page-scroll--hidden' : ''}`} scrollY>
      <View className='tab-page profile-page'>
        <View className='profile-card' onClick={() => showMessage('个人资料')}>
          <Image className='profile-avatar' src={profileAvatar} mode='aspectFill' />
          <View className='profile-user-meta'>
            <Text className='profile-name'>18623578816</Text>
            <Text className='profile-user-caption'>欢迎回来</Text>
          </View>
          <Text className='profile-arrow'>›</Text>
        </View>

        <View className='profile-shortcuts'>
          <View className='profile-points-card' onClick={openRecharge} role='button' aria-label='我的禾苗'>
            <View className='profile-points-copy'>
              <Text className='profile-points-label'>我的禾苗</Text>
              <View className='profile-points-total'><Text className='profile-points-value'>900</Text></View>
            </View>
            <View className='profile-points-action'><Text>去充值</Text><Text className='profile-points-arrow'>›</Text></View>
            <View className='profile-points-orbit profile-points-orbit--outer' />
            <View className='profile-points-orbit profile-points-orbit--inner' />
          </View>

          <View className='profile-invite-card' onClick={openInvite} role='button' aria-label='邀请有礼'>
            <View className='profile-invite-glow' />
            <View className='profile-invite-ring' />
            <Text className='profile-invite-title'>邀请有礼</Text>
            <View className='profile-invite-cta'>
              <Text>去邀请</Text>
              <Text className='profile-points-arrow'>›</Text>
            </View>
            <View className='profile-invite-art' aria-hidden='true'>
              <View className='profile-invite-spark profile-invite-spark--one' />
              <View className='profile-invite-spark profile-invite-spark--two' />
              <View className='profile-invite-bow-left' />
              <View className='profile-invite-bow-right' />
              <View className='profile-invite-lid' />
              <View className='profile-invite-box'>
                <View className='profile-invite-ribbon' />
              </View>
            </View>
          </View>
        </View>

        <View className='profile-channel-card' onClick={openCoupons} role='button' aria-label='我的优惠券'>
          <View className='profile-channel-icon-wrap'>
            <View className='profile-glyph-coupon' aria-hidden='true'>
              <View className='profile-glyph-coupon-line' />
            </View>
          </View>
          <Text className='profile-channel-title'>我的优惠券</Text>
          <Text className='profile-channel-arrow' aria-hidden='true'>›</Text>
        </View>

        <View className='profile-channel-card' onClick={openChannelCenter} role='button' aria-label='渠道中心'>
          <View className='profile-channel-icon-wrap'>
            <svg className='profile-channel-icon' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
              <path d='M12 16v5' />
              <path d='M16 14.639V21' />
              <path d='M20 10.656V21' />
              <path d='m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15' />
              <path d='M4 18.463V21' />
              <path d='M8 14.656V21' />
            </svg>
          </View>
          <Text className='profile-channel-title'>渠道中心</Text>
          <Text className='profile-channel-arrow' aria-hidden='true'>›</Text>
        </View>

        <View className='profile-customizations'>
          <View className='profile-section-heading' onClick={openMyCustomizations}>
            <Text className='profile-section-title'>我的定制</Text>
            <Text className='profile-section-link'>查看全部 <Text>›</Text></Text>
          </View>
          <ScrollView className='profile-customization-scroll' scrollX showScrollbar={false} enhanced>
            <View className='profile-customization-list'>
              {[profileCustomOne, profileCustomTwo, profileCustomThree].map((src, index) => (
                <View key={src} className='profile-customization-item' onClick={() => Taro.navigateTo({ url: `/pages/${index === 1 ? 'customization-purchased' : 'customization-detail'}/index` })}>
                  <Image className='profile-customization-image' src={src} mode='aspectFill' />
                  <Text className='profile-customization-title'>{profileCustomTitles[index]}</Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>

        <View className='profile-orders'>
          <View className='profile-section-heading' onClick={() => showMessage('全部订单')}>
            <Text className='profile-section-title'>我的订单</Text>
            <Text className='profile-section-link'>全部订单 <Text>›</Text></Text>
          </View>
          <View className='profile-order-statuses'>
            {orderStatuses.map(item => (
              <View key={item.label} className='profile-order-status' onClick={() => showMessage(item.label)}>
                <Image src={item.icon} mode='aspectFit' />
                <Text>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className='profile-help-services'>
          {profileServices.filter(item => item.label !== '我的优惠券').map(item => (
            <View key={item.label} className='profile-row' onClick={() => showMessage(item.label)}>
              <Image className='profile-row-icon' src={item.icon} mode='aspectFit' />
              <Text>{item.label}</Text><Text className='profile-row-arrow'>›</Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  )

  return (
    <View className={`home-page home-page--${activeTab} ${process.env.TARO_ENV === 'weapp' ? 'home-page--weapp' : ''} ${activeTab === 'home' && hasScrolled ? 'home-page--scrolled' : ''} ${activeTab === 'home' && showStickyCategories ? 'home-page--catalog' : ''}`}>
      {activeTab === 'profile' && <Image className='profile-background' src={profileBackground} mode='scaleToFill' />}
      <View className='header-bg' />
      {activeTab !== 'templates' && <>
        <View className='status-time'>11:20</View>
        <View className='status-icons'>
          <View className='signal'><View /><View /><View /><View /></View>
          <View className='wifi'><View /></View>
          <View className='battery'><View /></View>
        </View>
        {activeTab === 'profile'
          ? <Text className='profile-nav-title'>我的</Text>
          : <Image className='brand-title' src={brandTitle} mode='aspectFit' />}
        <View className='mini-program'>
          <View className='dots'><View /><View /><View /></View><View className='divider' /><View className='target' />
        </View>
      </>}

      {renderHome()}
      {renderProducts()}
      {renderProfile()}
      <TemplatesTab active={activeTab === 'templates'} />
      {activeTab === 'home' && showStickyCategories && <View className='sticky-categories'><View className='categories'>{categoryItems()}</View></View>}

      <View className='bottom-nav' role='tablist' aria-label='主导航'>
        <View className={`nav-item ${activeTab === 'home' ? 'active' : ''}`} onClick={() => switchTab('home')} role='tab' aria-selected={activeTab === 'home'}>
          <View className='nav-icon'>
            <svg className='nav-svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round'>
              <path d='M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H4a1 1 0 0 1-1-1V9.5z' />
            </svg>
          </View>
          <Text>首页</Text>
        </View>
        <View className={`nav-item ${activeTab === 'products' ? 'active' : ''}`} onClick={() => switchTab('products')} role='tab' aria-selected={activeTab === 'products'}>
          <View className='nav-icon'>
            <svg className='nav-svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round'>
              <path d='M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z' />
              <line x1='3' y1='6' x2='21' y2='6' />
              <path d='M16 10a4 4 0 0 1-8 0' />
            </svg>
          </View>
          <Text>商品</Text>
        </View>
        <View className={`nav-item nav-item--portrait ${activeTab === 'templates' ? 'active' : ''}`} onClick={openTemplates} role='tab' aria-selected={activeTab === 'templates'}>
          <View className='nav-icon'>
            <svg className='nav-svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round'>
              <path d='M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z' />
              <circle cx='12' cy='13' r='4' />
            </svg>
          </View>
          <Text>写真</Text>
        </View>
        <View className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => switchTab('profile')} role='tab' aria-selected={activeTab === 'profile'}>
          <View className='nav-icon'>
            <svg className='nav-svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round'>
              <path d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2' />
              <circle cx='12' cy='7' r='4' />
            </svg>
          </View>
          <Text>我的</Text>
        </View>
        <View className='safe-bar' />
      </View>
    </View>
  )
}
