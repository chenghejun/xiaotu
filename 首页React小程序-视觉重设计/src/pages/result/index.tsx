import { useEffect, useState } from 'react'
import { Image, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import './index.scss'

import childPortrait1 from '../../assets/portrait/child-1.jpg'
import childPortrait2 from '../../assets/portrait/child-2.jpg'
import childPortrait5 from '../../assets/portrait/child-5.jpg'
import childPortrait3 from '../../assets/portrait/child-3.jpg'
import childPortrait4 from '../../assets/portrait/child-4.jpg'

const savedPortraits = [childPortrait1, childPortrait2, childPortrait3, childPortrait4, childPortrait5]
const defaultResults = [childPortrait3, childPortrait4]

export default function ResultPage() {
  const [resultImages, setResultImages] = useState(defaultResults)
  const [activeImage, setActiveImage] = useState(0)

  useEffect(() => {
    if (process.env.TARO_ENV === 'h5' && typeof window !== 'undefined' && window.parent !== window) {
      window.parent.postMessage({ type: 'xiaotu:preview-view', view: 'result' }, '*')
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

  const goBack = async () => {
    try {
      await Taro.navigateBack()
    } catch {
      await Taro.redirectTo({ url: '/pages/index/index?tab=templates' })
    }
  }

  const showNotReady = (feature: string) => Taro.showToast({ title: `${feature}功能待接入`, icon: 'none' })

  return (
    <View className={`result-page ${process.env.TARO_ENV === 'weapp' ? 'result-page--weapp' : ''}`}>
      {process.env.TARO_ENV !== 'weapp' && (
        <View className='result-status'>
          <Text className='result-time'>09:25</Text>
          <View className='result-status-icons'><View className='result-wifi' /><View className='result-signal' /><View className='result-battery'><View /></View></View>
        </View>
      )}
      <View className='result-header'>
        <View className='result-back' onClick={goBack} aria-label='返回'><View /></View>
        {process.env.TARO_ENV !== 'weapp' && <View className='result-capsule'><Text>•••</Text><View /><Text>⊙</Text></View>}
      </View>

      <View className='result-stage'>
        <Image className='result-photo' src={resultImages[activeImage] || childPortrait1} mode='aspectFill' />
      </View>

      <View className='result-footer'>
        <View className='result-action result-action--secondary' onClick={() => showNotReady('保存')}>
          <svg className='result-save-svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
            <path d='M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' />
            <polyline points='7 10 12 15 17 10' />
            <line x1='12' y1='15' x2='12' y2='3' />
          </svg>
          <Text>保存</Text>
        </View>
        <View className='result-action result-action--primary' onClick={() => showNotReady('分享')}>
          <Text>分享</Text>
        </View>
        {process.env.TARO_ENV !== 'weapp' && <View className='result-safe-bar' />}
      </View>
    </View>
  )
}
