import { useEffect, useState } from 'react'
import { Image, ScrollView, Swiper, SwiperItem, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import './index.scss'

import childPortrait1 from '../../assets/portrait/child-1.jpg'
import childPortrait2 from '../../assets/portrait/child-2.jpg'
import childPortrait3 from '../../assets/portrait/child-3.jpg'
import childPortrait4 from '../../assets/portrait/child-4.jpg'
import childPortrait5 from '../../assets/portrait/child-5.jpg'
import childPortrait6 from '../../assets/portrait/child-6.jpg'

const portraitSamples = [
  { label: '菠萝宝宝', image: childPortrait3 },
  { label: '甜心菠萝', image: childPortrait1 },
  { label: '元气写真', image: childPortrait2 },
  { label: '快乐时光', image: childPortrait4 },
  { label: '自然抓拍', image: childPortrait5 },
  { label: '童趣探索', image: childPortrait6 },
]

const uploadGuides = [
  { label: '正脸大头图', image: childPortrait1, allowed: true },
  { label: '侧脸照片', image: childPortrait5, allowed: false },
  { label: '模糊照片', image: childPortrait2, blurred: true, allowed: false },
]

export default function PortraitPage() {
  const [activeSample, setActiveSample] = useState(0)
  const [uploadedPhoto, setUploadedPhoto] = useState('')
  const [showUploadRequirements, setShowUploadRequirements] = useState(false)

  useEffect(() => {
    if (process.env.TARO_ENV === 'h5' && typeof window !== 'undefined' && window.parent !== window) {
      window.parent.postMessage({ type: 'xiaotu:preview-view', view: 'portrait' }, '*')
    }
  }, [])

  const goBack = async () => {
    if (process.env.TARO_ENV === 'h5' && typeof window !== 'undefined' && window.parent !== window) {
      window.parent.postMessage({ type: 'xiaotu:preview-view', view: 'home' }, '*')
    }
    try {
      await Taro.navigateBack()
    } catch {
      await Taro.redirectTo({ url: '/pages/index/index' })
    }
  }

  const choosePhoto = async () => {
    try {
      const result = await Taro.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
      })
      if (result.tempFilePaths[0]) {
        setUploadedPhoto(result.tempFilePaths[0])
        setShowUploadRequirements(false)
      }
    } catch {
      // A user cancelling the album or camera picker is an expected outcome.
    }
  }

  const makeSame = () => {
    if (!uploadedPhoto) {
      setShowUploadRequirements(true)
      return
    }
    Taro.setStorageSync('portraitUploadedPhoto', uploadedPhoto)
    Taro.navigateTo({ url: '/pages/result/index' })
  }

  return (
    <View className={`portrait-page ${process.env.TARO_ENV === 'weapp' ? 'portrait-page--weapp' : ''}`}>
      {process.env.TARO_ENV !== 'weapp' && (
        <View className='portrait-status'>
          <Text className='portrait-time'>08:19</Text>
          <View className='portrait-status-icons'>
            <View className='portrait-wifi' />
            <View className='portrait-signal' />
            <View className='portrait-battery'><View /></View>
          </View>
        </View>
      )}

      <View className='portrait-header'>
        <View className='portrait-back' onClick={goBack} aria-label='返回'>
          <View className='portrait-back-chevron' />
        </View>
        <Text className='portrait-title'>定制写真</Text>
        {process.env.TARO_ENV !== 'weapp' && (
          <View className='portrait-capsule'>
            <View className='portrait-dots'><View /><View /><View /></View>
            <View className='portrait-capsule-divider' />
            <View className='portrait-target' />
          </View>
        )}
      </View>

      <View className='portrait-stage'>
        <Swiper
          className='portrait-swiper'
          current={activeSample}
          onChange={(e) => setActiveSample(e.detail.current)}
          circular
        >
          {portraitSamples.map((sample, index) => (
            <SwiperItem key={sample.label || index}>
              <Image className='portrait-image' src={sample.image} mode='widthFix' />
            </SwiperItem>
          ))}
        </Swiper>
      </View>

      <ScrollView className='portrait-sample-scroll' scrollX showScrollbar={false} enhanced>
        <View className='portrait-sample-strip'>
          {portraitSamples.map((sample, index) => (
            <View
              key={sample.label}
              className={`portrait-sample ${activeSample === index ? 'portrait-sample--active' : ''}`}
              onClick={() => setActiveSample(index)}
              aria-label={sample.label}
            >
              <Image src={sample.image} mode='aspectFill' />
            </View>
          ))}
        </View>
      </ScrollView>

      <View className='portrait-footer'>
        <View className='portrait-action-wrap'>
          <View className='portrait-make-button' onClick={makeSame}>做同款</View>
          <View className='portrait-cost'><Text>−2 禾苗</Text></View>
        </View>
        {process.env.TARO_ENV !== 'weapp' && <View className='portrait-safe-bar' />}
      </View>

      {showUploadRequirements && (
        <View className='portrait-modal-mask' onClick={() => setShowUploadRequirements(false)}>
          <View className='portrait-upload-sheet' onClick={(event) => event.stopPropagation()}>
            <View className='portrait-sheet-heading'>
              <View className='portrait-sheet-title-group'>
                <Text className='portrait-sheet-title'>上传要求</Text>
              </View>
              <View className='portrait-sheet-close' onClick={() => setShowUploadRequirements(false)} aria-label='关闭'>×</View>
            </View>

            <View className='portrait-guide-list'>
              {uploadGuides.map((guide) => (
                <View className={`portrait-guide ${guide.allowed ? 'portrait-guide--allowed' : 'portrait-guide--unavailable'}`} key={guide.label}>
                  <View className='portrait-guide-photo'>
                    <Image
                      className={`portrait-guide-image ${guide.blurred ? 'portrait-guide-image--blurred' : ''}`}
                      src={guide.image}
                      mode='aspectFill'
                    />
                    <View className={`portrait-guide-status ${guide.allowed ? 'portrait-guide-status--allowed' : 'portrait-guide-status--unavailable'}`} aria-label={guide.allowed ? '可用' : '不可用'}>
                      {guide.allowed ? '✓' : '×'}
                    </View>
                  </View>
                  <Text className='portrait-guide-label'>{guide.label}</Text>
                </View>
              ))}
            </View>

            <View className='portrait-choose-button' onClick={choosePhoto}>去上传照片</View>
            <Text className='portrait-privacy-note'>照片仅用于生成写真，请选择本人或已获授权的照片</Text>
          </View>
        </View>
      )}
    </View>
  )
}
