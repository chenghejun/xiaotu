import { View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import OneClickCustomizePage from '../one-click-customize'
import PurchasePointsDialog from '../../components/PurchasePointsDialog'

export default function PurchasePointsPage() {
  const close = async () => {
    if (Taro.getCurrentPages().length <= 1) {
      await Taro.redirectTo({ url: '/pages/one-click-customize/index' })
      return
    }
    try {
      await Taro.navigateBack()
    } catch {
      await Taro.redirectTo({ url: '/pages/one-click-customize/index' })
    }
  }

  return (
    <View>
      <View aria-hidden><OneClickCustomizePage previewId='purchase-points' /></View>
      <PurchasePointsDialog onClose={close} />
    </View>
  )
}
