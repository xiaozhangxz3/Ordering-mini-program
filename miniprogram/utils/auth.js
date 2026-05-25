/**
 * 登录鉴权工具
 */

// 检查登录态，未登录则跳转登录
function checkLogin() {
  const app = getApp()
  if (!app.globalData.hasLogin) {
    // 跳转回首页，自动触发登录
    wx.switchTab({ url: '/pages/index/index' })
    app.toast('请先登录')
    return false
  }
  return true
}

// 需要登录的页面调用此方法
function requireLogin(callback) {
  const app = getApp()
  if (app.globalData.hasLogin) {
    if (callback) callback()
  } else {
    wx.showModal({
      title: '提示',
      content: '需要登录才能继续操作',
      success(res) {
        if (res.confirm) {
          app.login(callback)
        }
      }
    })
  }
}

module.exports = {
  checkLogin,
  requireLogin
}
