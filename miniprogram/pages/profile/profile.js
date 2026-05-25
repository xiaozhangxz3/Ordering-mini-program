const api = require('../../utils/api')

Page({
  data: {
    userInfo: null,
    hasLogin: false,
    orderCounts: {
      pending: 0,
      processing: 0,
      pickup: 0
    }
  },

  onShow() {
    const app = getApp()
    if (app.globalData.hasLogin) {
      this.setData({
        userInfo: app.globalData.userInfo,
        hasLogin: true
      })
      this.loadOrderCounts()
    } else {
      this.setData({ userInfo: null, hasLogin: false })
    }
  },

  onLogin() {
    const app = getApp()
    app.login(() => {
      this.setData({
        userInfo: app.globalData.userInfo,
        hasLogin: true
      })
      this.loadOrderCounts()
    })
  },

  async loadOrderCounts() {
    try {
      const res = await api.getOrders({ pageSize: 100 })
      const orders = res.items
      this.setData({
        orderCounts: {
          pending: orders.filter(o => o.status === 0).length,
          processing: orders.filter(o => o.status === 1 || o.status === 2).length,
          pickup: orders.filter(o => o.status === 3).length
        }
      })
    } catch (e) {}
  },

  goToOrders(e) {
    wx.switchTab({ url: '/pages/order-list/order-list' })
  },

  goToAllOrders() {
    wx.switchTab({ url: '/pages/order-list/order-list' })
  },

  contactService() {
    wx.showToast({ title: '请联系客服: 400-xxx-xxxx', icon: 'none' })
  },

  onSettings() {
    wx.showModal({
      title: '设置',
      content: '更多设置功能开发中',
      showCancel: false
    })
  }
})
