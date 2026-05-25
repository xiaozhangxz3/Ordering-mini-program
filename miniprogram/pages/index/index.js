const api = require('../../utils/api')
const { formatProducts, formatMoney } = require('../../utils/format')

Page({
  data: {
    banners: [
      { id: 1, image: 'https://picsum.photos/seed/banner1/750/300', url: '' },
      { id: 2, image: 'https://picsum.photos/seed/banner2/750/300', url: '' },
      { id: 3, image: 'https://picsum.photos/seed/banner3/750/300', url: '' }
    ],
    categories: [],
    presaleProducts: [],
    recommendProducts: [],
    page: 1,
    hasMore: true,
    loading: false
  },

  onLoad() {
    this.loadCategories()
    this.loadProducts()
    this.loadPresaleProducts()
  },

  onPullDownRefresh() {
    this.setData({ page: 1, recommendProducts: [], hasMore: true })
    Promise.all([
      this.loadCategories(true),
      this.loadProducts(true),
      this.loadPresaleProducts(true)
    ]).then(() => wx.stopPullDownRefresh())
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadProducts()
    }
  },

  async loadCategories(forceRefresh = false) {
    try {
      const categories = await api.getCategories()
      this.setData({ categories })
    } catch (e) {
      console.error('加载分类失败', e)
    }
  },

  async loadPresaleProducts(forceRefresh = false) {
    try {
      const res = await api.getProducts({ pageSize: 4 })
      const items = formatProducts(res.items.filter(p => p.isPresale))
      this.setData({ presaleProducts: items })
    } catch (e) {
      console.error('加载预售商品失败', e)
    }
  },

  async loadProducts(forceRefresh = false) {
    if (this.data.loading) return
    this.setData({ loading: true })
    try {
      const page = forceRefresh ? 1 : this.data.page
      const res = await api.getProducts({ page, pageSize: 6 })
      const items = formatProducts(res.items)
      if (forceRefresh) {
        this.setData({
          recommendProducts: items,
          page: page + 1,
          hasMore: res.items.length === 6,
          loading: false
        })
      } else {
        this.setData({
          recommendProducts: [...this.data.recommendProducts, ...items],
          page: page + 1,
          hasMore: res.items.length === 6,
          loading: false
        })
      }
    } catch (e) {
      this.setData({ loading: false })
    }
  },

  onSearchTap() {
    wx.navigateTo({ url: '/pages/search/search' })
  },

  onCategoryTap(e) {
    const { id, name } = e.currentTarget.dataset
    wx.switchTab({ url: `/pages/category/category?id=${id}` })
  },

  onProductTap(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({ url: `/pages/product-detail/product-detail?id=${id}` })
  },

  onBannerTap(e) {
    const { url } = e.currentTarget.dataset
    if (url) {
      wx.navigateTo({ url })
    }
  }
})
