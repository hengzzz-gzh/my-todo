<script setup>
import TaskRow from './TaskRow.vue'

defineProps({
  label: { type: String, required: true },
  tasks: { type: Array, required: true }
})
</script>

<template>
  <section class="flex flex-col">
    <header
      class="sticky top-14 z-10 flex items-center gap-2 bg-background/95 px-2 py-1.5 backdrop-blur sm:px-3"
    >
      <h2 class="text-xs font-medium text-muted-foreground">{{ label }}</h2>
      <span class="font-mono text-xs tabular-nums text-muted-foreground">
        {{ tasks.length }}
      </span>
    </header>

    <ul>
      <TransitionGroup name="task">
        <TaskRow v-for="task in tasks" :key="task.id" :task="task" />
      </TransitionGroup>
    </ul>
  </section>
</template>
