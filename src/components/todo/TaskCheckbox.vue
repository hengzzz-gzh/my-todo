<script setup>
import { Checkbox } from '@/components/ui/checkbox'

defineProps({
  checked: { type: Boolean, required: true },
  label: { type: String, required: true }
})

defineEmits(['change'])
</script>

<template>
  <Checkbox
    :model-value="checked"
    :aria-label="label"
    class="size-4 shrink-0 rounded-[5px] border-border transition-transform active:scale-90 data-checked:border-brand data-checked:bg-brand data-checked:text-brand-foreground data-checked:animate-[check-pop_200ms_cubic-bezier(0.2,0,0,1)]"
    @update:model-value="$emit('change', $event)"
  />
</template>
