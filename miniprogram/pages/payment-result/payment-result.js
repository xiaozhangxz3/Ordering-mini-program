const { formatMoney } = require('../../utils/format')

Page({
  data: {
    success: true,
    orderNo: '',
    amount: 0,
    amountText: ''
  },

  onLoad(options) {
    const amount = Number(options.amount || 0)
    this.setData({
      success: options.success === 'true',
      orderNo: options.orderNo || '',
      amount,
      amountText: formatMoney(amount)
    })
  },

  viewOrder() {
    wx.switchTab({ url: '/pages/order-list/order-list' })
  },

  goHome() {
    wx.switchTab({ url: '/pages/index/index' })
  }
})
