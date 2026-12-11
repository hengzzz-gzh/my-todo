<script setup>
import { computed, nextTick, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'

import AppSidebar from './AppSidebar.vue'
import AppTopbar from './AppTopbar.vue'
import MobileNav from './MobileNav.vue'
import TaskDialog from '@/components/todo/TaskDialog.vue'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useBackupReminder } from '@/composables/useBackupReminder'
import { useDataExport } from '@/composables/useDataExport'
import { useKeyboardShortcuts } from '@/composables/useKeyboardShortcuts'
import { useTheme } from '@/composables/useTheme'
import { useSettingsStore } from '@/stores/settingsStore'
import { useTaskStore } from '@/stores/taskStore'
import { useUiStore } from '@/stores/uiStore'

const route = useRoute()
const ui = useUiStore()
const taskStore = useTaskStore()
const settingsStore = useSettingsStore()
const { isDark } = useTheme()
const { shouldRemind, lastExportLabel, snooze } = useBackupReminder()
const { exportJson } = useDataExport()

useKeyboardShortcuts()

const dbError = computed(() => taskStore.dbError || settingsStore.error)

function dismissDbError() {
  taskStore.dismissDbError()
  settingsStore.dismissError()
}

// 路由切换后把焦点交给页面标题，让读屏软件感知新页面
watch(
  () => route.path,
  () => {
    nextTick(() => {
      document.getElementById('page-title')?.focus({ preventScroll: true })
    })
  }
)
</script>

<template>
  <TooltipProvider :delay-duration="200">
    <div class="min-h-dvh bg-background">
      <a
        href="#main"
        class="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-popover focus:px-3 focus:py-2 focus:text-sm focus:ring-2 focus:ring-ring"
      >
        跳到主要内容
      </a>

      <!-- 桌面端固定侧边栏 -->
      <aside
        class="fixed inset-y-0 left-0 z-30 hidden w-[248px] border-r border-sidebar-border bg-sidebar md:flex md:flex-col"
      >
        <AppSidebar />
      </aside>

      <!-- 移动端抽屉侧边栏 -->
      <Sheet v-model:open="ui.mobileNavOpen">
        <SheetContent
          side="left"
          class="w-[272px] gap-0 overscroll-contain bg-sidebar p-0"
        >
          <SheetTitle class="sr-only">导航菜单</SheetTitle>
          <AppSidebar @navigate="ui.mobileNavOpen = false" />
        </SheetContent>
      </Sheet>

      <div class="md:pl-[248px]">
        <AppTopbar />

        <!-- 数据库异常提示 -->
        <div
          v-if="dbError"
          class="border-b border-destructive/30 bg-destructive/10 px-4 py-2 sm:px-6"
          role="alert"
        >
          <div class="mx-auto flex w-full max-w-[980px] items-center gap-2">
            <p class="min-w-0 flex-1 text-xs text-destructive">{{ dbError }}</p>
            <Button variant="ghost" size="xs" @click="dismissDbError">知道了</Button>
          </div>
        </div>

        <!-- 备份提醒：浏览器本地存储不等于备份 -->
        <div
          v-if="shouldRemind"
          class="border-b border-border bg-muted/40 px-4 py-2 sm:px-6"
        >
          <div class="mx-auto flex w-full max-w-[980px] flex-wrap items-center gap-2">
            <p class="min-w-0 flex-1 text-xs text-muted-foreground">
              上次导出：{{ lastExportLabel }}。浏览器本地存储不等于备份，建议导出 JSON 并保存到其他安全位置。
            </p>
            <Button variant="outline" size="xs" @click="exportJson">立即导出</Button>
            <Button variant="ghost" size="xs" @click="snooze">稍后提醒</Button>
          </div>
        </div>

        <main
          id="main"
          class="mx-auto w-full max-w-[980px] px-4 pt-6 pb-24 sm:px-6 md:pt-8 md:pb-14"
        >
          <RouterView v-slot="{ Component, route: currentRoute }">
            <Transition name="page" mode="out-in">
              <component :is="Component" :key="currentRoute.path" />
            </Transition>
          </RouterView>
        </main>
      </div>

      <MobileNav />
      <TaskDialog />
      <Toaster
        :theme="isDark ? 'dark' : 'light'"
        position="bottom-right"
        container-aria-label="通知"
      />
    </div>
  </TooltipProvider>
</template>
