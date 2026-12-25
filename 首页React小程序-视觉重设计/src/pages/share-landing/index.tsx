import { useEffect, useState } from 'react'
import { Image, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import './index.scss'

import childPortrait1 from '../../assets/portrait/child-1.jpg'
import childPortrait2 from '../../assets/portrait/child-2.jpg'
import childPortrait5 from '../../assets/portrait/child-5.jpg'
import childPortrait3 from '../../assets/portrait/child-3.jpg'
import childPortrait4 from '../../assets/portrait/child-4.jpg'
import homeIcon from '../../assets/share-home.png'

const savedPortraits = [childPortrait1, childPortrait2, childPortrait3, childPortrait4, childPortrait5]
const defaultResults = [childPortrait3, childPortrait4]

export default function ShareLandingPage() {
  const [resultImages, setResultImages] = useState(defaultResults)
  const [activeImage, setActiveImage] = useState(0)

  useEffect(() => {
    if (process.env.TARO_ENV === 'h5' && typeof window !== 'undefined' && window.parent !== window) {
      window.parent.postMessage({ type: 'xiaotu:preview-view', view: 'share-landing' }, '*')
    }
    const portraitIndex = Taro.getCurrentInstance().router?.params?.portraitIndex
    if (portraitIndex !== undefined && /^[0-4]$/.test(portraitIndex)) {
      setResultImages(savedPortraits)
      setActiveImage(Number(portraitIndex))
      return
    }
    try {
      const uploadedPhoto = Taro.getStorageSync('portraitUploadedPhoto')
      if (uploadedPhoto) setResultImages([uploadedPhoto, ...defaultResults.slice(1)])
    } catch {
      // Keep the sample result visible when local photo access is unavailable.
    }
  }, [])

  const goHome = async () => {
    try {
      await Taro.reLaunch({ url: '/pages/index/index' })
    } catch {
      await Taro.redirectTo({ url: '/pages/index/index' })
    }
  }

  const showNotReady = (feature: string) => Taro.showToast({ title: `${feature}功能待接入`, icon: 'none' })

  return (
    <View className={`result-page share-landing-page ${process.env.TARO_ENV === 'weapp' ? 'result-page--weapp' : ''}`}>
      {process.env.TARO_ENV !== 'weapp' && (
        <View className='result-status'>
          <Text className='result-time'>09:25</Text>
          <View className='result-status-icons'><View className='result-wifi' /><View className='result-signal' /><View className='result-battery'><View /></View></View>
        </View>
      )}
      <View className='result-header'>
        <View className='result-back share-home-button' onClick={goHome} aria-label='首页'>
          <Image className='share-home-icon' src={homeIcon} mode='aspectFit' />
        </View>
        {process.env.TARO_ENV !== 'weapp' && <View className='result-capsule'><Text>•••</Text><View /><Text>⊙</Text></View>}
      </View>

      <View className='result-stage'>
        <Image className='result-photo' src={resultImages[activeImage] || childPortrait1} mode='aspectFill' />
      </View>

      <View className='result-footer share-landing-footer'>
        <View className='result-action result-action--primary share-same-button' onClick={() => Taro.navigateTo({ url: '/pages/portrait/index' })}>
          <Text>做同款</Text>
        </View>
        {process.env.TARO_ENV !== 'weapp' && <View className='result-safe-bar' />}
      </View>
    </View>
  )
}
