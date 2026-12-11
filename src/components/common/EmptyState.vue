<script setup>
defineProps({
  icon: { type: [Object, Function], required: false },
  title: { type: String, required: true },
  description: { type: String, required: false, default: '' }
})
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
    <component
      :is="icon"
      v-if="icon"
      class="size-6 text-muted-foreground"
      aria-hidden="true"
    />
    <p class="text-sm font-medium">{{ title }}</p>
    <p v-if="description" class="max-w-sm text-xs text-muted-foreground">
      {{ description }}
    </p>
    <slot />
  </div>
</template>
