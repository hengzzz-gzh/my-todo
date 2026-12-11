export const PRIORITIES = [
  { value: 'high', label: '高', description: '需要优先处理' },
  { value: 'medium', label: '中', description: '正常排期' },
  { value: 'low', label: '低', description: '有空再做' }
]

export const PRIORITY_LABELS = {
  high: '高优先级',
  medium: '中优先级',
  low: '低优先级'
}

export const TASK_VIEWS = [
  { value: 'all', label: '全部' },
  { value: 'today', label: '今日' },
  { value: 'pending', label: '未完成' },
  { value: 'completed', label: '已完成' }
]

export const DATE_RANGES = [
  { value: 'all', label: '全部日期' },
  { value: 'today', label: '今天到期' },
  { value: 'week', label: '未来 7 天' },
  { value: 'overdue', label: '已逾期' },
  { value: 'none', label: '无截止日期' }
]

export const SORT_OPTIONS = [
  { value: 'due', label: '按截止日期' },
  { value: 'priority', label: '按优先级' },
  { value: 'created', label: '按创建时间' }
]

export const CATEGORY_COLORS = [
  { id: 'azure', label: '蔚蓝', value: '#4c8df6' },
  { id: 'violet', label: '紫罗兰', value: '#8b7cf6' },
  { id: 'mint', label: '薄荷', value: '#34c39a' },
  { id: 'amber', label: '琥珀', value: '#e5a93c' },
  { id: 'coral', label: '珊瑚', value: '#f2644e' },
  { id: 'pink', label: '玫红', value: '#e06fa8' },
  { id: 'cyan', label: '青蓝', value: '#2bb8d6' },
  { id: 'slate', label: '石板灰', value: '#7c8594' }
]
