import { formatDueLabel, offsetDateStr } from '@/lib/format'

const PRIORITY_MAP = {
  高: 'high',
  中: 'medium',
  低: 'low',
  high: 'high',
  medium: 'medium',
  low: 'low'
}

const PRIORITY_LABEL = { high: '高', medium: '中', low: '低' }

// 顺序敏感：长关键词在前
const DATE_KEYWORDS = [
  { pattern: '大后天', offset: 3 },
  { pattern: '后天', offset: 2 },
  { pattern: '明天', offset: 1 },
  { pattern: '今天', offset: 0 },
  { pattern: '下周', offset: 7 }
]

export function parseQuickAdd(input, categories = []) {
  let title = input ?? ''
  let priority = 'medium'
  let categoryId = null
  let dueDate = null
  const tokens = []

  const priorityMatch = title.match(/!(高|中|低|high|medium|low)/i)
  if (priorityMatch) {
    priority = PRIORITY_MAP[priorityMatch[1].toLowerCase()]
    tokens.push({ type: 'priority', label: `优先级 ${PRIORITY_LABEL[priority]}` })
    title = title.replace(priorityMatch[0], ' ')
  }

  const categoryMatch = title.match(/#([^\s#!]+)/)
  if (categoryMatch) {
    const keyword = categoryMatch[1].toLowerCase()
    const category = categories.find(
      (item) =>
        item.name.toLowerCase() === keyword || item.name.toLowerCase().includes(keyword)
    )
    // 匹配不到分类时保留原文，避免吞掉用户输入
    if (category) {
      categoryId = category.id
      tokens.push({
        type: 'category',
        label: `分类 ${category.name}`,
        color: category.color
      })
      title = title.replace(categoryMatch[0], ' ')
    }
  }

  const relativeMatch = title.match(/(\d+)\s*天后/)
  if (relativeMatch) {
    dueDate = offsetDateStr(Number(relativeMatch[1]))
    tokens.push({ type: 'date', label: `日期 ${formatDueLabel(dueDate)}` })
    title = title.replace(relativeMatch[0], ' ')
  } else {
    for (const item of DATE_KEYWORDS) {
      if (!title.includes(item.pattern)) continue
      dueDate = offsetDateStr(item.offset)
      tokens.push({ type: 'date', label: `日期 ${formatDueLabel(dueDate)}` })
      title = title.replace(item.pattern, ' ')
      break
    }
  }

  return {
    title: title.replace(/\s+/g, ' ').trim(),
    priority,
    categoryId,
    dueDate,
    tokens
  }
}
