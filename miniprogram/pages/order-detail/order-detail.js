const api = require('../../utils/api')
const util = require('../../utils/util')

Page({
  data: {
    order: null,
    loading: true
  },

  onLoad(options) {
    if (options.orderNo) {
      this.loadOrder(options.orderNo)
    }
  },

  async loadOrder(orderNo) {
    this.setData({ loading: true })
    try {
      const order = await api.getOrderDetail(orderNo)
      this.setData({
        order: {
          ...order,
          statusText: util.getOrderStatusText(order.status),
          amountText: '¥' + (order.actualPayment / 100).toFixed(2),
          totalText: '¥' + (order.totalPrice / 100).toFixed(2)
        },
        loading: false
      })
    } catch (e) {
      this.setData({ loading: false })
      wx.showToast({ title: '订单加载失败', icon: 'none' })
    }
  },

  viewProgress() {
    if (this.data.order) {
      wx.navigateTo({
        url: `/pages/order-progress/order-progress?orderNo=${this.data.order.orderNo}`
      })
    }
  },

  async cancelOrder() {
    wx.showModal({
      title: '确认取消',
      content: '确定取消此订单？已支付的金额将按规则退还。',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.cancelOrder(this.data.order.orderNo)
            wx.showToast({ title: '已取消', icon: 'success' })
            this.loadOrder(this.data.order.orderNo)
          } catch (e) {
            wx.showToast({ title: '取消失败', icon: 'none' })
          }
        }
      }
    })
  },

  async rePay() {
    try {
      wx.showLoading({ title: '支付中...' })
      const result = await api.requestPayment({ orderNo: this.data.order.orderNo })
      wx.hideLoading()
      if (result.success) {
        wx.showToast({ title: '支付成功', icon: 'success' })
        this.loadOrder(this.data.order.orderNo)
      }
    } catch (e) {
      wx.hideLoading()
      wx.showToast({ title: '支付失败', icon: 'none' })
    }
  },

  contactService() {
    wx.showToast({ title: '请联系客服: 400-xxx-xxxx', icon: 'none' })
  }
})
