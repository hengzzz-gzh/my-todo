<script setup>
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import {
  CalendarDays,
  ChartColumn,
  FolderKanban,
  Inbox,
  ListTodo,
  Plus,
  Settings
} from '@lucide/vue'

import { useTaskStore } from '@/stores/taskStore'
import { Button } from '@/components/ui/button'

defineEmits(['navigate'])

const route = useRoute()
const store = useTaskStore()

const navItems = computed(() => [
  {
    to: '/',
    label: '今日',
    icon: Inbox,
    count: store.counts.todayPending + store.counts.overdue
  },
  { to: '/tasks', label: '任务', icon: ListTodo, count: store.counts.pending },
  { to: '/calendar', label: '日历', icon: CalendarDays, count: null },
  { to: '/statistics', label: '统计', icon: ChartColumn, count: null }
])

function isActive(to) {
  return route.path === to
}
</script>

<template>
  <div class="flex h-full flex-col">
    <!-- 工作区标识 -->
    <div class="flex h-14 shrink-0 items-center gap-2.5 px-4">
      <span
        class="grid size-6 shrink-0 place-items-center rounded-md bg-foreground text-background"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" class="size-3.5" fill="none">
          <path
            d="M5 12.5l4.5 4.5L19 7"
            stroke="currentColor"
            stroke-width="2.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </span>
      <span class="truncate text-sm font-semibold tracking-tight" translate="no">My Todo</span>
      <span
        class="ml-auto rounded-full border border-border px-1.5 py-0.5 text-[11px] leading-none text-muted-foreground"
      >
        个人
      </span>
    </div>

    <nav class="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-2.5 pb-3" aria-label="主导航">
      <ul class="flex flex-col gap-0.5">
        <li v-for="item in navItems" :key="item.to">
          <RouterLink
            :to="item.to"
            class="group flex h-8 items-center gap-2 rounded-md px-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
            :class="
              isActive(item.to)
                ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground'
            "
            @click="$emit('navigate')"
          >
            <component
              :is="item.icon"
              class="size-4 shrink-0 transition-colors"
              :class="isActive(item.to) ? 'text-brand' : 'text-muted-foreground group-hover:text-foreground'"
              aria-hidden="true"
            />
            <span class="min-w-0 flex-1 truncate">{{ item.label }}</span>
            <span
              v-if="item.count !== null"
              class="shrink-0 font-mono text-xs tabular-nums text-muted-foreground"
              aria-hidden="true"
            >
              {{ item.count }}
            </span>
            <span v-if="item.count !== null" class="sr-only">{{ item.count }} 项</span>
          </RouterLink>
        </li>
      </ul>

      <!-- 分类 -->
      <section class="flex min-h-0 flex-col" aria-labelledby="categories-label">
        <div class="flex items-center justify-between px-2 pb-1">
          <p id="categories-label" class="text-xs font-medium text-muted-foreground">分类</p>
          <Button
            variant="ghost"
            size="icon-xs"
            class="text-muted-foreground"
            as-child
          >
            <RouterLink to="/categories" aria-label="管理分类" @click="$emit('navigate')">
              <Plus aria-hidden="true" />
            </RouterLink>
          </Button>
        </div>

        <ul class="flex flex-col gap-0.5">
          <li v-for="category in store.categories" :key="category.id">
            <RouterLink
              :to="`/tasks?category=${category.id}`"
              class="group flex h-8 items-center gap-2 rounded-md px-2 text-sm text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              @click="$emit('navigate')"
            >
              <span
                class="size-2 shrink-0 rounded-full"
                :style="{ backgroundColor: category.color }"
                aria-hidden="true"
              />
              <span class="min-w-0 flex-1 truncate">{{ category.name }}</span>
              <span
                class="shrink-0 font-mono text-xs tabular-nums text-muted-foreground"
                aria-hidden="true"
              >
                {{ store.categoryCounts.get(category.id) ?? 0 }}
              </span>
              <span class="sr-only">
                {{ store.categoryCounts.get(category.id) ?? 0 }} 个任务
              </span>
            </RouterLink>
          </li>
          <li v-if="store.categories.length === 0">
            <RouterLink
              to="/categories"
              class="flex h-8 items-center gap-2 rounded-md px-2 text-sm text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              @click="$emit('navigate')"
            >
              <FolderKanban class="size-4 shrink-0" aria-hidden="true" />
              <span class="min-w-0 flex-1 truncate">创建第一个分类</span>
            </RouterLink>
          </li>
        </ul>
      </section>
    </nav>

    <!-- 底部设置入口 -->
    <div class="shrink-0 border-t border-sidebar-border p-2.5">
      <RouterLink
        to="/settings"
        class="flex h-8 items-center gap-2 rounded-md px-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
        :class="
          isActive('/settings')
            ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
            : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground'
        "
        @click="$emit('navigate')"
      >
        <Settings
          class="size-4 shrink-0"
          :class="isActive('/settings') ? 'text-brand' : ''"
          aria-hidden="true"
        />
        <span class="min-w-0 flex-1 truncate">设置</span>
      </RouterLink>
    </div>
  </div>
</template>
