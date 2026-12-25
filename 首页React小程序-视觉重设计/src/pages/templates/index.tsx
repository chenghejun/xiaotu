import { useEffect } from 'react'
import Taro from '@tarojs/taro'

export default function TemplatesPage() {
  useEffect(() => {
    void Taro.redirectTo({ url: '/pages/index/index?tab=templates' })
  }, [])

  return null
}
