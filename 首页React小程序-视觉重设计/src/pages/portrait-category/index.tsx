import { useState } from 'react'
import { Button, Image, ScrollView, Text, View } from '@tarojs/components'
import Taro, { useDidHide, useRouter } from '@tarojs/taro'
import CustomizationShell from '../../components/CustomizationShell'
import portrait from '../../assets/portrait/child-3.jpg'
import './index.scss'

type FilterKey = 'gender' | 'scene' | 'age' | 'style' | 'outfit' | 'background'
type Filters = Record<FilterKey, string>

const filterGroups: { key: FilterKey; label: string; options: string[] }[] = [
  { key: 'gender', label: '性别', options: ['男孩', '女孩'] },
  { key: 'scene', label: '场景', options: ['入学证件', '日常纪念', '节日主题'] },
  { key: 'age', label: '年龄', options: ['0–1岁', '1–3岁', '3–6岁'] },
  { key: 'style', label: '风格', options: ['清新自然', '软萌可爱', '活力童趣'] },
  { key: 'outfit', label: '服装', options: ['水果套装', '日常便装', '节日礼服'] },
  { key: 'background', label: '背景', options: ['纯色背景', '自然场景', '主题布景'] },
]
const emptyFilters: Filters = { gender: '', scene: '', age: '', style: '', outfit: '', background: '' }
const categoryTitles = ['证件照', '萌娃特效', '特效大片', '孕妇写真']

function categoryTitle(value?: string) {
  try {
    const decoded = decodeURIComponent(value || '')
    return categoryTitles.find(category => category === decoded) || '证件照'
  } catch {
    return '证件照'
  }
}

// Prototype covers and names are retained. Metadata demonstrates local filtering;
// replace these entries with the catalog response when the service is connected.
const templates = [
  { id: 'template-1', gender: '男孩', scene: '入学证件', age: '0–1岁', style: '清新自然', outfit: '水果套装', background: '纯色背景' },
  { id: 'template-2', gender: '女孩', scene: '入学证件', age: '1–3岁', style: '软萌可爱', outfit: '日常便装', background: '纯色背景' },
  { id: 'template-3', gender: '女孩', scene: '日常纪念', age: '0–1岁', style: '软萌可爱', outfit: '水果套装', background: '自然场景' },
  { id: 'template-4', gender: '男孩', scene: '日常纪念', age: '1–3岁', style: '清新自然', outfit: '日常便装', background: '自然场景' },
  { id: 'template-5', gender: '男孩', scene: '节日主题', age: '3–6岁', style: '活力童趣', outfit: '节日礼服', background: '主题布景' },
  { id: 'template-6', gender: '女孩', scene: '节日主题', age: '3–6岁', style: '活力童趣', outfit: '水果套装', background: '主题布景' },
]

export default function PortraitCategoryPage() {
  const { params } = useRouter()
  const title = categoryTitle(params.category)
  const [filters, setFilters] = useState<Filters>(emptyFilters)
  const [expandedFilter, setExpandedFilter] = useState<FilterKey | null>(null)
  const group = filterGroups.find(item => item.key === expandedFilter)
  const visibleTemplates = templates.filter(template => filterGroups.every(({ key }) => !filters[key] || template[key] === filters[key]))
  const filterSignature = filterGroups.map(({ key }) => filters[key]).join('|')

  useDidHide(() => setExpandedFilter(null))

  const selectOption = (key: FilterKey, value: string) => {
    setFilters(previous => ({ ...previous, [key]: value }))
    setExpandedFilter(null)
  }

  return (
    <CustomizationShell
      title={title}
      previewId='portrait-category'
      backUrl='/pages/index/index?tab=templates'
      className='portrait-category-page'
      scrollContent={false}
    >
      <View className='portrait-category-layout'>
        <ScrollView
          className='portrait-category-filters'
          scrollX
          showScrollbar={false}
          enhanced
          data-review-anchor='portrait-category-filters'
        >
          <View className='portrait-category-filter-list'>
            {filterGroups.map(({ key, label }) => (
              <Button
                key={key}
                className={`portrait-category-filter ${filters[key] ? 'portrait-category-filter--selected' : ''} ${expandedFilter === key ? 'portrait-category-filter--open' : ''}`}
                onClick={() => setExpandedFilter(previous => previous === key ? null : key)}
                aria-label={`${label}：${filters[key] || '不限'}`}
                aria-expanded={expandedFilter === key}
                data-review-anchor={`category-filter-${key}`}
              >
                <Text>{filters[key] || label}</Text>
                <View className='portrait-category-down' />
              </Button>
            ))}
          </View>
        </ScrollView>

        <ScrollView id='portrait-category-gallery' className='portrait-category-gallery' scrollY showScrollbar={false} key={filterSignature}>
          {visibleTemplates.length ? <View className='portrait-category-grid'>
            {visibleTemplates.map((template, index) => (
              <Button
                key={template.id}
                className='portrait-category-card'
                onClick={() => Taro.navigateTo({ url: '/pages/portrait/index' })}
                aria-label={`查看${title}套图${index + 1}`}
                data-review-anchor={`category-${template.id}`}
              >
                <View className='portrait-category-media'>
                  <Image className='portrait-category-photo' src={portrait} mode='aspectFill' />
                </View>
                <View className='portrait-category-caption'>
                  <Text className='portrait-category-caption-title'>套图名称</Text>
                </View>
              </Button>
            ))}
          </View> : <View className='portrait-category-empty'>
            <Text className='portrait-category-empty-title'>暂无符合条件的套图</Text>
            <Text className='portrait-category-empty-note'>试试其他筛选条件</Text>
            <Button className='portrait-category-reset' onClick={() => setFilters(emptyFilters)}>重置筛选</Button>
          </View>}
        </ScrollView>

        {group && <View className='portrait-category-dropdown-layer'>
          <View className='portrait-category-scrim' onClick={() => setExpandedFilter(null)} aria-label='收起筛选' />
          <View className='portrait-category-dropdown' data-review-anchor={`category-options-${group.key}`}>
            <View className='portrait-category-options'>
              {['', ...group.options].map(value => (
                <Button
                  key={value || 'all'}
                  className={`portrait-category-option ${filters[group.key] === value ? 'portrait-category-option--selected' : ''}`}
                  onClick={() => selectOption(group.key, value)}
                  aria-pressed={filters[group.key] === value}
                >
                  <Text>{value || '不限'}</Text>
                  {filters[group.key] === value && <View className='portrait-category-option-check' aria-hidden />}
                </Button>
              ))}
            </View>
          </View>
        </View>}
      </View>
    </CustomizationShell>
  )
}
