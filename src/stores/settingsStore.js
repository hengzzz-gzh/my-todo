import { ref } from 'vue'
import { defineStore } from 'pinia'
import { toast } from 'vue-sonner'

import { describeDbError } from '@/lib/db-error'
import { settingsRepository } from '@/repositories/settingsRepository'

export const useSettingsStore = defineStore('settings', () => {
  const values = ref({})
  const isLoading = ref(false)
  const error = ref('')

  async function load() {
    isLoading.value = true
    try {
      values.value = await settingsRepository.getAll()
      error.value = ''
      return true
    } catch (err) {
      console.error(err)
      error.value = describeDbError(err)
      return false
    } finally {
      isLoading.value = false
    }
  }

  function get(key, fallback = null) {
    return key in values.value ? values.value[key] : fallback
  }

  async function set(key, value) {
    const had = key in values.value
    const previous = values.value[key]
    values.value = { ...values.value, [key]: value }

    try {
      await settingsRepository.set(key, value)
      return true
    } catch (err) {
      console.error(err)
      const rollback = { ...values.value }
      if (had) rollback[key] = previous
      else delete rollback[key]
      values.value = rollback
      error.value = describeDbError(err)
      toast.error(`设置保存失败：${error.value}`)
      return false
    }
  }

  function dismissError() {
    error.value = ''
  }

  return { values, isLoading, error, load, get, set, dismissError }
})
