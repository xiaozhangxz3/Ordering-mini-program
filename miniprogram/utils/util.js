// 格式化价格（分转元）
const formatPrice = (price) => {
  return (price / 100).toFixed(2)
}

// 格式化金额显示
const formatMoney = (amount) => {
  return '¥' + parseFloat(amount).toFixed(2)
}

// 格式化日期
const formatDate = (dateStr, fmt = 'YYYY-MM-DD') => {
  const date = new Date(dateStr)
  const pad = (n) => n < 10 ? '0' + n : n
  return fmt
    .replace('YYYY', date.getFullYear())
    .replace('MM', pad(date.getMonth() + 1))
    .replace('DD', pad(date.getDate()))
    .replace('HH', pad(date.getHours()))
    .replace('mm', pad(date.getMinutes()))
    .replace('ss', pad(date.getSeconds()))
}

// 格式化相对时间
const formatRelativeTime = (dateStr) => {
  const now = Date.now()
  const diff = now - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return minutes + '分钟前'
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return hours + '小时前'
  const days = Math.floor(hours / 24)
  if (days < 30) return days + '天前'
  return formatDate(dateStr)
}

// 倒计时格式化
const formatCountdown = (seconds) => {
  if (seconds <= 0) return '已过期'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  const pad = (n) => n < 10 ? '0' + n : n
  return `${pad(h)}:${pad(m)}:${pad(s)}`
}

// 订单状态文案
const getOrderStatusText = (status) => {
  const map = {
    0: '待付款',
    1: '已付款',
    2: '备货中',
    3: '待取货',
    4: '已完成',
    5: '已取消',
    6: '退款中',
    7: '已退款'
  }
  return map[status] || '未知'
}

// 订单状态标签类型
const getOrderStatusTagType = (status) => {
  const map = {
    0: 'orange',
    1: 'green',
    2: 'blue',
    3: 'green',
    4: 'gray',
    5: 'gray',
    6: 'red',
    7: 'red'
  }
  return map[status] || 'gray'
}

// 生成订单号
const generateOrderNo = () => {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const r = String(Math.floor(Math.random() * 10000)).padStart(4, '0')
  return `OD${y}${m}${d}${r}`
}

// 节流
const throttle = (fn, delay = 300) => {
  let last = 0
  return function (...args) {
    const now = Date.now()
    if (now - last > delay) {
      last = now
      fn.apply(this, args)
    }
  }
}

module.exports = {
  formatPrice,
  formatMoney,
  formatDate,
  formatRelativeTime,
  formatCountdown,
  getOrderStatusText,
  getOrderStatusTagType,
  generateOrderNo,
  throttle
}
