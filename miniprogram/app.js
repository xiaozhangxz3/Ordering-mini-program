App({
  globalData: {
    userInfo: null,
    token: '',
    hasLogin: false,
    cartCount: 0
  },

  onLaunch() {
    // 检查登录状态
    const token = wx.getStorageSync('token')
    const userInfo = wx.getStorageSync('userInfo')
    if (token) {
      this.globalData.token = token
      this.globalData.userInfo = userInfo
      this.globalData.hasLogin = true
    }
  },

  login(callback) {
    wx.showLoading({ title: '登录中...' })
    // 模拟微信登录（实际开发时替换为真实 wx.login 调用）
    setTimeout(() => {
      const mockUserInfo = {
        nickName: '微信用户',
        avatarUrl: '/images/default-avatar.png',
        phone: ''
      }
      const mockToken = 'mock_token_' + Date.now()

      this.globalData.userInfo = mockUserInfo
      this.globalData.token = mockToken
      this.globalData.hasLogin = true

      wx.setStorageSync('token', mockToken)
      wx.setStorageSync('userInfo', mockUserInfo)

      wx.hideLoading()
      if (callback) callback(mockUserInfo)
    }, 500)
  },

  toast(title, icon = 'none') {
    wx.showToast({ title, icon, duration: 2000 })
  },

  alert(title, content = '') {
    wx.showModal({ title, content, showCancel: false })
  }
})
