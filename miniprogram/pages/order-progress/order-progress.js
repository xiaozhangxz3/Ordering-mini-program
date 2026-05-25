const api = require('../../utils/api')
const util = require('../../utils/util')

Page({
  data: {
    orderNo: '',
    order: null,
    progress: [],
    loading: true
  },

  onLoad(options) {
    if (options.orderNo) {
      this.setData({ orderNo: options.orderNo })
      this.loadData()
    }
  },

  async loadData() {
    this.setData({ loading: true })
    try {
      const [order, progress] = await Promise.all([
        api.getOrderDetail(this.data.orderNo),
        api.getOrderProgress(this.data.orderNo)
      ])
      this.setData({
        order: {
          ...order,
          statusText: util.getOrderStatusText(order.status),
          amountText: '¥' + (order.actualPayment / 100).toFixed(2)
        },
        progress,
        loading: false
      })
    } catch (e) {
      this.setData({ loading: false })
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  }
})
