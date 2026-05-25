const api = require('../../utils/api')
const { formatProducts } = require('../../utils/format')

Page({
  data: {
    keyword: '',
    history: [],
    results: [],
    hasSearched: false,
    loading: false
  },

  onLoad() {
    const history = wx.getStorageSync('searchHistory') || []
    this.setData({ history })
  },

  onInput(e) {
    this.setData({ keyword: e.detail.value })
  },

  onSearch() {
    const keyword = this.data.keyword.trim()
    if (!keyword) {
      wx.showToast({ title: '请输入关键词', icon: 'none' })
      return
    }
    this.saveHistory(keyword)
    this.doSearch(keyword)
  },

  async doSearch(keyword) {
    this.setData({ loading: true, hasSearched: true })
    try {
      const res = await api.getProducts({ keyword, pageSize: 50 })
      this.setData({ results: formatProducts(res.items), loading: false })
    } catch (e) {
      this.setData({ loading: false })
    }
  },

  saveHistory(keyword) {
    let history = this.data.history
    history = history.filter(h => h !== keyword)
    history.unshift(keyword)
    if (history.length > 10) history = history.slice(0, 10)
    this.setData({ history })
    wx.setStorageSync('searchHistory', history)
  },

  clearHistory() {
    wx.showModal({
      title: '提示',
      content: '确定清空搜索历史？',
      success: (res) => {
        if (res.confirm) {
          this.setData({ history: [] })
          wx.removeStorageSync('searchHistory')
        }
      }
    })
  },

  onHistoryTap(e) {
    const keyword = e.currentTarget.dataset.keyword
    this.setData({ keyword })
    this.doSearch(keyword)
  },

  clearInput() {
    this.setData({ keyword: '', results: [], hasSearched: false })
  },

  onProductTap(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({ url: `/pages/product-detail/product-detail?id=${id}` })
  }
})
