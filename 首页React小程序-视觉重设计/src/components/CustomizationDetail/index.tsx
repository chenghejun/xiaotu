import { useState } from 'react'
import { Button, Image, Swiper, SwiperItem, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import CustomizationShell from '../CustomizationShell'
import coasterPhoto from '../../assets/customization/cat-coaster.jpg'
import './index.scss'

// The reference provides one photo; keep all four gallery positions on that same sample.
const gallery = [coasterPhoto, coasterPhoto, coasterPhoto, coasterPhoto]

export default function CustomizationDetail({ purchased = false }: { purchased?: boolean }) {
  const [current, setCurrent] = useState(0)

  const footer = (
    <View className='custom-detail-actions'>
      <Button className='custom-detail-edit' onClick={() => Taro.navigateTo({ url: '/pages/one-click-customize/index?edit=1' })}>
        <svg className='custom-detail-edit-svg' viewBox='0 0 20 20' fill='none' xmlns='http://www.w3.org/2000/svg'>
          <path d='M14.166 2.5a2.357 2.357 0 0 1 3.334 3.333L6.25 17.083 2.5 17.5l.417-3.75L14.166 2.5z' stroke='currentColor' strokeWidth='1.6' strokeLinecap='round' strokeLinejoin='round' />
        </svg>
        <Text>编辑</Text>
      </Button>
      <Button className={`custom-detail-main ${purchased ? 'custom-detail-main--purchased' : ''}`} onClick={() => Taro.showToast({ title: purchased ? '订单功能待接入' : '购买功能待接入', icon: 'none' })}>
        {purchased ? '查看订单' : '去购买'}
      </Button>
    </View>
  )

  return (
    <CustomizationShell title='定制详情' previewId={purchased ? 'customization-purchased' : 'customization-detail'} backUrl='/pages/my-customizations/index' className='custom-detail-page' footer={footer}>
      <View className='custom-detail-content'>
        <View className='custom-detail-gallery'>
          <Swiper className='custom-detail-swiper' current={current} onChange={event => setCurrent(event.detail.current)}>
            {gallery.map((photo, index) => <SwiperItem key={index}><Image className='custom-detail-photo' src={photo} mode='aspectFill' /></SwiperItem>)}
          </Swiper>
        </View>
        <View className='custom-detail-pagination'>
          {gallery.map((_, index) => <Button key={index} className={`custom-detail-dot ${current === index ? 'custom-detail-dot--active' : ''}`} onClick={() => setCurrent(index)} aria-label={`第${index + 1}张图片`} />)}
        </View>
      </View>
    </CustomizationShell>
  )
}
