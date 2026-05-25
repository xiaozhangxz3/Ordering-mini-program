const api = require('../../utils/api')
const { formatProductDetail } = require('../../utils/format')

Page({
  data: {
    product: null,
    currentImageIndex: 0,
    selectedSku: null,
    quantity: 1,
    showSkuPicker: false,
    loading: true
  },

  onLoad(options) {
    if (options.id) {
      this.loadProduct(options.id)
    }
  },

  async loadProduct(id) {
    this.setData({ loading: true })
    try {
      const raw = await api.getProductDetail(id)
      const product = formatProductDetail(raw)
      this.setData({
        product,
        selectedSku: product.skus && product.skus.length > 0 ? product.skus[0] : null,
        loading: false
      })
    } catch (e) {
      this.setData({ loading: false })
      wx.showToast({ title: '商品加载失败', icon: 'none' })
    }
  },

  onSwiperChange(e) {
    this.setData({ currentImageIndex: e.detail.current })
  },

  selectSku(e) {
    const idx = e.currentTarget.dataset.index
    const sku = this.data.product.skus[idx]
    this.setData({ selectedSku: sku, showSkuPicker: false })
  },

  decreaseQty() {
    if (this.data.quantity > 1) {
      this.setData({ quantity: this.data.quantity - 1 })
    }
  },

  increaseQty() {
    const maxStock = this.data.selectedSku ? this.data.selectedSku.stock : this.data.product.remainingStock
    if (this.data.quantity < maxStock) {
      this.setData({ quantity: this.data.quantity + 1 })
    } else {
      wx.showToast({ title: '库存不足', icon: 'none' })
    }
  },

  onPreOrder() {
    const app = getApp()
    if (!app.globalData.hasLogin) {
      app.login(() => this.goToPreOrder())
      return
    }
    this.goToPreOrder()
  },

  goToPreOrder() {
    if (!this.data.selectedSku) {
      wx.showToast({ title: '请选择规格', icon: 'none' })
      return
    }
    const { product, selectedSku, quantity } = this.data
    wx.navigateTo({
      url: `/pages/pre-order/pre-order?productId=${product.id}&skuId=${selectedSku.id}&skuName=${selectedSku.name}&price=${selectedSku.price}&depositPrice=${selectedSku.depositPrice}&quantity=${quantity}&productName=${product.name}&productImage=${product.coverImage}`
    })
  },

  toggleSkuPicker() {
    this.setData({ showSkuPicker: !this.data.showSkuPicker })
  },

  previewImage() {
    if (this.data.product.images && this.data.product.images.length > 0) {
      wx.previewImage({
        current: this.data.product.images[this.data.currentImageIndex],
        urls: this.data.product.images
      })
    }
  }
})
