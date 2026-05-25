const api = require('../../utils/api')
const util = require('../../utils/util')

Page({
  data: {
    tabs: ['全部', '待付款', '进行中', '待取货', '已完成'],
    currentTab: 0,
    orders: [],
    page: 1,
    hasMore: true,
    loading: false,
    countdownTimers: []
  },

  onLoad() {
    this.loadOrders()
  },

  onShow() {
    // 每次展示刷新数据
    if (this.data.orders.length > 0) {
      this.setData({ page: 1, orders: [], hasMore: true })
      this.loadOrders(true)
    }
  },

  onUnload() {
    // 清除倒计时
    this.data.countdownTimers.forEach(t => clearInterval(t))
  },

  switchTab(e) {
    const index = e.currentTarget.dataset.index
    this.setData({
      currentTab: index,
      orders: [],
      page: 1,
      hasMore: true
    })
    this.loadOrders(true)
  },

  async loadOrders(refresh = false) {
    if (this.data.loading) return
    this.setData({ loading: true })
    try {
      const statusMap = { 0: '', 1: 0, 2: '1,2', 3: 3, 4: 4 }
      const statusFilter = statusMap[this.data.currentTab]
      const res = await api.getOrders({
        status: statusFilter,
        page: this.data.page,
        pageSize: 10
      })
      const orders = res.items.map(o => ({
        ...o,
        statusText: util.getOrderStatusText(o.status),
        statusTag: util.getOrderStatusTagType(o.status),
        amountText: '¥' + (o.actualPayment / 100).toFixed(2)
      }))
      this.setData({
        orders: refresh ? orders : [...this.data.orders, ...orders],
        page: this.data.page + 1,
        hasMore: res.items.length === 10,
        loading: false
      })
      // 启动待付款订单倒计时
      this.startCountdowns(orders)
    } catch (e) {
      this.setData({ loading: false })
    }
  },

  startCountdowns(orders) {
    const pendingOrders = orders.filter(o => o.status === 0)
    pendingOrders.forEach(order => {
      // 模拟30分钟倒计时
      const createdAt = new Date(order.createdAt).getTime()
      const expireTime = createdAt + 30 * 60 * 1000
      const timer = setInterval(() => {
        const remaining = Math.floor((expireTime - Date.now()) / 1000)
        const orderInList = this.data.orders.find(o => o.orderNo === order.orderNo)
        if (orderInList) {
          if (remaining <= 0) {
            orderInList.countdown = '已过期'
            clearInterval(timer)
          } else {
            orderInList.countdown = util.formatCountdown(remaining)
          }
          this.setData({ orders: this.data.orders })
        } else {
          clearInterval(timer)
        }
      }, 1000)
      this.data.countdownTimers.push(timer)
    })
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadOrders()
    }
  },

  onOrderTap(e) {
    const { orderno } = e.currentTarget.dataset
    wx.navigateTo({ url: `/pages/order-detail/order-detail?orderNo=${orderno}` })
  },

  onPay(e) {
    const { orderno } = e.currentTarget.dataset
    // 跳转重新支付
    wx.navigateTo({ url: `/pages/order-detail/order-detail?orderNo=${orderno}` })
  },

  onCancel(e) {
    const { orderno } = e.currentTarget.dataset
    wx.showModal({
      title: '确认取消',
      content: '确定取消此订单吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.cancelOrder(orderno)
            wx.showToast({ title: '已取消', icon: 'success' })
            this.setData({ orders: [], page: 1, hasMore: true })
            this.loadOrders(true)
          } catch (e) {
            wx.showToast({ title: '取消失败', icon: 'none' })
          }
        }
      }
    })
  },

  goHome() {
    wx.switchTab({ url: '/pages/index/index' })
  }
})
