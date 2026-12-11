// 把 IndexedDB / Dexie 的错误类型翻译成用户能看懂并知道下一步的提示。

export function describeDbError(error) {
  const name = error?.name ?? ''
  if (name === 'QuotaExceededError') {
    return '浏览器存储空间不足，请清理空间后重试'
  }
  if (name === 'VersionError') {
    return '本地数据库版本不兼容，请刷新页面后重试'
  }
  if (name === 'InvalidStateError' || name === 'UnknownError') {
    return '浏览器无法访问本地存储，请在浏览器设置中开启后重试'
  }
  if (name === 'ConstraintError') {
    return '数据已存在或与其他记录冲突，请刷新页面后重试'
  }
  return '本地数据库操作失败，请重试'
}
