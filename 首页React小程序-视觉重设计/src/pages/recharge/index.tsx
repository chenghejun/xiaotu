import { useEffect, useState } from 'react'
import { Image, ScrollView, Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import sproutImage from '../../assets/recharge/sprout.png'
import './index.scss'

const packages = [
  { points: 100, price: '9.9', save: '' },
  { points: 500, price: '19.9', recommended: true, save: '省 ¥5' },
  { points: 1000, price: '29.9', save: '省 ¥20' },
]

const previewUsageRecords = [
  { id: 'recharge', title: '禾苗充值', time: '11月03日 11:08', points: 100 },
  { id: 'spring', title: '写真生成', time: '11月03日 10:26', points: -2 },
  { id: 'garden', title: '写真生成', time: '11月02日 16:48', points: -2 },
  { id: 'birthday', title: '写真生成', time: '10月31日 09:12', points: -2 },
]

export default function RechargePage() {
  const { params } = useRouter()
  const hasUsageRecords = params.history === 'records'
  const [selectedPoints, setSelectedPoints] = useState(100)
  const selectedPackage = packages.find(item => item.points === selectedPoints) || packages[0]

  useEffect(() => {
    if (process.env.TARO_ENV === 'h5' && typeof window !== 'undefined' && window.parent !== window) {
      window.parent.postMessage({ type: 'xiaotu:preview-view', view: hasUsageRecords ? 'recharge-history' : 'recharge' }, '*')
    }
  }, [hasUsageRecords])

  const goBack = async () => {
    try {
      await Taro.navigateBack()
    } catch {
      await Taro.redirectTo({ url: '/pages/index/index?tab=profile' })
    }
  }

  return (
    <View className={`recharge-page ${process.env.TARO_ENV === 'weapp' ? 'recharge-page--weapp' : ''}`}>
      {process.env.TARO_ENV !== 'weapp' && (
        <View className='recharge-status'>
          <Text className='recharge-time'>15:54</Text>
          <View className='recharge-status-icons'><View className='recharge-wifi' /><View className='recharge-signal' /><View className='recharge-battery'><View /></View></View>
        </View>
      )}
      <View className='recharge-header'>
        <View className='recharge-back' onClick={goBack} aria-label='返回'><View /></View>
        <Text className='recharge-title'>禾苗充值</Text>
        {process.env.TARO_ENV !== 'weapp' && <View className='recharge-capsule'><Text>•••</Text><View /><Text>⊙</Text></View>}
      </View>

      <ScrollView className='recharge-content' scrollY>
        <View className='recharge-balance'>
          <View className='recharge-balance-main'>
            <View className='recharge-balance-copy'>
              <Text className='recharge-balance-number'>900</Text>
              <Text className='recharge-balance-unit'>禾苗</Text>
            </View>
            <Image className='recharge-balance-art' src={sproutImage} mode='aspectFit' aria-hidden />
          </View>
        </View>

        <View className='recharge-section recharge-packages-section'>
          <View className='recharge-section-heading'>
            <Text className='recharge-section-title'>补充创作禾苗</Text>
            <View className='recharge-section-badge'>
              <View className='recharge-section-badge-dot' />
              <Text>限时加赠</Text>
            </View>
          </View>
          <View className='recharge-packages'>
            {packages.map(item => {
              const isSelected = selectedPoints === item.points
              return (
                <View
                  key={item.points}
                  className={`recharge-package ${isSelected ? 'recharge-package--selected' : ''}`}
                  onClick={() => setSelectedPoints(item.points)}
                >
                  {item.recommended && (
                    <View className='recharge-package-badge'>
                      <Text>最受欢迎</Text>
                    </View>
                  )}

                  <View className='recharge-package-body'>
                    <View className='recharge-package-points-row'>
                      <Text className='recharge-package-points-num'>{item.points}</Text>
                      <Text className='recharge-package-points-unit'>禾苗</Text>
                    </View>

                    <View className='recharge-package-price-row'>
                      <Text className='recharge-package-currency'>¥</Text>
                      <Text className='recharge-package-price-num'>{item.price}</Text>
                    </View>

                    {item.save ? (
                      <View className='recharge-package-tag recharge-package-tag--highlight'>
                        <Text>{item.save}</Text>
                      </View>
                    ) : (
                      <View className='recharge-package-tag recharge-package-tag--muted'>
                        <Text>日常体验</Text>
                      </View>
                    )}
                  </View>
                </View>
              )
            })}
          </View>
        </View>

        <View className='recharge-section recharge-history-section'>
          <View className='recharge-section-heading'>
            <Text className='recharge-section-title'>禾苗使用记录</Text>
          </View>
          {hasUsageRecords ? (
            <View className='recharge-record-card' data-review-anchor='recharge-usage-records'>
              {previewUsageRecords.map(record => (
                <View className='recharge-record' key={record.id}>
                  <View className='recharge-record-icon' aria-hidden>
                    <View className='recharge-balance-note-icon'><View /><View /></View>
                  </View>
                  <View className='recharge-record-copy'>
                    <Text className='recharge-record-title'>{record.title}</Text>
                    <Text className='recharge-record-detail'>{record.time}</Text>
                  </View>
                  <Text className={`recharge-record-points ${record.points > 0 ? 'recharge-record-points--credit' : ''}`}>
                    {record.points > 0 ? '+' : ''}{record.points} 禾苗
                  </Text>
                </View>
              ))}
            </View>
          ) : <View className='recharge-empty-card'>
            <View className='recharge-empty-icon'>
              <svg className='recharge-empty-svg' viewBox='0 0 54 54' fill='none' xmlns='http://www.w3.org/2000/svg'>
                <circle cx='27' cy='27' r='24' fill='#FFF3EB' />
                <rect x='16' y='14' width='22' height='26' rx='4' fill='#FFFFFF' stroke='#FFD2BE' strokeWidth='1.5' />
                <line x1='21' y1='20' x2='33' y2='20' stroke='#E7E9ED' strokeWidth='2' strokeLinecap='round' />
                <line x1='21' y1='26' x2='29' y2='26' stroke='#E7E9ED' strokeWidth='2' strokeLinecap='round' />
                <line x1='21' y1='32' x2='26' y2='32' stroke='#E7E9ED' strokeWidth='2' strokeLinecap='round' />
                <circle cx='32' cy='32' r='4.5' fill='#FF5500' />
                <path d='M30.5 32.2L31.6 33.3L33.7 31' stroke='#FFFFFF' strokeWidth='1.2' strokeLinecap='round' strokeLinejoin='round' />
                <path d='M39 12L39.8 14.2L42 15L39.8 15.8L39 18L38.2 15.8L36 15L38.2 14.2L39 12Z' fill='#FF8C52' />
              </svg>
            </View>
            <View className='recharge-empty-body'>
              <Text className='recharge-empty-title'>暂无使用记录</Text>
            </View>
          </View>}
        </View>
      </ScrollView>

      <View className='recharge-footer'>
        <View className='recharge-total'>
          <Text className='recharge-total-label'>本次充值</Text>
          <Text className='recharge-total-price'>¥{selectedPackage.price}<Text> / {selectedPackage.points} 禾苗</Text></Text>
        </View>
        <View className='recharge-buy-button' onClick={() => Taro.showToast({ title: '支付流程待接入', icon: 'none' })}>
          <Text>立即购买</Text>
        </View>
        {process.env.TARO_ENV !== 'weapp' && <View className='recharge-safe-bar' />}
      </View>
    </View>
  )
}
