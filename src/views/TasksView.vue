<script setup>
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ListFilter, Search } from '@lucide/vue'

import EmptyState from '@/components/common/EmptyState.vue'
import TaskGroup from '@/components/todo/TaskGroup.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DATE_RANGES, PRIORITIES, SORT_OPTIONS, TASK_VIEWS } from '@/lib/task-meta'
import { useTaskStore } from '@/stores/taskStore'
import { useUiStore } from '@/stores/uiStore'

const ALL = 'all'

const store = useTaskStore()
const ui = useUiStore()
const route = useRoute()
const router = useRouter()

// 从 URL 还原筛选条件，便于分享和刷新后保持视图。
// 只覆盖 URL 中出现的条件，未出现的保持 Store 默认值（来自用户设置）。
const query = route.query
const patch = {}
if (TASK_VIEWS.some((item) => item.value === query.view)) patch.view = query.view
if (typeof query.q === 'string') patch.search = query.q
if (PRIORITIES.some((item) => item.value === query.priority)) patch.priority = query.priority
if (typeof query.category === 'string' && store.categoryMap.has(query.category)) {
  patch.categoryId = query.category
}
if (DATE_RANGES.some((item) => item.value === query.date)) patch.dateRange = query.date
if (SORT_OPTIONS.some((item) => item.value === query.sort)) patch.sort = query.sort
if (Object.keys(patch).length) store.setFilters(patch)

// 全局快捷键 / 请求搜索时，把焦点交给搜索框。
// 页面刚挂载时元素还不存在，所以挂载后也要消费一次。
function consumeSearchFocus() {
  if (!ui.searchFocusPending) return
  ui.searchFocusPending = false
  document.getElementById('task-search')?.focus()
}

watch(() => ui.searchFocusPending, consumeSearchFocus)
onMounted(consumeSearchFocus)

let timer = null
watch(
  () => store.filters,
  (filters) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      const next = {}
      if (filters.view !== 'all') next.view = filters.view
      if (filters.search.trim()) next.q = filters.search.trim()
      if (filters.priority !== ALL) next.priority = filters.priority
      if (filters.categoryId !== ALL) next.category = filters.categoryId
      if (filters.dateRange !== ALL) next.date = filters.dateRange
      if (filters.sort !== 'due') next.sort = filters.sort
      router.replace({ query: next })
    }, 250)
  },
  { deep: true }
)
onBeforeUnmount(() => clearTimeout(timer))

const emptyTitle = computed(() => {
  if (store.hasActiveFilters) return '没有匹配的任务'
  if (store.filters.view === 'completed') return '还没有已完成的任务'
  if (store.filters.view === 'pending') return '没有未完成的任务'
  return '还没有任务'
})

const emptyDescription = computed(() =>
  store.hasActiveFilters ? '试着调整搜索词或筛选条件。' : '新建一条任务开始记录。'
)
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-col gap-3">
      <Tabs v-model="store.filters.view" class="gap-0">
        <TabsList variant="line" class="w-full justify-start">
          <TabsTrigger v-for="view in TASK_VIEWS" :key="view.value" :value="view.value">
            {{ view.label }}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div class="relative min-w-0 flex-1">
          <Label for="task-search" class="sr-only">搜索任务</Label>
          <Search
            class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="task-search"
            v-model="store.filters.search"
            type="search"
            name="search"
            class="pl-8"
            placeholder="搜索任务标题、描述或分类…"
            autocomplete="off"
            aria-keyshortcuts="/"
          />
        </div>

        <div class="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Select v-model="store.filters.priority">
            <SelectTrigger class="w-full sm:w-auto" aria-label="按优先级筛选">
              <SelectValue placeholder="优先级" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="ALL">全部优先级</SelectItem>
              <SelectItem v-for="item in PRIORITIES" :key="item.value" :value="item.value">
                {{ item.label }}优先级
              </SelectItem>
            </SelectContent>
          </Select>

          <Select v-model="store.filters.dateRange">
            <SelectTrigger class="w-full sm:w-auto" aria-label="按日期筛选">
              <SelectValue placeholder="日期" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="item in DATE_RANGES" :key="item.value" :value="item.value">
                {{ item.label }}
              </SelectItem>
            </SelectContent>
          </Select>

          <Select v-model="store.filters.categoryId">
            <SelectTrigger class="w-full sm:w-auto" aria-label="按分类筛选">
              <SelectValue placeholder="分类" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="ALL">全部分类</SelectItem>
              <SelectItem
                v-for="category in store.categories"
                :key="category.id"
                :value="category.id"
              >
                <span class="flex items-center gap-2">
                  <span
                    class="size-2 rounded-full"
                    :style="{ backgroundColor: category.color }"
                    aria-hidden="true"
                  />
                  {{ category.name }}
                </span>
              </SelectItem>
            </SelectContent>
          </Select>

          <Select v-model="store.filters.sort">
            <SelectTrigger class="w-full sm:w-auto" aria-label="排序方式">
              <SelectValue placeholder="排序" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="item in SORT_OPTIONS" :key="item.value" :value="item.value">
                {{ item.label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <p
        v-if="store.hasActiveFilters"
        class="flex items-center gap-2 px-2 text-xs text-muted-foreground sm:px-3"
      >
        <span>共 {{ store.filteredTasks.length }} 个结果</span>
        <Button variant="ghost" size="xs" @click="store.resetFilters()">清除筛选</Button>
      </p>
    </div>

    <div v-if="store.groupedTasks.length" class="flex flex-col gap-4">
      <TaskGroup
        v-for="group in store.groupedTasks"
        :key="group.key"
        :label="group.label"
        :tasks="group.tasks"
      />
    </div>

    <EmptyState
      v-else
      :icon="ListFilter"
      :title="emptyTitle"
      :description="emptyDescription"
    >
      <Button v-if="store.hasActiveFilters" variant="outline" size="sm" @click="store.resetFilters()">
        清除筛选
      </Button>
      <Button v-else size="sm" @click="ui.openNewTask()">新建任务</Button>
    </EmptyState>
  </div>
</template>
