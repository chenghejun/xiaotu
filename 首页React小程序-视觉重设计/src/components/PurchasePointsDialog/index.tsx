import { useState } from 'react'
import { Button, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import './index.scss'

const packages = [
  { points: 100, price: '9.9', tag: '日常体验', recommended: false },
  { points: 500, price: '19.9', tag: '省 ¥5', recommended: true },
  { points: 1000, price: '29.9', tag: '省 ¥20', recommended: false },
]

export default function PurchasePointsDialog({ onClose }: { onClose: () => void }) {
  const [selectedPoints, setSelectedPoints] = useState(100)
  const selectedPackage = packages.find(item => item.points === selectedPoints) || packages[0]

  const purchase = () => {
    Taro.showModal({
      title: '支付服务待接入',
      content: `已选择 ${selectedPackage.points} 禾苗，金额 ¥${selectedPackage.price}。接入微信支付后即可购买。`,
      showCancel: false,
      confirmText: '知道了',
      confirmColor: '#FF5500',
    })
  }

  return (
    <View className='points-dialog-mask' catchMove onClick={onClose}>
      <View className='points-dialog' onClick={event => event.stopPropagation()}>
        <View className='points-dialog-heading'>
          <Text className='points-dialog-title'>购买禾苗</Text>
          <Button className='points-dialog-close' aria-label='关闭购买禾苗' onClick={onClose}>
            <View /><View />
          </Button>
        </View>
        <View className='points-dialog-packages'>
          {packages.map(item => (
            <Button
              key={item.points}
              className={`points-dialog-package ${selectedPoints === item.points ? 'points-dialog-package--selected' : ''}`}
              onClick={() => setSelectedPoints(item.points)}
              aria-label={`${item.points}禾苗，${item.price}元`}
              aria-pressed={selectedPoints === item.points}
            >
              {item.recommended && <Text className='points-dialog-recommend'>最受欢迎</Text>}
              <View className='points-dialog-quantity'>
                <Text className='points-dialog-amount'>{item.points}</Text>
                <Text className='points-dialog-unit'>禾苗</Text>
              </View>
              <View className='points-dialog-price'><Text>¥</Text><Text>{item.price}</Text></View>
              <Text className='points-dialog-tag'>{item.tag}</Text>
            </Button>
          ))}
        </View>
        <Button className='points-dialog-buy' onClick={purchase}>立即购买</Button>
      </View>
    </View>
  )
}
