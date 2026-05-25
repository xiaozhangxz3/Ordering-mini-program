const api = require('../../utils/api')
const { formatMoney } = require('../../utils/format')

Page({
  data: {
    product: {},
    paymentType: 1,
    estimatedDate: '',
    estimatedDateDisplay: '请选择提货日期',
    remark: '',
    minDate: '',
    submitting: false,
    totalText: '',
    subtotalText: '',
    fullPayText: '',
    depositPayText: ''
  },

  onLoad(options) {
    const product = {
      productId: Number(options.productId),
      skuId: Number(options.skuId),
      skuName: options.skuName || '默认',
      price: Number(options.price),
      depositPrice: Number(options.depositPrice),
      quantity: Number(options.quantity),
      productName: options.productName,
      productImage: options.productImage
    }
    const fullPayText = formatMoney(product.price * product.quantity)
    const depositPayText = formatMoney(product.depositPrice * product.quantity)
    const subtotalText = formatMoney(product.price * product.quantity)

    this.setData({
      product,
      totalText: fullPayText,
      subtotalText,
      fullPayText,
      depositPayText
    })

    // 计算最早可选日期
    const minDate = new Date()
    minDate.setDate(minDate.getDate() + 3)
    this.setData({
      minDate: this.formatDate(minDate),
      estimatedDate: this.formatDate(minDate),
      estimatedDateDisplay: this.formatDate(minDate)
    })
  },

  formatDate(date) {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  },

  selectPaymentType(e) {
    const type = Number(e.currentTarget.dataset.type)
    const totalText = type === 1 ? this.data.fullPayText : this.data.depositPayText
    this.setData({ paymentType: type, totalText })
  },

  calcTotal() {
    const { product, paymentType } = this.data
    return paymentType === 1
      ? product.price * product.quantity
      : product.depositPrice * product.quantity
  },

  onDateChange(e) {
    const date = e.detail.value
    this.setData({
      estimatedDate: date,
      estimatedDateDisplay: date
    })
  },

  onRemarkInput(e) {
    this.setData({ remark: e.detail.value })
  },

  async onSubmit() {
    if (!this.data.estimatedDate) {
      wx.showToast({ title: '请选择提货日期', icon: 'none' })
      return
    }

    this.setData({ submitting: true })
    try {
      const orderData = {
        productId: this.data.product.productId,
        skuId: this.data.product.skuId,
        quantity: this.data.product.quantity,
        totalPrice: this.data.product.price * this.data.product.quantity,
        depositAmount: this.data.product.depositPrice * this.data.product.quantity,
        paymentType: this.data.paymentType,
        actualPayment: this.calcTotal(),
        estimatedDate: this.data.estimatedDate,
        remark: this.data.remark
      }

      const order = await api.createOrder(orderData)

      wx.showLoading({ title: '支付中...' })
      const payResult = await api.requestPayment(order)

      wx.hideLoading()
      if (payResult.success) {
        wx.redirectTo({
          url: `/pages/payment-result/payment-result?success=true&orderNo=${order.orderNo}&amount=${this.calcTotal()}`
        })
      }
    } catch (e) {
      this.setData({ submitting: false })
      wx.hideLoading()
      wx.showToast({ title: '支付失败，请重试', icon: 'none' })
    }
  }
})
