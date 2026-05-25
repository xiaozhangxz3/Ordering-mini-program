const express = require('express')
const cors = require('cors')
const fs = require('fs')
const path = require('path')

const app = express()
const PORT = 3000

app.use(cors())
app.use(express.json())

// ===== 数据文件路径 =====
const DATA_DIR = path.join(__dirname, 'data')
const DB = {
  categories: path.join(DATA_DIR, 'categories.json'),
  products: path.join(DATA_DIR, 'products.json'),
  skus: path.join(DATA_DIR, 'skus.json'),
  orders: path.join(DATA_DIR, 'orders.json'),
  admin: path.join(DATA_DIR, 'admin.json')
}

// ===== 数据读写 =====
function readJSON(file) {
  return JSON.parse(fs.readFileSync(file, 'utf-8'))
}
function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf-8')
}

// ===== 模拟延迟 =====
const delay = ms => new Promise(r => setTimeout(r, ms))

// ========================================
// 分类 API
// ========================================
app.get('/api/categories', async (req, res) => {
  await delay(100)
  res.json(readJSON(DB.categories))
})

app.post('/api/categories', async (req, res) => {
  await delay(200)
  const cats = readJSON(DB.categories)
  const data = req.body
  if (data.id) {
    const idx = cats.findIndex(c => c.id === data.id)
    if (idx > -1) cats[idx] = { ...cats[idx], ...data }
  } else {
    data.id = Math.max(...cats.map(c => c.id), 0) + 1
    cats.push(data)
  }
  writeJSON(DB.categories, cats)
  res.json({ success: true, id: data.id })
})

// ========================================
// 商品 API
// ========================================
app.get('/api/products', async (req, res) => {
  await delay(200)
  let list = readJSON(DB.products)
  const { categoryId, keyword, status, page = 1, pageSize = 20 } = req.query

  if (categoryId) list = list.filter(p => p.categoryId === Number(categoryId))
  if (keyword) list = list.filter(p => p.name.toLowerCase().includes(keyword.toLowerCase()))
  if (status !== undefined && status !== '') list = list.filter(p => p.status === Number(status))

  const total = list.length
  const start = (Number(page) - 1) * Number(pageSize)
  const items = list.slice(start, start + Number(pageSize))

  res.json({ items, total, page: Number(page), pageSize: Number(pageSize) })
})

app.get('/api/products/:id', async (req, res) => {
  await delay(200)
  const products = readJSON(DB.products)
  const product = products.find(p => p.id === Number(req.params.id))
  if (!product) return res.status(404).json({ error: '商品不存在' })

  const allSkus = readJSON(DB.skus)
  res.json({ ...product, skus: allSkus.filter(s => s.productId === product.id) })
})

app.post('/api/products', async (req, res) => {
  await delay(200)
  const products = readJSON(DB.products)
  const allSkus = readJSON(DB.skus)
  const data = req.body

  if (data.id) {
    const idx = products.findIndex(p => p.id === data.id)
    if (idx > -1) {
      products[idx] = { ...products[idx], ...data }
      if (data.skus) {
        // 更新SKU：删除旧的，写入新的
        const newSkus = allSkus.filter(s => s.productId !== data.id)
        data.skus.forEach((sku, i) => {
          newSkus.push({ id: Math.max(...allSkus.map(s => s.id), 0) + i + 1, productId: data.id, ...sku })
        })
        writeJSON(DB.skus, newSkus)
      }
      writeJSON(DB.products, products)
    }
  } else {
    const newId = Math.max(...products.map(p => p.id), 0) + 1
    const now = new Date().toISOString().slice(0, 19).replace('T', ' ')
    const product = {
      id: newId,
      name: data.name,
      categoryId: data.categoryId || 1,
      price: data.price || 0,
      depositPrice: data.depositPrice || 0,
      stock: data.stock || 0,
      remainingStock: data.stock || 0,
      salesCount: 0,
      status: 1,
      sortOrder: products.length + 1,
      coverImage: data.coverImage || '',
      images: [],
      description: data.description || '',
      preOrderDays: data.preOrderDays || 1,
      isPresale: data.isPresale || false,
      presaleTime: data.presaleTime || null,
      rating: 0,
      createdAt: now
    }
    products.push(product)
    writeJSON(DB.products, products)

    if (data.skus && data.skus.length > 0) {
      const nextId = Math.max(...allSkus.map(s => s.id), 0)
      data.skus.forEach((sku, i) => {
        allSkus.push({ id: nextId + i + 1, productId: newId, ...sku })
      })
      writeJSON(DB.skus, allSkus)
    }
    data.id = newId
  }
  res.json({ success: true, id: data.id })
})

app.delete('/api/products/:id', async (req, res) => {
  await delay(200)
  let products = readJSON(DB.products)
  products = products.filter(p => p.id !== Number(req.params.id))
  writeJSON(DB.products, products)

  let allSkus = readJSON(DB.skus)
  allSkus = allSkus.filter(s => s.productId !== Number(req.params.id))
  writeJSON(DB.skus, allSkus)

  res.json({ success: true })
})

// ========================================
// 订单 API
// ========================================
app.get('/api/orders', async (req, res) => {
  await delay(200)
  let list = readJSON(DB.orders)
  const { status, keyword, dateFrom, dateTo, userId, page = 1, pageSize = 10 } = req.query

  if (status !== undefined && status !== '') list = list.filter(o => o.status === Number(status))
  if (keyword) {
    const kw = keyword.toLowerCase()
    list = list.filter(o =>
      o.orderNo.toLowerCase().includes(kw) ||
      o.productName.toLowerCase().includes(kw) ||
      o.userName.toLowerCase().includes(kw)
    )
  }
  if (dateFrom) list = list.filter(o => o.createdAt >= dateFrom)
  if (dateTo) list = list.filter(o => o.createdAt <= dateTo + ' 23:59:59')
  if (userId) list = list.filter(o => o.userId === Number(userId))

  list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const total = list.length
  const start = (Number(page) - 1) * Number(pageSize)
  const items = list.slice(start, start + Number(pageSize))

  res.json({ items, total, page: Number(page), pageSize: Number(pageSize) })
})

app.get('/api/orders/:orderNo', async (req, res) => {
  await delay(150)
  const orders = readJSON(DB.orders)
  const order = orders.find(o => o.orderNo === req.params.orderNo)
  if (!order) return res.status(404).json({ error: '订单不存在' })
  res.json(order)
})

app.post('/api/orders', async (req, res) => {
  await delay(300)
  const orders = readJSON(DB.orders)
  const data = req.body
  const now = new Date()
  const dateStr = now.getFullYear() +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0')
  const seq = String(orders.length + 1).padStart(4, '0')
  const orderNo = 'OD' + dateStr + seq

  // 计算预计可提货日期（当前日期 + 商品的 preOrderDays）
  const products = readJSON(DB.products)
  const product = products.find(p => p.id === Number(data.productId))
  const preOrderDays = product ? product.preOrderDays : 3
  const estimated = new Date(now)
  estimated.setDate(estimated.getDate() + preOrderDays)

  const order = {
    orderNo,
    userId: data.userId || 1,
    userName: data.userName || '微信用户',
    productId: data.productId,
    productName: data.productName || '',
    productImage: data.productImage || '',
    skuName: data.skuName || '',
    quantity: data.quantity || 1,
    totalPrice: data.totalPrice || 0,
    depositAmount: data.depositAmount || 0,
    paymentType: data.paymentType || 1,
    actualPayment: data.actualPayment || 0,
    status: 0,
    remark: data.remark || '',
    estimatedDate: estimated.toISOString().slice(0, 10),
    createdAt: now.toISOString().slice(0, 19).replace('T', ' '),
    paidAt: null,
    completedAt: null,
    refundAt: null
  }

  orders.push(order)
  writeJSON(DB.orders, orders)

  res.json({ orderNo, payment: data.actualPayment, prepayId: 'wx' + Date.now() })
})

app.put('/api/orders/:orderNo/status', async (req, res) => {
  await delay(200)
  const orders = readJSON(DB.orders)
  const order = orders.find(o => o.orderNo === req.params.orderNo)
  if (!order) return res.status(404).json({ error: '订单不存在' })

  order.status = req.body.status
  if (req.body.status === 4) {
    order.completedAt = new Date().toISOString().slice(0, 19).replace('T', ' ')
  }
  if (req.body.status === 1 && !order.paidAt) {
    order.paidAt = new Date().toISOString().slice(0, 19).replace('T', ' ')
  }
  writeJSON(DB.orders, orders)
  res.json({ success: true })
})

app.post('/api/orders/:orderNo/refund', async (req, res) => {
  await delay(200)
  const orders = readJSON(DB.orders)
  const order = orders.find(o => o.orderNo === req.params.orderNo)
  if (!order) return res.status(404).json({ error: '订单不存在' })
  order.status = 7
  order.refundAt = new Date().toISOString().slice(0, 19).replace('T', ' ')
  writeJSON(DB.orders, orders)
  res.json({ success: true })
})

// ===== 订单进度（小程序用） =====
app.get('/api/orders/:orderNo/progress', async (req, res) => {
  await delay(150)
  const orders = readJSON(DB.orders)
  const order = orders.find(o => o.orderNo === req.params.orderNo)
  if (!order) return res.status(404).json({ error: '订单不存在' })

  const s = order.status
  const progress = [
    { action: '下单成功', time: order.createdAt, status: 'done' },
    { action: s >= 1 ? '支付成功' : '等待支付', time: order.paidAt || '', status: s >= 1 ? 'done' : s === 0 ? 'current' : 'pending' },
    { action: '商家已确认', time: s >= 2 ? order.paidAt || order.createdAt : '', status: s >= 2 ? 'done' : s >= 1 ? 'current' : 'pending' },
    { action: '备货中', time: '', status: s >= 3 ? 'done' : s >= 2 ? 'current' : 'pending' },
    { action: '到店自提', time: s >= 4 ? '已提货' : '预计 ' + (order.estimatedDate || ''), status: s >= 4 ? 'done' : s >= 3 ? 'current' : 'pending' },
    { action: '交易完成', time: order.completedAt || '', status: s >= 4 ? 'done' : 'pending' }
  ]
  if (s >= 5) {
    progress.push({ action: s === 7 ? '已退款' : '已取消', time: order.refundAt || order.completedAt || '', status: 'done' })
  }
  res.json(progress)
})

// ===== 模拟微信支付 =====
app.post('/api/wxpay/pay', async (req, res) => {
  await delay(800)
  // 模拟支付成功
  const orders = readJSON(DB.orders)
  const order = orders.find(o => o.orderNo === req.body.orderNo)
  if (order) {
    order.status = 1
    order.paidAt = new Date().toISOString().slice(0, 19).replace('T', ' ')
    writeJSON(DB.orders, orders)
  }
  res.json({ success: true })
})

// ========================================
// 统计 API
// ========================================
app.get('/api/stats', async (req, res) => {
  await delay(150)
  const orders = readJSON(DB.orders)
  const totalOrders = orders.length
  const totalSales = orders.filter(o => o.status !== 5 && o.status !== 7).reduce((s, o) => s + o.actualPayment, 0)
  const pendingOrders = orders.filter(o => o.status === 0).length
  const processingOrders = orders.filter(o => o.status === 1 || o.status === 2).length
  const todayStr = new Date().toISOString().slice(0, 10)
  const todayOrders = orders.filter(o => o.createdAt.startsWith(todayStr)).length
  res.json({ totalOrders, totalSales, pendingOrders, processingOrders, todayOrders })
})

app.get('/api/stats/sales-trend', async (req, res) => {
  await delay(200)
  const days = Number(req.query.days) || 7
  const orders = readJSON(DB.orders)
  const data = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const dateStr = d.toISOString().slice(0, 10)
    const dayOrders = orders.filter(o => o.createdAt.startsWith(dateStr) && o.status !== 5 && o.status !== 7)
    data.push({
      date: (d.getMonth() + 1) + '/' + d.getDate(),
      sales: dayOrders.reduce((s, o) => s + o.actualPayment, 0),
      count: dayOrders.length
    })
  }
  res.json(data)
})

app.get('/api/stats/product-ranking', async (req, res) => {
  await delay(200)
  const products = readJSON(DB.products)
  const ranking = products
    .filter(p => p.status === 1)
    .sort((a, b) => b.salesCount - a.salesCount)
    .slice(0, 10)
    .map(p => ({ name: p.name, salesCount: p.salesCount, revenue: p.salesCount * p.price }))
  res.json(ranking)
})

// ========================================
// 取消订单（小程序）
// ========================================
app.post('/api/orders/:orderNo/cancel', async (req, res) => {
  await delay(200)
  const orders = readJSON(DB.orders)
  const order = orders.find(o => o.orderNo === req.params.orderNo)
  if (!order) return res.status(404).json({ error: '订单不存在' })
  order.status = 5
  writeJSON(DB.orders, orders)
  res.json({ success: true })
})

// ========================================
// 管理员登录 API
// ========================================
const MAX_LOGIN_ATTEMPTS = 5
const LOCK_DURATION_MS = 15 * 60 * 1000

app.post('/api/login', async (req, res) => {
  await delay(200)
  const { username, password } = req.body
  if (!username || !password) {
    return res.status(400).json({ success: false, error: '请输入账号和密码' })
  }

  const accounts = readJSON(DB.admin)
  const account = accounts.find(a => a.username === username)
  if (!account) {
    return res.status(401).json({ success: false, error: '账号或密码错误' })
  }

  if (account.lockedUntil) {
    const lockTime = new Date(account.lockedUntil).getTime()
    if (Date.now() < lockTime) {
      const remainMin = Math.ceil((lockTime - Date.now()) / 60000)
      return res.status(423).json({ success: false, error: `账号已锁定，请 ${remainMin} 分钟后重试` })
    }
    account.lockedUntil = null
    account.loginAttempts = 0
  }

  if (account.password !== password) {
    account.loginAttempts = (account.loginAttempts || 0) + 1
    if (account.loginAttempts >= MAX_LOGIN_ATTEMPTS) {
      account.lockedUntil = new Date(Date.now() + LOCK_DURATION_MS).toISOString()
    }
    writeJSON(DB.admin, accounts)
    const remainAttempts = MAX_LOGIN_ATTEMPTS - account.loginAttempts
    return res.status(401).json({
      success: false,
      error: `密码错误，还剩 ${remainAttempts} 次尝试机会`,
      remainAttempts
    })
  }

  account.loginAttempts = 0
  account.lockedUntil = null
  writeJSON(DB.admin, accounts)

  const token = Buffer.from(`admin:${account.username}:${Date.now()}`).toString('base64')
  res.json({
    success: true,
    token,
    username: account.username,
    name: account.name,
    needChangePassword: !account.passwordChanged
  })
})

// ========================================
// 启动
// ========================================
app.listen(PORT, () => {
  console.log(`✓ 数据服务已启动: http://localhost:${PORT}`)
  console.log(`  API 前缀: http://localhost:${PORT}/api`)
  console.log(`  管理后台: 打开 admin/login.html`)
  console.log(`  小程序: 确保开发者工具勾选"不校验合法域名"`)
})
