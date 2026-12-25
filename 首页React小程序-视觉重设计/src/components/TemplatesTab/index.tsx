import { useEffect, useRef, useState } from 'react'
import { Image, ScrollView, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import './index.scss'

import childPortrait1 from '../../assets/portrait/child-1.jpg'
import childPortrait2 from '../../assets/portrait/child-2.jpg'
import childPortrait3 from '../../assets/portrait/child-3.jpg'
import childPortrait4 from '../../assets/portrait/child-4.jpg'
import childPortrait5 from '../../assets/portrait/child-5.jpg'

const sections = [
  { title: '证件照', items: [
    { title: '宝宝清新证件照', image: childPortrait1 },
    { title: '软萌白底肖像', image: childPortrait2 },
    { title: '甜心宝宝纪念照', image: childPortrait1 },
  ] },
  { title: '萌娃特效', items: [
    { title: '菠萝宝宝写真', image: childPortrait3 },
    { title: '元气小宝贝', image: childPortrait2 },
    { title: '菠萝派对日', image: childPortrait4 },
    { title: '小小探险家', image: childPortrait5 },
  ] },
  { title: '特效大片', items: [
    { title: '菠萝星球奇遇', image: childPortrait4 },
    { title: '小小主角登场', image: childPortrait5 },
    { title: '菠萝宝宝写真', image: childPortrait3 },
  ] },
  { title: '孕妇写真', items: [
    { title: '套图名称', image: childPortrait3 },
    { title: '套图名称', image: childPortrait3 },
    { title: '套图名称', image: childPortrait3 },
  ] },
]

type RowTouch = { touches: { clientX: number; clientY: number }[]; changedTouches: { clientX: number; clientY: number }[] }

function TemplateRow({ section, sectionIndex, active }: { section: typeof sections[number]; sectionIndex: number; active: boolean }) {
  const [hint, setHint] = useState(false)
  const [pull, setPull] = useState(0)
  const [dragging, setDragging] = useState(false)
  const edge = useRef(false)
  const armed = useRef(false)
  const viewportWidth = useRef(0)
  const gesture = useRef<{ x: number; y: number; ready: boolean; edge: boolean } | null>(null)
  const suppressClickUntil = useRef(0)
  const returning = useRef<ReturnType<typeof setTimeout>>()
  const navigating = useRef(false)
  const rowId = `templates-row-${sectionIndex}`

  useEffect(() => {
    if (active) Taro.nextTick(() => {
      Taro.createSelectorQuery().select(`#${rowId}`).boundingClientRect(rect => {
        if (rect && !Array.isArray(rect)) viewportWidth.current = rect.width
      }).exec()
    })
    return () => { if (returning.current) clearTimeout(returning.current) }
  }, [active, rowId])

  const openDetails = () => {
    if (navigating.current) return
    navigating.current = true
    void Taro.navigateTo({ url: `/pages/portrait-category/index?category=${encodeURIComponent(section.title)}`, complete: () => { navigating.current = false } })
  }
  const bounce = () => {
    if (returning.current) clearTimeout(returning.current)
    setDragging(false)
    setPull(-22)
    returning.current = setTimeout(() => setPull(0), 100)
  }
  const reachEnd = () => {
    edge.current = true
    armed.current = true
    setHint(true)
    // For trackpad/native scrolling, also show feedback without a touch gesture.
    if (!gesture.current) bounce()
  }
  const touchStart = (event: RowTouch) => {
    const point = event.touches[0]
    if (!point) return
    if (returning.current) clearTimeout(returning.current)
    gesture.current = { x: point.clientX, y: point.clientY, ready: armed.current, edge: edge.current }
    setPull(0)
  }
  const touchMove = (event: RowTouch) => {
    const start = gesture.current
    const point = event.touches[0]
    if (!start || !point) return
    const dx = point.clientX - start.x
    const dy = point.clientY - start.y
    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) suppressClickUntil.current = Date.now() + 400
    if (start.edge && dx < 0 && Math.abs(dx) > Math.abs(dy)) {
      setDragging(true)
      setPull(-Math.min(56, -dx * .32))
    }
  }
  const touchEnd = (event: RowTouch) => {
    const start = gesture.current
    const point = event.changedTouches[0]
    gesture.current = null
    setDragging(false)
    if (!start || !point) { setPull(0); return }
    const dx = point.clientX - start.x
    const dy = point.clientY - start.y
    const swipeLeft = dx < -48 && Math.abs(dx) > Math.abs(dy) * 1.3
    if (start.edge && start.ready && swipeLeft) {
      setPull(0)
      openDetails()
    } else if (edge.current && swipeLeft) {
      armed.current = true
      setHint(true)
      bounce()
    } else setPull(0)
  }

  return (
    <View className='templates-row-frame'>
      <ScrollView
        id={rowId}
        className='templates-row'
        scrollX showScrollbar={false} enhanced bounces={false} lowerThreshold={4}
        onScrollToLower={reachEnd}
        onScroll={event => {
          const { scrollLeft, scrollWidth } = event.detail
          if (viewportWidth.current > 0 && scrollWidth - scrollLeft - viewportWidth.current > 12) {
            edge.current = false
            armed.current = false
            setHint(false)
          }
        }}
        onTouchStart={event => touchStart(event as unknown as RowTouch)}
        onTouchMove={event => touchMove(event as unknown as RowTouch)}
        onTouchEnd={event => touchEnd(event as unknown as RowTouch)}
        onTouchCancel={() => { gesture.current = null; setDragging(false); setPull(0) }}
      >
        <View className={`templates-row-list ${dragging ? 'templates-row-list--dragging' : ''}`} style={{ transform: `translateX(${pull}px)` }}>
          {section.items.map((item, index) => (
            <View className='template-card' key={`${item.title}-${index}`} onClick={() => {
              if (Date.now() > suppressClickUntil.current) void Taro.navigateTo({ url: '/pages/portrait/index' })
            }} aria-label={item.title} data-review-anchor={`template-${sectionIndex}-${index}`}>
              <Image className='template-photo' src={item.image} mode='aspectFill' />
              {section.title !== '证件照' && (
                <View className='template-card-copy'><Text className='template-card-title'>{item.title}</Text></View>
              )}
            </View>
          ))}
          <View className={`templates-row-more ${hint ? 'templates-row-more--ready' : ''}`} onClick={() => {
            if (Date.now() > suppressClickUntil.current) openDetails()
          }} role='button' aria-label={`进入${section.title}详情`}>
            <View className='templates-row-more-icon'><View className='templates-chevron' /></View>
            <Text className='templates-row-more-label'>{hint ? '左滑进入详情' : '查看更多'}</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  )
}

export default function TemplatesTab({ active }: { active: boolean }) {
  const openCategory = (title: string) => Taro.navigateTo({ url: `/pages/portrait-category/index?category=${encodeURIComponent(title)}` })

  return (
    <View className={`templates-page ${process.env.TARO_ENV === 'weapp' ? 'templates-page--weapp' : ''} ${active ? '' : 'page-scroll--hidden'}`}>
      {process.env.TARO_ENV !== 'weapp' && (
        <View className='templates-status'>
          <Text className='templates-time'>15:59</Text>
          <View className='templates-status-icons'><View className='templates-wifi' /><View className='templates-signal' /><View className='templates-battery'><View /></View></View>
        </View>
      )}
      <View className='templates-header'>
        <Text className='templates-title'>写真</Text>
        {process.env.TARO_ENV !== 'weapp' && <View className='templates-capsule'><Text>•••</Text><View /><Text>⊙</Text></View>}
      </View>

      <ScrollView className='templates-content' scrollY showScrollbar={false} enhanced>
        <View className='templates-sections'>
          {sections.map((section, sectionIndex) => (
            <View className='templates-section' key={section.title} data-review-anchor={`template-section-${sectionIndex}`}>
              <View className='templates-section-header' onClick={() => openCategory(section.title)} role='button' aria-label={`查看全部${section.title}`}>
                <View className='templates-section-heading'>
                  <View className='templates-section-accent' aria-hidden />
                  <Text className='templates-section-title'>{section.title}</Text>
                </View>
                <View className='templates-section-entry' aria-hidden><View className='templates-chevron' /></View>
              </View>
              <TemplateRow section={section} sectionIndex={sectionIndex} active={active} />
            </View>
          ))}
        </View>
      </ScrollView>

    </View>
  )
}
