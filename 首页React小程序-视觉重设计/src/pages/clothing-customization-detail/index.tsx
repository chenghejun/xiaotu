import { useState } from 'react'
import { Button, Image, Swiper, SwiperItem, View } from '@tarojs/components'
import Taro, { useShareAppMessage } from '@tarojs/taro'
import CustomizationShell from '../../components/CustomizationShell'
import artwork from '../../assets/customization/clothing-artwork.jpg'
import replaceIcon from '../../assets/customization/replace-artwork.png'
import shareIcon from '../../assets/customization/share-outline.png'
import './index.scss'

const initialImages = [artwork, artwork]

export default function ClothingCustomizationDetailPage() {
  const [images, setImages] = useState(initialImages)
  const [current, setCurrent] = useState(0)
  const [choosing, setChoosing] = useState(false)
  const isWeapp = process.env.TARO_ENV === 'weapp'

  useShareAppMessage(() => ({
    title: '定制详情',
    path: '/pages/clothing-customization-detail/index',
  }))

  const replaceArtwork = async () => {
    if (choosing) return
    setChoosing(true)
    try {
      const result = await Taro.chooseImage({ count: 1, sizeType: ['compressed'], sourceType: ['album', 'camera'] })
      const selected = result.tempFilePaths[0]
      if (selected) setImages(previous => previous.map((image, index) => index === current ? selected : image))
    } catch (error) {
      if (!/cancel/i.test(String((error as { errMsg?: string })?.errMsg || error))) {
        Taro.showToast({ title: '未能读取图片，请重试', icon: 'none' })
      }
    } finally {
      setChoosing(false)
    }
  }

  const footer = (
    <View className='clothing-detail-actions'>
      <Button className={choosing ? 'clothing-detail-tool clothing-detail-tool--busy' : 'clothing-detail-tool'} onClick={replaceArtwork} disabled={choosing} aria-label='更换图案'>
        <Image className='clothing-detail-tool-icon' src={replaceIcon} mode='aspectFit' aria-hidden='true' />
      </Button>
      <Button
        className='clothing-detail-tool'
        openType={isWeapp ? 'share' : undefined}
        onClick={() => { if (!isWeapp) Taro.showToast({ title: '请在小程序中分享', icon: 'none' }) }}
        aria-label='分享'
      >
        <Image className='clothing-detail-tool-icon' src={shareIcon} mode='aspectFit' aria-hidden='true' />
      </Button>
      <Button className='clothing-detail-buy' onClick={() => Taro.showToast({ title: '购买功能待接入', icon: 'none' })}>去购买</Button>
    </View>
  )

  return (
    <CustomizationShell
      title='定制详情'
      previewId='clothing-customization-detail'
      backUrl='/pages/my-customizations/index'
      className='clothing-detail-page'
      footer={footer}
    >
      <View className='clothing-detail-content'>
        <View className='clothing-detail-gallery'>
          <Swiper className='clothing-detail-swiper' current={current} onChange={event => setCurrent(event.detail.current)}>
            {images.map((image, index) => (
              <SwiperItem key={index}>
                <Image className='clothing-detail-artwork' src={image} mode='aspectFill' />
              </SwiperItem>
            ))}
          </Swiper>
        </View>
        <View className='clothing-detail-pagination'>
          {images.map((_, index) => (
            <Button
              key={index}
              className={`clothing-detail-dot ${current === index ? 'clothing-detail-dot--active' : ''}`}
              onClick={() => setCurrent(index)}
              aria-label={`第${index + 1}张图片`}
            />
          ))}
        </View>
      </View>
    </CustomizationShell>
  )
}
