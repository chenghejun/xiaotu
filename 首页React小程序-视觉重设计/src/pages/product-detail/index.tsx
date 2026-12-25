import { useEffect, useState } from 'react'
import { Image, ScrollView, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import heroImage from '../../assets/product-detail/hero.jpg'
import customShirt from '../../assets/product-detail/custom-shirt.png'
import descriptionPhoto from '../../assets/product-detail/description-photo.png'
import serviceIcon from '../../assets/product-detail/service.png'
import favoriteIcon from '../../assets/product-detail/favorite.png'
import shareIcon from '../../assets/product-detail/share.png'
import './index.scss'

const details = [
  ['设计说明', '前面区域印花'],
  ['材质说明', '100%棉（180gsm）'],
  ['产品性能', '手感柔软舒适，微弹，版型好穿又好搭，舒适又时尚，简约实用，不易缩水，耐穿，时尚潮流'],
  ['适用场景', '日常，居家，旅行，健身运动等'],
  ['适用人群', '男士'],
  ['洗涤说明', '可手洗可机洗，不要长时间浸泡，不可漂白，洗涤液温度不能超过45°C。'],
  ['特别说明', '此尺码数据在衣服平铺下测量所得，平铺测量胸围为1/2，因测量方法不同，误差在2-4cm内的属于正常现象。'],
]

export default function ProductDetailPage() {
  const statusBarHeight = process.env.TARO_ENV === 'weapp' ? Taro.getSystemInfoSync().statusBarHeight || 0 : 44
  const [favorite, setFavorite] = useState(false)
  const [showSpec, setShowSpec] = useState(false)
  const [showTop, setShowTop] = useState(false)
  const [scrollAnchor, setScrollAnchor] = useState('')

  useEffect(() => {
    if (process.env.TARO_ENV === 'h5' && typeof window !== 'undefined' && window.parent !== window) {
      window.parent.postMessage({ type: 'xiaotu:preview-view', view: 'product-detail' }, '*')
    }
  }, [])

  const goBack = async () => {
    if (process.env.TARO_ENV === 'h5' && typeof window !== 'undefined' && window.parent !== window) {
      window.parent.postMessage({ type: 'xiaotu:preview-view', view: 'products' }, '*')
    }
    try {
      await Taro.navigateBack()
    } catch {
      await Taro.redirectTo({ url: '/pages/index/index?tab=products' })
    }
  }

  const handleShare = () => {
    if (process.env.TARO_ENV === 'weapp') {
      Taro.showShareMenu({ withShareTicket: false })
      Taro.showToast({ title: '请点击右上角分享', icon: 'none' })
    } else {
      Taro.showToast({ title: '请在小程序中分享', icon: 'none' })
    }
  }

  return (
    <View className={`detail-page ${process.env.TARO_ENV === 'weapp' ? 'detail-page--weapp' : ''}`}>
      {process.env.TARO_ENV !== 'weapp' && (
        <View className='detail-status'>
          <Text className='detail-time'>9:41</Text>
          <View className='detail-status-icons'><View className='detail-signal' /><View className='detail-wifi' /><View className='detail-battery'><View /></View></View>
        </View>
      )}
      <View className='detail-header' style={process.env.TARO_ENV === 'weapp' ? { top: `${statusBarHeight}px` } : undefined}>
        <View className='detail-back' onClick={goBack} aria-label='返回'><View /></View>
        <Text className='detail-header-title'>商品详情</Text>
        {process.env.TARO_ENV !== 'weapp' && <View className='detail-capsule'><Text>•••</Text><View /><Text>⊙</Text></View>}
      </View>

      <ScrollView
        className='detail-scroll'
        scrollY
        scrollIntoView={scrollAnchor}
        style={process.env.TARO_ENV === 'weapp' ? { top: `calc(${statusBarHeight}px + 88rpx)` } : undefined}
        onScroll={(event) => {
          const scrolled = event.detail.scrollTop > 500
          if (scrolled !== showTop) setShowTop(scrolled)
          if (scrolled && scrollAnchor) setScrollAnchor('')
        }}
      >
        <View id='product-detail-top' className='detail-hero'>
          <Image className='detail-hero-image' src={heroImage} mode='aspectFill' />
          <Text className='detail-image-count'>1/12</Text>
        </View>

        <View className='detail-summary'>
          <View className='detail-price-row'>
            <View className='detail-price-group'><Text className='detail-price'><Text>¥</Text>66.9</Text><Text className='detail-original-price'>¥99.9</Text></View>
            <Text className='detail-sold'>已售199件</Text>
          </View>
          <View className='detail-discount-row'><Text className='detail-discount'>立减 ¥10</Text><View className='detail-discount-arrow'><View /></View></View>
          <Text className='detail-product-name'>夏日半开襟中长款复古文艺印花棉绸旗袍</Text>
          <View className='detail-assurance'><Text className='detail-shield'>✓</Text><Text>15天内发货、质量保证</Text></View>
          <View className='detail-summary-rule' />
          <View className='detail-spec' onClick={() => setShowSpec(true)}>
            <View className='detail-spec-icon'><View /><View /><View /></View>
            <View className='detail-spec-copy'><Text className='detail-spec-selected'>已选：纯棉/白色/L码</Text><Text className='detail-spec-note'>共4种主要颜色可选</Text></View>
            <View className='detail-chevron' />
          </View>
        </View>

        <View className='detail-custom-section'>
          <Text className='detail-section-title'>TA们的定制</Text>
          <View className='detail-custom-grid'>
            {Array.from({ length: 6 }, (_, index) => <View className='detail-custom-item' key={index}><Image className='detail-custom-image' src={customShirt} mode='aspectFill' /></View>)}
          </View>
          <View className='detail-carousel-dots'><View className='detail-carousel-dot--active' /><View /></View>
        </View>

        <View className='detail-info-section'>
          <View className='detail-info-heading'><Text>产品信息</Text><View /></View>
          <View className='detail-info-body'>
            <Image className='detail-description-photo' src={descriptionPhoto} mode='widthFix' />
            <View className='detail-description-copy'>
              <Text className='detail-description-title'>商品详情</Text>
              {details.map(([label, value]) => <Text className='detail-description-line' key={label}>【{label}】{value}</Text>)}
            </View>
          </View>
        </View>
      </ScrollView>

      {showTop && <View className='detail-top' onClick={() => setScrollAnchor('product-detail-top')} aria-label='返回顶部'><Text>↑</Text><Text>顶部</Text></View>}

      <View className='detail-footer'>
        <View className='detail-footer-tools'>
          <View className='detail-footer-tool' onClick={() => Taro.showToast({ title: '客服功能待接入', icon: 'none' })}><Image src={serviceIcon} mode='aspectFit' /><Text>客服</Text></View>
          <View className={`detail-footer-tool ${favorite ? 'detail-footer-tool--favorite' : ''}`} onClick={() => setFavorite(!favorite)}><Image src={favoriteIcon} mode='aspectFit' /><Text>{favorite ? '已收藏' : '收藏'}</Text></View>
          <View className='detail-footer-tool' onClick={handleShare}><Image src={shareIcon} mode='aspectFit' /><Text>分享</Text></View>
        </View>
        <View className='detail-customize-button' onClick={() => Taro.navigateTo({ url: '/pages/one-click-customize/index?product=dress' })}>一键定制</View>
        {process.env.TARO_ENV !== 'weapp' && <View className='detail-safe-bar' />}
      </View>

      {showSpec && <View className='detail-modal-mask' onClick={() => setShowSpec(false)}>
        <View className='detail-spec-sheet' onClick={(event) => event.stopPropagation()}>
          <View className='detail-sheet-handle' />
          <View className='detail-sheet-head'><Text>已选规格</Text><Text onClick={() => setShowSpec(false)} aria-label='关闭'>×</Text></View>
          <Text className='detail-sheet-value'>纯棉 / 白色 / L码</Text>
          <Text className='detail-sheet-note'>共4种主要颜色可选</Text>
          <View className='detail-sheet-confirm' onClick={() => setShowSpec(false)}>确定</View>
        </View>
      </View>}
    </View>
  )
}
