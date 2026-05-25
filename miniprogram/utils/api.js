/**
 * API 服务层（对接本地数据服务）
 * 修改 API_BASE 地址即可切换到远程服务器
 * 小程序开发者工具需勾选"不校验合法域名、web-view（业务域名）、TLS 版本及 HTTPS 证书"
 */

const API_BASE = 'http://localhost:3000/api'

function request(url, data = {}, method = 'GET') {
  return new Promise((resolve, reject) => {
    wx.request({
      url: API_BASE + url,
      method,
      data,
      success: res => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data)
        } else {
          reject(new Error(res.data?.error || '请求失败'))
        }
      },
      fail: err => {
        console.error('[API Error]', url, err)
        reject(new Error('网络请求失败，请确保数据服务已启动'))
      }
    })
  })
}

// 获取商品列表
function getProducts(params = {}) {
  return request('/products', params)
}

// 获取商品详情
function getProductDetail(id) {
  return request('/products/' + id)
}

// 获取分类列表
function getCategories() {
  return request('/categories')
}

// 创建订单
async function createOrder(data) {
  const res = await request('/orders', data, 'POST')
  return res
}

// 获取订单列表
function getOrders(params = {}) {
  return request('/orders', params)
}

// 获取订单详情
function getOrderDetail(orderNo) {
  return request('/orders/' + orderNo)
}

// 获取订单进度
function getOrderProgress(orderNo) {
  return request('/orders/' + orderNo + '/progress')
}

// 取消订单
function cancelOrder(orderNo) {
  return request('/orders/' + orderNo + '/cancel', {}, 'POST')
}

// 微信支付（模拟）
async function requestPayment(params) {
  await new Promise(r => setTimeout(r, 800))
  // 本地模式直接调服务端模拟支付成功
  await request('/wxpay/pay', params, 'POST')
  return { success: true }
}

// 获取用户信息
async function getUserInfo() {
  const app = getApp()
  if (app.globalData.userInfo) {
    return app.globalData.userInfo
  }
  // 模拟用户信息
  return { nickName: '微信用户', avatarUrl: '/images/default-avatar.png' }
}

module.exports = {
  getProducts,
  getProductDetail,
  getCategories,
  createOrder,
  getOrders,
  getOrderDetail,
  getOrderProgress,
  cancelOrder,
  requestPayment,
  getUserInfo
}
