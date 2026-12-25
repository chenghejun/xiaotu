import { useState } from 'react'
import { Button, Image, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import CustomizationShell from '../../components/CustomizationShell'
import coasterPhoto from '../../assets/customization/cat-coaster.jpg'
import childPortrait1 from '../../assets/portrait/child-1.jpg'
import childPortrait2 from '../../assets/portrait/child-2.jpg'
import childPortrait3 from '../../assets/portrait/child-3.jpg'
import childPortrait4 from '../../assets/portrait/child-4.jpg'
import childPortrait5 from '../../assets/portrait/child-5.jpg'
import './index.scss'

const portraits = [childPortrait1, childPortrait2, childPortrait3, childPortrait4, childPortrait5]
const customizations = [
  ...portraits.map((src, index) => ({ id: `portrait-${index}`, type: 'portrait' as const, src, index })),
  ...Array.from({ length: 8 }, (_, index) => ({ id: `product-${index}`, type: 'product' as const, src: coasterPhoto, index })),
]

export default function MyCustomizationsPage() {
  const [category, setCategory] = useState<'all' | 'portrait' | 'product'>('all')
  const items = category === 'all' ? customizations : customizations.filter(item => item.type === category)

  return (
    <CustomizationShell title='我的定制' previewId='my-customizations' backUrl='/pages/index/index?tab=profile'>
      <View className='my-custom-categories'>
        {([{ id: 'all', label: '全部' }, { id: 'portrait', label: '写真' }, { id: 'product', label: '商品' }] as const).map(item => (
          <Button
            key={item.id}
            className={`my-custom-category ${category === item.id ? 'my-custom-category--active' : ''}`}
            aria-pressed={category === item.id}
            onClick={() => setCategory(item.id)}
          >{item.label}</Button>
        ))}
      </View>
      <View className='my-custom-grid'>
        {items.map(item => <Button className='my-custom-item' key={item.id} aria-label={`查看${item.type === 'portrait' ? '写真' : '商品'}定制${item.index + 1}`} onClick={() => {
          if (item.type === 'portrait') {
            Taro.navigateTo({ url: `/pages/result/index?portraitIndex=${item.index}` })
          } else {
            Taro.navigateTo({ url: `/pages/${item.index % 2 ? 'customization-purchased' : 'customization-detail'}/index` })
          }
        }}>
          <Image className='my-custom-photo' src={item.src} mode='aspectFill' />
        </Button>)}
      </View>
    </CustomizationShell>
  )
}
