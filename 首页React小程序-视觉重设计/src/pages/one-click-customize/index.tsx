import { useState } from 'react'
import { Button, Image, Input, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import CustomizationShell from '../../components/CustomizationShell'
import coasterPhoto from '../../assets/customization/cat-coaster.jpg'
import dressPhoto from '../../assets/product-detail/hero.jpg'
import './index.scss'

const products = [
  { id: 'coaster', label: '猫咪定制杯垫', desc: '哑光皮革 · 防滑隔热', image: coasterPhoto },
  { id: 'dress', label: '印花棉绸旗袍', desc: '天然棉绸 · 透气垂坠', image: dressPhoto },
]

export default function OneClickCustomizePage({ previewId = 'one-click-customize' }: { previewId?: string }) {
  const params = Taro.getCurrentInstance().router?.params
  const editing = params?.edit === '1'
  const [photo, setPhoto] = useState(editing ? coasterPhoto : '')
  const [product, setProduct] = useState(params?.product === 'dress' ? products[1] : editing ? products[0] : null)
  const [reference, setReference] = useState('')
  const [replacementText, setReplacementText] = useState('')
  const [showProducts, setShowProducts] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const ready = Boolean(photo && product)

  const chooseImage = async (target: 'photo' | 'reference') => {
    if (choosing) return
    setChoosing(true)
    try {
      const result = await Taro.chooseImage({ count: 1, sizeType: ['compressed'], sourceType: ['album', 'camera'] })
      const image = result.tempFilePaths[0]
      if (image) {
        if (target === 'photo') setPhoto(image)
        else setReference(image)
      }
    } catch (error) {
      if (!/cancel/i.test(String((error as { errMsg?: string })?.errMsg || error))) {
        Taro.showToast({ title: '未能读取图片，请重试', icon: 'none' })
      }
    } finally {
      setChoosing(false)
    }
  }

  const generate = () => {
    if (!ready) {
      if (!photo) Taro.showToast({ title: '请先上传定制图片', icon: 'none' })
      else if (!product) Taro.showToast({ title: '请选择定制商品', icon: 'none' })
      return
    }
    Taro.showModal({
      title: '生成服务待接入',
      content: '定制图片、商品和文字已准备好，接入生成服务后即可生成定制效果。',
      showCancel: false,
      confirmText: '知道了',
      confirmColor: '#FF5500',
    })
  }

  const footer = (
    <View className='one-click-footer-dock'>
      <View
        className={`one-click-generate ${ready ? 'one-click-generate--ready' : 'one-click-generate--disabled'}`}
        onClick={generate}
      >
        <Text className='one-click-generate-text'>立即生成</Text>
      </View>
    </View>
  )

  return (
    <CustomizationShell
      title='一键定制'
      previewId={previewId}
      backUrl='/pages/product-detail/index'
      className='one-click-page'
      footer={footer}
    >
      <View className='one-click-content'>
        {/* 双槽资产选择区 */}
        <View className='one-click-slots-grid'>
          {/* 左槽：商品载体 */}
          <View className='one-click-slot-card' onClick={() => setShowProducts(true)}>
            <View className='one-click-slot-header'>
              <View className='one-click-slot-header-left'>
                <Text className='one-click-slot-title'>商品载体</Text>
              </View>
              <Text className='one-click-slot-arrow'>›</Text>
            </View>

            <View className={`one-click-slot-well ${product ? 'one-click-slot-well--filled' : ''}`}>
              {product ? (
                <View className='one-click-slot-content'>
                  <Image className='one-click-slot-photo' src={product.image} mode='aspectFill' />
                  <View className='one-click-slot-caption'>
                    <Text className='one-click-slot-name'>{product.label}</Text>
                  </View>
                </View>
              ) : (
                <View className='one-click-slot-placeholder'>
                  <View className='one-click-slot-plus'>+</View>
                  <Text className='one-click-slot-tip'>选择商品</Text>
                </View>
              )}
            </View>
          </View>

          {/* 右槽：图案参考 */}
          <View className='one-click-slot-card' onClick={() => chooseImage('reference')}>
            <View className='one-click-slot-header'>
              <View className='one-click-slot-header-left'>
                <Text className='one-click-slot-title'>图案参考</Text>
              </View>
              <Text className='one-click-slot-arrow'>›</Text>
            </View>

            <View className={`one-click-slot-well ${reference ? 'one-click-slot-well--filled' : ''}`}>
              {reference ? (
                <View className='one-click-slot-content'>
                  <Image className='one-click-slot-photo' src={reference} mode='aspectFill' />
                  <View className='one-click-slot-caption'>
                    <Text className='one-click-slot-name'>风格参考已载入</Text>
                  </View>
                </View>
              ) : (
                <View className='one-click-slot-placeholder'>
                  <View className='one-click-slot-plus'>+</View>
                  <Text className='one-click-slot-tip'>添加参考</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* 核心画布区域 */}
        <View className={`one-click-canvas ${photo ? 'one-click-canvas--filled' : ''}`}>
          {photo ? (
            <View className='one-click-canvas-preview' onClick={() => chooseImage('photo')}>
              <Image className='one-click-canvas-img' src={photo} mode='aspectFit' />
              <View className='one-click-canvas-status'>
                <View className='one-click-status-dot' />
                <Text>已载入定制画布</Text>
              </View>
              <View className='one-click-canvas-change-btn'>
                <svg className='one-click-change-svg' viewBox='0 0 16 16' fill='none' xmlns='http://www.w3.org/2000/svg'>
                  <path d='M11.3 2a1.88 1.88 0 0 1 2.7 2.7L5 13.7 2 14l.3-3L11.3 2z' stroke='currentColor' strokeWidth='1.3' strokeLinecap='round' strokeLinejoin='round' />
                </svg>
                <Text>更换图片</Text>
              </View>
            </View>
          ) : (
            <View className='one-click-canvas-empty' onClick={() => chooseImage('photo')}>
              <View className='one-click-canvas-icon-wrap'>
                <svg className='one-click-canvas-svg' viewBox='0 0 48 48' fill='none' xmlns='http://www.w3.org/2000/svg'>
                  <rect x='6' y='10' width='36' height='28' rx='8' fill='#FFF3EB' stroke='#FFD2BE' strokeWidth='1.5' strokeDasharray='3 3' />
                  <circle cx='18' cy='20' r='3.5' fill='#FFB28C' />
                  <path d='M11 33l9-10 7 8 6-6 9 8' stroke='#FF5500' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' />
                  <circle cx='34' cy='14' r='7' fill='#FF5500' />
                  <path d='M34 11v6M31 14h6' stroke='#FFFFFF' strokeWidth='1.8' strokeLinecap='round' />
                </svg>
              </View>
              <Text className='one-click-canvas-title'>上传定制图片</Text>
              <Text className='one-click-canvas-sub'>支持人像、宠物或画作</Text>
              <View className='one-click-canvas-action'>
                <Text className='one-click-canvas-action-plus'>+</Text>
                <Text>点击上传</Text>
              </View>
            </View>
          )}
        </View>

        {/* 文字替换卡片 */}
        <View className='one-click-text-card'>
          <View className='one-click-text-icon'>
            <svg viewBox='0 0 18 18' fill='none' xmlns='http://www.w3.org/2000/svg' className='one-click-text-svg'>
              <path d='M3 4h12M9 4v10M6 14h6' stroke='currentColor' strokeWidth='1.6' strokeLinecap='round' />
            </svg>
          </View>
          <View className='one-click-text-input-wrap'>
            <View className='one-click-text-labels'>
              <Text className='one-click-text-title'>印花文字</Text>
              <Text className='one-click-text-origin'>原词: “happy”</Text>
            </View>
            <Input
              className='one-click-text-input'
              type='text'
              value={replacementText}
              maxlength={30}
              placeholder='输入替换文字（如: lucky / 名字）'
              placeholderClass='one-click-text-placeholder'
              onInput={event => setReplacementText(event.detail.value)}
              adjustPosition
              cursorSpacing={100}
            />
          </View>
          {replacementText && (
            <View className='one-click-text-clear' onClick={() => setReplacementText('')}>
              ✕
            </View>
          )}
        </View>
      </View>

      {/* 选择商品弹出半屏抽屉 */}
      {showProducts && (
        <View className='one-click-modal' onClick={() => setShowProducts(false)}>
          <View className='one-click-sheet' onClick={event => event.stopPropagation()}>
            <View className='one-click-sheet-handle' />
            <View className='one-click-sheet-heading'>
              <Text>选择商品载体</Text>
              <Button className='one-click-sheet-close' onClick={() => setShowProducts(false)} aria-label='关闭'>
                ×
              </Button>
            </View>
            <View className='one-click-product-options'>
              {products.map(item => (
                <View
                  key={item.id}
                  className={`one-click-product-option ${product?.id === item.id ? 'one-click-product-option--selected' : ''}`}
                  onClick={() => {
                    setProduct(item)
                    setShowProducts(false)
                  }}
                >
                  <Image className='one-click-product-thumb' src={item.image} mode='aspectFill' />
                  <View className='one-click-product-meta'>
                    <Text className='one-click-product-label'>{item.label}</Text>
                    <Text className='one-click-product-desc'>{item.desc}</Text>
                  </View>
                  <View className='one-click-product-radio'>
                    {product?.id === item.id && <View className='one-click-product-radio-inner' />}
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}
    </CustomizationShell>
  )
}
