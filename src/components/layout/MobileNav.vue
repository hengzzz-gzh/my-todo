<script setup>
import { useRoute } from 'vue-router'
import { CalendarDays, ChartColumn, Inbox, ListTodo, Settings } from '@lucide/vue'

const route = useRoute()

const items = [
  { to: '/', label: '今日', icon: Inbox },
  { to: '/tasks', label: '任务', icon: ListTodo },
  { to: '/calendar', label: '日历', icon: CalendarDays },
  { to: '/statistics', label: '统计', icon: ChartColumn },
  { to: '/settings', label: '设置', icon: Settings }
]

function isActive(to) {
  return route.path === to
}
</script>

<template>
  <nav
    class="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 backdrop-blur-md md:hidden"
    aria-label="底部导航"
  >
    <ul
      class="grid grid-cols-5"
      :style="{ paddingBottom: 'env(safe-area-inset-bottom)' }"
    >
      <li v-for="item in items" :key="item.to">
        <RouterLink
          :to="item.to"
          class="flex h-14 flex-col items-center justify-center gap-1 text-[11px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          :class="
            isActive(item.to) ? 'font-medium text-foreground' : 'text-muted-foreground'
          "
        >
          <component
            :is="item.icon"
            class="size-4 transition-colors"
            :class="isActive(item.to) ? 'text-brand' : ''"
            aria-hidden="true"
          />
          <span>{{ item.label }}</span>
        </RouterLink>
      </li>
    </ul>
  </nav>
</template>
