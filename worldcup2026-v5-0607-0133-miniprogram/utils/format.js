// format.js - 格式化工具函数

const { MATCH_STAGE, STAGE_LABELS, STATUS_LABELS, MATCH_STATUS } = require('./constants')

/**
 * UTC时间转北京时间格式化显示
 * @param {string} utcTime - UTC时间字符串，如 "2026-06-12T18:00:00Z"
 * @param {string} format - 格式类型 'date'|'time'|'datetime'|'group'
 * @returns {string} 格式化后的时间字符串
 */
function formatTime(utcTime, format = 'datetime') {
  if (!utcTime) return ''
  const date = new Date(utcTime)
  // 转换为北京时间（UTC+8）
  const bjOffset = 8 * 60 * 60 * 1000
  const bjTime = new Date(date.getTime() + bjOffset)

  const year = bjTime.getUTCFullYear()
  const month = String(bjTime.getUTCMonth() + 1).padStart(2, '0')
  const day = String(bjTime.getUTCDate()).padStart(2, '0')
  const hours = String(bjTime.getUTCHours()).padStart(2, '0')
  const minutes = String(bjTime.getUTCMinutes()).padStart(2, '0')

  switch (format) {
    case 'date':
      return `${month}-${day}`
    case 'time':
      return `${hours}:${minutes}`
    case 'datetime':
      return `${month}-${day} ${hours}:${minutes}`
    case 'full':
      return `${year}-${month}-${day} ${hours}:${minutes}`
    case 'group':
      return `${month}月${day}日`
    default:
      return `${month}-${day} ${hours}:${minutes}`
  }
}

/**
 * 获取比赛日期的分组key（YYYY-MM-DD格式，北京时间）
 * @param {string} utcTime - UTC时间字符串
 * @returns {string} 日期key
 */
function getDateKey(utcTime) {
  if (!utcTime) return ''
  const date = new Date(utcTime)
  const bjOffset = 8 * 60 * 60 * 1000
  const bjTime = new Date(date.getTime() + bjOffset)
  const year = bjTime.getUTCFullYear()
  const month = String(bjTime.getUTCMonth() + 1).padStart(2, '0')
  const day = String(bjTime.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * 获取阶段中文名称
 * @param {string} stage - 阶段枚举值
 * @returns {string} 中文标签
 */
function formatStage(stage) {
  return STAGE_LABELS[stage] || stage
}

/**
 * 获取状态中文名称
 * @param {string} status - 状态枚举值
 * @returns {string} 中文标签
 */
function formatStatus(status) {
  return STATUS_LABELS[status] || status
}

/**
 * 格式化赔率显示（保留2位小数）
 * @param {number} odds - 赔率值
 * @returns {string} 格式化后的赔率
 */
function formatOdds(odds) {
  if (odds === null || odds === undefined) return '-'
  return odds.toFixed(2)
}

/**
 * 格式化概率显示（百分比）
 * @param {number} prob - 概率值（0-100整数）
 * @returns {string} 百分比字符串
 */
function formatProb(prob) {
  if (prob === null || prob === undefined) return '-'
  return `${prob}%`
}

/**
 * 格式化金额（分转元）
 * @param {number} amount - 金额（分）
 * @returns {string} 元格式字符串
 */
function formatAmount(amount) {
  if (!amount) return '0.00'
  return (amount / 100).toFixed(2)
}

/**
 * 计算预测正确率
 * @param {number} correct - 正确数量
 * @param {number} total - 总数量
 * @returns {string} 百分比字符串
 */
function formatAccuracy(correct, total) {
  if (!total || total === 0) return '0%'
  return `${Math.round((correct / total) * 100)}%`
}

module.exports = {
  formatTime,
  getDateKey,
  formatStage,
  formatStatus,
  formatOdds,
  formatProb,
  formatAmount,
  formatAccuracy
}
