import { ReactNode } from 'react'
import { Button, Image, ScrollView, Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import './index.scss'

interface Props {
  title: string
  previewId: string
  backUrl: string
  className?: string
  avatar?: string
  footer?: ReactNode
  scrollContent?: boolean
  onBack?: () => void
  children: ReactNode
}

export default function CustomizationShell({ title, previewId, backUrl, className = '', avatar, footer, scrollContent = true, onBack, children }: Props) {
  const isWeapp = process.env.TARO_ENV === 'weapp'
  const statusBarHeight = isWeapp ? Taro.getSystemInfoSync().statusBarHeight || 0 : 0

  useDidShow(() => {
    if (process.env.TARO_ENV === 'h5' && typeof window !== 'undefined' && window.parent !== window) {
      window.parent.postMessage({ type: 'xiaotu:preview-view', view: previewId }, '*')
    }
  })

  const goBack = async () => {
    if (onBack) {
      onBack()
      return
    }
    try {
      await Taro.navigateBack()
    } catch {
      await Taro.redirectTo({ url: backUrl })
    }
  }

  return (
    <View className={`custom-shell ${isWeapp ? 'custom-shell--weapp' : ''} ${footer ? 'custom-shell--with-footer' : ''} ${className}`} style={isWeapp ? { paddingTop: `${statusBarHeight}px` } : undefined}>
      {!isWeapp && <View className='custom-shell-status'>
        <Text>9:41</Text>
        <View className='custom-shell-system-icons'><View className='custom-shell-signal'><View /><View /><View /><View /></View><View className='custom-shell-wifi' /><View className='custom-shell-battery'><View /></View></View>
      </View>}
      <View className='custom-shell-header'>
        <Button className='custom-shell-back' onClick={goBack} aria-label='返回'><View /></Button>
        <View className={`custom-shell-heading ${avatar ? 'custom-shell-heading--project' : ''}`}>
          {avatar && <Image className='custom-shell-avatar' src={avatar} mode='aspectFill' />}
          <Text>{title}</Text>
        </View>
        {!isWeapp && <View className='custom-shell-capsule'><View className='custom-shell-dots'><View /><View /><View /></View><View className='custom-shell-capsule-rule' /><View className='custom-shell-target'><View /></View></View>}
      </View>
      {scrollContent ? <ScrollView className='custom-shell-scroll' scrollY showScrollbar={false}>
        {children}
      </ScrollView> : <View className='custom-shell-scroll'>{children}</View>}
      {footer && <View className='custom-shell-footer'>{footer}</View>}
      {!isWeapp && <View className='custom-shell-safe-area'><View /></View>}
    </View>
  )
}
