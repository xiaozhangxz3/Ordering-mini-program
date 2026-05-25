const api = require('../../utils/api')
const { formatProducts } = require('../../utils/format')

Page({
  data: {
    categories: [],
    currentIndex: 0,
    currentCategory: null,
    products: [],
    loading: false,
    hasMore: true,
    page: 1
  },

  onLoad(options) {
    this.loadCategories().then(() => {
      if (options.id) {
        const idx = this.data.categories.findIndex(c => c.id === Number(options.id))
        if (idx > -1) {
          this.switchCategory({ currentTarget: { dataset: { index: idx } } })
          return
        }
      }
      // 默认选中第一个
      if (this.data.categories.length > 0) {
        this.switchCategory({ currentTarget: { dataset: { index: 0 } } })
      }
    })
  },

  async loadCategories() {
    try {
      const categories = await api.getCategories()
      this.setData({ categories })
      return categories
    } catch (e) {
      console.error('加载分类失败', e)
    }
  },

  switchCategory(e) {
    const index = e.currentTarget.dataset.index
    const category = this.data.categories[index]
    this.setData({
      currentIndex: index,
      currentCategory: category,
      products: [],
      page: 1,
      hasMore: true
    })
    this.loadProducts()
  },

  async loadProducts() {
    if (this.data.loading || !this.data.hasMore) return
    this.setData({ loading: true })
    try {
      const res = await api.getProducts({
        categoryId: this.data.currentCategory.id,
        page: this.data.page,
        pageSize: 10
      })
      this.setData({
        products: [...this.data.products, ...formatProducts(res.items)],
        page: this.data.page + 1,
        hasMore: res.items.length === 10,
        loading: false
      })
    } catch (e) {
      this.setData({ loading: false })
    }
  },

  onReachBottom() {
    this.loadProducts()
  },

  onProductTap(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({ url: `/pages/product-detail/product-detail?id=${id}` })
  }
})
