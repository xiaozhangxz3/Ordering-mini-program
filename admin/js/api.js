/**
 * 管理后台 API 层（对接本地数据服务）
 * 修改 API_BASE 地址即可切换到远程服务器
 */

const API_BASE = 'http://localhost:3000/api'

async function request(url, options = {}) {
  const res = await fetch(API_BASE + url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || '请求失败')
  }
  return res.json()
}

const AdminApi = {
  // ===== 订单API =====
  async getOrders(filter = {}) {
    const params = new URLSearchParams()
    if (filter.status !== undefined && filter.status !== '') params.set('status', filter.status)
    if (filter.keyword) params.set('keyword', filter.keyword)
    if (filter.dateFrom) params.set('dateFrom', filter.dateFrom)
    if (filter.dateTo) params.set('dateTo', filter.dateTo)
    params.set('page', filter.page || 1)
    params.set('pageSize', filter.pageSize || 10)
    return request('/orders?' + params.toString())
  },

  async getOrderDetail(orderNo) {
    return request('/orders/' + orderNo)
  },

  async updateOrderStatus(orderNo, status) {
    return request('/orders/' + orderNo + '/status', {
      method: 'PUT',
      body: JSON.stringify({ status })
    })
  },

  async refundOrder(orderNo) {
    return request('/orders/' + orderNo + '/refund', { method: 'POST' })
  },

  // ===== 商品API =====
  async getProducts(filter = {}) {
    const params = new URLSearchParams()
    if (filter.categoryId) params.set('categoryId', filter.categoryId)
    if (filter.keyword) params.set('keyword', filter.keyword)
    if (filter.status !== undefined && filter.status !== '') params.set('status', filter.status)
    params.set('page', filter.page || 1)
    params.set('pageSize', filter.pageSize || 20)
    return request('/products?' + params.toString())
  },

  async getProductDetail(id) {
    return request('/products/' + id)
  },

  async saveProduct(data) {
    return request('/products', {
      method: 'POST',
      body: JSON.stringify(data)
    })
  },

  async deleteProduct(id) {
    return request('/products/' + id, { method: 'DELETE' })
  },

  // ===== 分类API =====
  async getCategories() {
    return request('/categories')
  },

  async saveCategory(data) {
    return request('/categories', {
      method: 'POST',
      body: JSON.stringify(data)
    })
  },

  // ===== 统计API =====
  async getStats() {
    return request('/stats')
  },

  async getSalesTrend(days = 7) {
    return request('/stats/sales-trend?days=' + days)
  },

  async getProductRanking() {
    return request('/stats/product-ranking')
  }
}
