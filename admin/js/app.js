/* ===== 管理后台主逻辑 ===== */

// 页面配置
const PAGES = {
  dashboard: { title: '仪表盘', render: renderDashboard },
  orders: { title: '订单管理', render: renderOrders },
  products: { title: '商品管理', render: renderProducts },
  stats: { title: '数据统计', render: renderStats },
  settings: { title: '系统设置', render: renderSettings }
}

// 工具函数
const $ = (sel, ctx) => (ctx || document).querySelector(sel)
const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel))
const fmtMoney = v => '¥' + (v / 100).toFixed(2)
const fmtDate = d => { const date = new Date(d); return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}` }

const STATUS_MAP = {
  0: { text: '待付款', cls: 'tag-pending' },
  1: { text: '已付款', cls: 'tag-processing' },
  2: { text: '备货中', cls: 'tag-processing' },
  3: { text: '待取货', cls: 'tag-pickup' },
  4: { text: '已完成', cls: 'tag-done' },
  5: { text: '已取消', cls: 'tag-cancelled' },
  6: { text: '退款中', cls: 'tag-refund' },
  7: { text: '已退款', cls: 'tag-cancelled' }
}

// 初始化
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('adminName').textContent = localStorage.getItem('admin_name') || '管理员'
  updateDateTime()
  setInterval(updateDateTime, 1000)

  // 导航切换
  document.querySelectorAll('.nav-item').forEach(el => {
    el.addEventListener('click', function(e) {
      e.preventDefault()
      const page = this.dataset.page
      navigate(page)
    })
  })

  // 默认加载仪表盘
  navigate('dashboard')
})

function updateDateTime() {
  const now = new Date()
  const s = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`
  document.getElementById('datetime').textContent = s
}

function navigate(page) {
  // 更新导航高亮
  document.querySelectorAll('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.page === page))
  // 更新标题
  document.getElementById('pageTitle').textContent = PAGES[page].title
  // 渲染内容
  const content = document.getElementById('contentBody')
  PAGES[page].render(content)
  window.scrollTo(0, 0)
}

function logout() {
  localStorage.removeItem('admin_token')
  localStorage.removeItem('admin_name')
  window.location.href = 'login.html'
}

// ===== Toast =====
function showToast(msg, type = 'success') {
  const el = document.createElement('div')
  el.style.cssText = `position:fixed;top:20px;left:50%;transform:translateX(-50%);padding:10px 24px;border-radius:8px;color:#fff;font-size:14px;z-index:9999;animation:fadeIn 0.2s;${type === 'success' ? 'background:#07C160' : 'background:#ee0a24'}`
  el.textContent = msg
  document.body.appendChild(el)
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.3s'; setTimeout(() => el.remove(), 300) }, 2000)
}

// ===== Modal =====
function openModal(html, title = '') {
  const overlay = document.createElement('div')
  overlay.className = 'modal-overlay active'
  overlay.innerHTML = `
    <div class="modal-box">
      <div class="modal-header">
        <div class="modal-title">${title}</div>
        <span class="modal-close" onclick="this.closest('.modal-overlay').remove()">✕</span>
      </div>
      <div class="modal-body">${html}</div>
    </div>
  `
  document.body.appendChild(overlay)
  overlay.addEventListener('click', function(e) { if (e.target === this) this.remove() })
  return overlay
}

// ========================================
// 仪表盘
// ========================================
async function renderDashboard(el) {
  const [stats, trend] = await Promise.all([AdminApi.getStats(), AdminApi.getSalesTrend(7)])
  const orders = await AdminApi.getOrders({ pageSize: 5 })

  el.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon green">📦</div>
        <div class="stat-info">
          <div class="stat-number">${stats.totalOrders}</div>
          <div class="stat-label">总订单数</div>
          <div class="stat-change up">今日 +${stats.todayOrders}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon blue">💰</div>
        <div class="stat-info">
          <div class="stat-number">${(stats.totalSales/100).toFixed(0)}</div>
          <div class="stat-label">总销售额(元)</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon orange">⏳</div>
        <div class="stat-info">
          <div class="stat-number">${stats.pendingOrders}</div>
          <div class="stat-label">待处理订单</div>
          <div class="stat-change">需尽快处理</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon red">👨‍🍳</div>
        <div class="stat-info">
          <div class="stat-number">${stats.processingOrders}</div>
          <div class="stat-label">进行中</div>
        </div>
      </div>
    </div>

    <div class="dashboard-grid">
      <div class="card">
        <div class="card-header">
          <div class="card-title">最近订单</div>
          <button class="btn btn-sm" onclick="navigate('orders')">查看全部</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>订单号</th><th>商品</th><th>金额</th><th>状态</th><th>时间</th></tr></thead>
            <tbody>
              ${orders.items.map(o => `
                <tr style="cursor:pointer" onclick="navigate('orders')">
                  <td style="font-family:monospace;font-size:12px">${o.orderNo}</td>
                  <td>${o.productName} ×${o.quantity}</td>
                  <td style="font-weight:600">${fmtMoney(o.actualPayment)}</td>
                  <td><span class="tag ${STATUS_MAP[o.status].cls}">${STATUS_MAP[o.status].text}</span></td>
                  <td style="font-size:12px;color:#999">${o.createdAt}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">快速操作</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px">
          <button class="btn btn-primary btn-block" onclick="navigate('orders')" style="text-align:center">📋 处理待办订单</button>
          <button class="btn btn-block" onclick="navigate('products')" style="text-align:center">🏷️ 管理商品</button>
          <button class="btn btn-block" onclick="navigate('stats')" style="text-align:center">📈 查看数据统计</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">近7天销售趋势</div>
        </div>
        <div style="display:flex;align-items:flex-end;gap:6px;height:120px;padding:10px 0">
          ${trend.map((d, i) => {
            const max = Math.max(...trend.map(t => t.sales), 1)
            const h = Math.max(8, (d.sales / max) * 100)
            return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px">
              <div style="font-size:10px;color:#999">${(d.sales/100).toFixed(0)}</div>
              <div style="width:100%;background:#07C160;border-radius:4px 4px 0 0;height:${h}px;min-height:8px;opacity:${0.4 + (i === trend.length-1 ? 0.3 : 0)}"></div>
              <div style="font-size:10px;color:#999">${d.date}</div>
            </div>`
          }).join('')}
        </div>
      </div>
    </div>
  `
}

// ========================================
// 订单管理
// ========================================
async function renderOrders(el) {
  let filterStatus = ''
  let filterKeyword = ''

  const loadOrders = async (page = 1) => {
    const res = await AdminApi.getOrders({ status: filterStatus, keyword: filterKeyword, page, pageSize: 8 })
    renderTable(res, page)
  }

  const renderTable = (res, page) => {
    const tbody = document.getElementById('orderTableBody')
    if (!tbody) return
    if (res.items.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state">暂无订单数据</div></td></tr>'
      return
    }
    tbody.innerHTML = res.items.map(o => `
      <tr>
        <td style="font-family:monospace;font-size:12px">${o.orderNo}</td>
        <td>${o.productName} ×${o.quantity}</td>
        <td>${o.userName}</td>
        <td style="font-weight:600">${fmtMoney(o.actualPayment)}</td>
        <td><span class="tag ${STATUS_MAP[o.status].cls}">${STATUS_MAP[o.status].text}</span></td>
        <td>
          <button class="btn btn-sm btn-ghost" onclick="showOrderDetail('${o.orderNo}')">详情</button>
          ${o.status === 0 ? `<button class="btn btn-sm btn-primary" onclick="handleOrderAction('${o.orderNo}',1)">确认收款</button>` : ''}
          ${o.status === 1 ? `<button class="btn btn-sm btn-primary" onclick="handleOrderAction('${o.orderNo}',2)">开始备货</button>` : ''}
          ${o.status === 2 ? `<button class="btn btn-sm btn-primary" onclick="handleOrderAction('${o.orderNo}',3)">标记可取</button>` : ''}
          ${o.status === 3 ? `<button class="btn btn-sm btn-primary" onclick="handleOrderAction('${o.orderNo}',4)">完成</button>` : ''}
          ${[1,2,3].includes(o.status) ? `<button class="btn btn-sm btn-danger" onclick="refundOrder('${o.orderNo}')">退款</button>` : ''}
        </td>
      </tr>
    `).join('')

    // 分页
    const totalPages = Math.ceil(res.total / 8)
    const pagination = document.getElementById('orderPagination')
    if (pagination) {
      let html = `<button class="btn btn-sm" onclick="loadOrders(${page-1})" ${page <= 1 ? 'disabled' : ''}>‹</button>
        <span class="page-info">第 ${page}/${totalPages} 页 (共${res.total}条)</span>
        <button class="btn btn-sm" onclick="loadOrders(${page+1})" ${page >= totalPages ? 'disabled' : ''}>›</button>`
      pagination.innerHTML = html
    }
  }

  el.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div class="card-title">订单列表</div>
      </div>
      <div class="search-bar">
        <select class="form-select" id="orderFilterStatus">
          <option value="">全部状态</option>
          <option value="0">待付款</option>
          <option value="1">已付款</option>
          <option value="2">备货中</option>
          <option value="3">待取货</option>
          <option value="4">已完成</option>
          <option value="5">已取消</option>
          <option value="6">退款中</option>
          <option value="7">已退款</option>
        </select>
        <input type="text" class="form-input" id="orderFilterKeyword" placeholder="搜索订单号/商品/客户" style="width:220px">
        <button class="btn btn-primary" id="orderSearchBtn">搜索</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>订单号</th><th>商品</th><th>客户</th><th>金额</th><th>状态</th><th>操作</th></tr></thead>
          <tbody id="orderTableBody"><tr><td colspan="6"><div class="empty-state">加载中...</div></td></tr></tbody>
        </table>
      </div>
      <div class="pagination" id="orderPagination"></div>
    </div>
  `

  // 绑定事件
  document.getElementById('orderSearchBtn').addEventListener('click', () => {
    filterStatus = document.getElementById('orderFilterStatus').value
    filterKeyword = document.getElementById('orderFilterKeyword').value
    loadOrders(1)
  })

  // 挂载到全局供 onclick 调用
  window.loadOrders = loadOrders
  window.showOrderDetail = showOrderDetail
  window.handleOrderAction = handleOrderAction
  window.refundOrder = refundOrder

  loadOrders(1)
}

async function showOrderDetail(orderNo) {
  const order = await AdminApi.getOrderDetail(orderNo)
  const html = `
    <div class="detail-grid">
      <div class="detail-item"><div class="detail-label">订单号</div><div class="detail-value" style="font-family:monospace">${order.orderNo}</div></div>
      <div class="detail-item"><div class="detail-label">订单状态</div><div class="detail-value"><span class="tag ${STATUS_MAP[order.status].cls}">${STATUS_MAP[order.status].text}</span></div></div>
      <div class="detail-item"><div class="detail-label">客户</div><div class="detail-value">${order.userName}</div></div>
      <div class="detail-item"><div class="detail-label">商品</div><div class="detail-value">${order.productName} ${order.skuName} ×${order.quantity}</div></div>
      <div class="detail-item"><div class="detail-label">总金额</div><div class="detail-value" style="font-weight:600;color:#ee0a24">${fmtMoney(order.totalPrice)}</div></div>
      <div class="detail-item"><div class="detail-label">实付金额</div><div class="detail-value" style="font-weight:600">${fmtMoney(order.actualPayment)}</div></div>
      <div class="detail-item"><div class="detail-label">支付方式</div><div class="detail-value">${order.paymentType === 1 ? '全款支付' : '定金支付'}</div></div>
      <div class="detail-item"><div class="detail-label">预计可取</div><div class="detail-value">${order.estimatedDate || '待确认'}</div></div>
      <div class="detail-item"><div class="detail-label">提货方式</div><div class="detail-value">到店自提</div></div>
      <div class="detail-item"><div class="detail-label">备注</div><div class="detail-value">${order.remark || '无'}</div></div>
      <div class="detail-item"><div class="detail-label">下单时间</div><div class="detail-value" style="font-size:12px;color:#999">${order.createdAt}</div></div>
      <div class="detail-item"><div class="detail-label">支付时间</div><div class="detail-value" style="font-size:12px;color:#999">${order.paidAt || '未支付'}</div></div>
    </div>
    <div class="action-btns">
      ${order.status === 0 ? `<button class="btn btn-primary" onclick="handleActionFromModal('${order.orderNo}',1)">确认收款</button>` : ''}
      ${order.status === 1 ? `<button class="btn btn-primary" onclick="handleActionFromModal('${order.orderNo}',2)">开始备货</button>` : ''}
      ${order.status === 2 ? `<button class="btn btn-primary" onclick="handleActionFromModal('${order.orderNo}',3)">标记可取</button>` : ''}
      ${order.status === 3 ? `<button class="btn btn-primary" onclick="handleActionFromModal('${order.orderNo}',4)">完成订单</button>` : ''}
      ${[1,2,3].includes(order.status) ? `<button class="btn btn-danger" onclick="handleRefundFromModal('${order.orderNo}')">退款</button>` : ''}
    </div>
  `
  const modal = openModal(html, '订单详情')
  window.handleActionFromModal = async (no, status) => {
    await AdminApi.updateOrderStatus(no, status)
    modal.remove()
    showToast('操作成功')
    navigate('orders')
  }
  window.handleRefundFromModal = async (no) => {
    if (confirm('确定对此订单进行退款？')) {
      await AdminApi.refundOrder(no)
      modal.remove()
      showToast('已退款')
      navigate('orders')
    }
  }
}

async function handleOrderAction(orderNo, status) {
  const actions = { 1: '确认收款', 2: '开始备货', 3: '标记可取', 4: '完成订单' }
  if (confirm(`确定${actions[status]}？`)) {
    await AdminApi.updateOrderStatus(orderNo, status)
    showToast(`${actions[status]}成功`)
    navigate('orders')
  }
}

async function refundOrder(orderNo) {
  if (confirm('确定对此订单进行退款？')) {
    await AdminApi.refundOrder(orderNo)
    showToast('已退款')
    navigate('orders')
  }
}

// ========================================
// 商品管理
// ========================================
async function renderProducts(el) {
  const loadProducts = async () => {
    const res = await AdminApi.getProducts()
    const tbody = document.getElementById('productTableBody')
    if (!tbody) return
    if (res.items.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state">暂无商品</div></td></tr>'
      return
    }
    tbody.innerHTML = res.items.map(p => `
      <tr>
        <td><img src="${p.coverImage}" style="width:40px;height:40px;border-radius:4px;object-fit:cover" onerror="this.style.display='none'"></td>
        <td><strong>${p.name}</strong></td>
        <td style="font-weight:600">${fmtMoney(p.price)}</td>
        <td><span class="tag ${p.isPresale ? 'tag-orange' : 'tag-done'}">${p.isPresale ? '预售' : '普通'}</span></td>
        <td>${p.remainingStock}/${p.stock}</td>
        <td>${p.salesCount}</td>
        <td>
          <label class="switch">
            <input type="checkbox" ${p.status === 1 ? 'checked' : ''} onchange="toggleProductStatus(${p.id}, this.checked)">
            <span class="switch-slider"></span>
          </label>
        </td>
        <td>
          <button class="btn btn-sm btn-ghost" onclick="editProduct(${p.id})">编辑</button>
          <button class="btn btn-sm btn-danger" onclick="deleteProduct(${p.id})">删除</button>
        </td>
      </tr>
    `).join('')
  }

  el.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div class="card-title">商品列表</div>
        <button class="btn btn-primary" onclick="editProduct(0)">+ 新增商品</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>图片</th><th>名称</th><th>价格</th><th>类型</th><th>库存</th><th>销量</th><th>状态</th><th>操作</th></tr></thead>
          <tbody id="productTableBody"><tr><td colspan="8"><div class="empty-state">加载中...</div></td></tr></tbody>
        </table>
      </div>
    </div>
  `

  window.toggleProductStatus = async (id, checked) => {
    await AdminApi.saveProduct({ id, status: checked ? 1 : 0 })
    showToast(checked ? '已上架' : '已下架')
  }

  window.editProduct = async (id) => {
    const categories = await AdminApi.getCategories()
    let product = { id: 0, name: '', categoryId: categories[0]?.id || 1, price: 0, depositPrice: 0, stock: 0, description: '', preOrderDays: 1, isPresale: false, coverImage: '', skus: [{ name: '默认', price: 0, depositPrice: 0, stock: 0 }] }
    if (id > 0) {
      product = await AdminApi.getProductDetail(id)
    }
    const isNew = id === 0
    renderProductForm(product, categories, isNew, loadProducts)
  }

  window.deleteProduct = async (id) => {
    if (confirm('确定删除此商品？')) {
      await AdminApi.deleteProduct(id)
      showToast('已删除')
      loadProducts()
    }
  }

  await loadProducts()
}

function renderProductForm(product, categories, isNew, refreshCallback) {
  const html = `
    <form id="productForm">
      <input type="hidden" name="id" value="${product.id}">
      <div class="form-row">
        <div class="form-group">
          <label>商品名称</label>
          <input type="text" class="form-input" name="name" value="${product.name}" required>
        </div>
        <div class="form-group">
          <label>分类</label>
          <select class="form-select" name="categoryId">
            ${categories.map(c => `<option value="${c.id}" ${c.id === product.categoryId ? 'selected' : ''}>${c.name}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>全款价格（元）</label>
          <input type="number" class="form-input" name="price" value="${(product.price / 100).toFixed(2)}" step="0.01" required>
        </div>
        <div class="form-group">
          <label>定金价格（元，0表示不支持定金）</label>
          <input type="number" class="form-input" name="depositPrice" value="${(product.depositPrice / 100).toFixed(2)}" step="0.01">
        </div>
        <div class="form-group">
          <label>总库存</label>
          <input type="number" class="form-input" name="stock" value="${product.stock}" required>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>提前预定天数</label>
          <input type="number" class="form-input" name="preOrderDays" value="${product.preOrderDays}">
        </div>
        <div class="form-group">
          <label>商品类型</label>
          <select class="form-select" name="isPresale">
            <option value="false" ${!product.isPresale ? 'selected' : ''}>普通商品</option>
            <option value="true" ${product.isPresale ? 'selected' : ''}>预售商品</option>
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>商品描述</label>
        <textarea class="form-textarea" name="description">${product.description || ''}</textarea>
      </div>
      <div class="form-group">
        <label>封面图链接</label>
        <input type="text" class="form-input" name="coverImage" value="${product.coverImage || ''}" placeholder="输入图片URL">
      </div>
      <div class="form-group">
        <label>规格管理</label>
        <div id="skuList">
          ${(product.skus || []).map((sku, i) => `
            <div class="sku-group">
              <input type="text" class="form-input form-input-sm" name="sku_name_${i}" value="${sku.name}" placeholder="规格名" style="width:120px">
              <input type="number" class="form-input form-input-sm" name="sku_price_${i}" value="${(sku.price / 100).toFixed(2)}" placeholder="价格" step="0.01" style="width:100px">
              <input type="number" class="form-input form-input-sm" name="sku_deposit_${i}" value="${(sku.depositPrice / 100).toFixed(2)}" placeholder="定金" step="0.01" style="width:100px">
              <input type="number" class="form-input form-input-sm" name="sku_stock_${i}" value="${sku.stock}" placeholder="库存" style="width:80px">
              <span class="btn-remove" onclick="this.parentElement.remove()">✕</span>
            </div>
          `).join('')}
        </div>
        <button type="button" class="btn btn-sm" style="margin-top:8px" onclick="addSkuRow()">+ 添加规格</button>
      </div>
    </form>
  `

  const modal = openModal(html, isNew ? '新增商品' : '编辑商品')

  // 添加底部按钮
  const footer = document.createElement('div')
  footer.className = 'modal-footer'
  footer.innerHTML = `
    <button class="btn" onclick="this.closest('.modal-overlay').remove()">取消</button>
    <button class="btn btn-primary" id="saveProductBtn">保存</button>
  `
  modal.querySelector('.modal-box').appendChild(footer)

  window.addSkuRow = () => {
    const list = document.getElementById('skuList')
    const idx = list.children.length
    const div = document.createElement('div')
    div.className = 'sku-group'
    div.innerHTML = `
      <input type="text" class="form-input form-input-sm" name="sku_name_${idx}" placeholder="规格名" style="width:120px">
      <input type="number" class="form-input form-input-sm" name="sku_price_${idx}" placeholder="价格" step="0.01" style="width:100px">
      <input type="number" class="form-input form-input-sm" name="sku_deposit_${idx}" placeholder="定金" step="0.01" style="width:100px">
      <input type="number" class="form-input form-input-sm" name="sku_stock_${idx}" placeholder="库存" style="width:80px">
      <span class="btn-remove" onclick="this.parentElement.remove()">✕</span>
    `
    list.appendChild(div)
  }

  document.getElementById('saveProductBtn').addEventListener('click', async () => {
    const form = document.getElementById('productForm')
    const fd = new FormData(form)
    const data = {
      id: Number(fd.get('id')),
      name: fd.get('name'),
      categoryId: Number(fd.get('categoryId')),
      price: Math.round(parseFloat(fd.get('price')) * 100),
      depositPrice: Math.round(parseFloat(fd.get('depositPrice') || 0) * 100),
      stock: Number(fd.get('stock')),
      description: fd.get('description'),
      preOrderDays: Number(fd.get('preOrderDays')),
      isPresale: fd.get('isPresale') === 'true',
      coverImage: fd.get('coverImage')
    }

    // 收集规格
    const skus = []
    const skuGroups = document.querySelectorAll('.sku-group')
    skuGroups.forEach((g, i) => {
      const name = g.querySelector(`[name="sku_name_${i}"]`)?.value
      const price = parseFloat(g.querySelector(`[name="sku_price_${i}"]`)?.value)
      const deposit = parseFloat(g.querySelector(`[name="sku_deposit_${i}"]`)?.value || 0)
      const stock = Number(g.querySelector(`[name="sku_stock_${i}"]`)?.value)
      if (name && !isNaN(price)) {
        skus.push({ name, price: Math.round(price * 100), depositPrice: Math.round(deposit * 100), stock })
      }
    })
    if (skus.length > 0) data.skus = skus

    // 基本验证
    if (!data.name) { showToast('请输入商品名称', 'error'); return }
    if (data.price <= 0) { showToast('请输入有效价格', 'error'); return }

    await AdminApi.saveProduct(data)
    modal.remove()
    showToast(isNew ? '商品已添加' : '商品已更新')
    refreshCallback()
  })
}

// ========================================
// 数据统计
// ========================================
async function renderStats(el) {
  const [stats, trend, ranking] = await Promise.all([
    AdminApi.getStats(),
    AdminApi.getSalesTrend(30),
    AdminApi.getProductRanking()
  ])

  const maxSales = Math.max(...trend.map(t => t.sales), 1)

  el.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon green">📊</div>
        <div class="stat-info">
          <div class="stat-number">${stats.totalOrders}</div>
          <div class="stat-label">累计订单</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon blue">💰</div>
        <div class="stat-info">
          <div class="stat-number">${(stats.totalSales/100).toFixed(2)}</div>
          <div class="stat-label">累计销售额(元)</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon orange">📅</div>
        <div class="stat-info">
          <div class="stat-number">${stats.todayOrders}</div>
          <div class="stat-label">今日订单</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon red">⏳</div>
        <div class="stat-info">
          <div class="stat-number">${stats.pendingOrders}</div>
          <div class="stat-label">待处理</div>
        </div>
      </div>
    </div>

    <div class="card" style="margin-bottom:16px">
      <div class="card-header">
        <div class="card-title">近30天销售趋势</div>
      </div>
      <div style="display:flex;align-items:flex-end;gap:3px;height:180px;padding:16px 0">
        ${trend.map(d => {
          const h = Math.max(6, (d.sales / maxSales) * 160)
          return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px">
            <div style="font-size:9px;color:#999">${(d.sales/100).toFixed(0)}</div>
            <div style="width:100%;background:linear-gradient(to top, #07C160, #06ad56);border-radius:3px 3px 0 0;height:${h}px;opacity:${0.5 + (d.sales/maxSales) * 0.5}"></div>
            <div style="font-size:9px;color:#999;transform:rotate(-45deg);transform-origin:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:30px">${d.date}</div>
          </div>`
        }).join('')}
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">商品销量排行 TOP10</div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>排名</th><th>商品名称</th><th>销量</th><th>预估收入</th></tr></thead>
          <tbody>
            ${ranking.map((p, i) => `
              <tr>
                <td style="font-size:16px;font-weight:700;color:${i < 3 ? '#ff6b35' : '#999'}">${i + 1}</td>
                <td><strong>${p.name}</strong></td>
                <td>${p.salesCount} 件</td>
                <td style="font-weight:600">${fmtMoney(p.revenue)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `
}

// ========================================
// 系统设置
// ========================================
function renderSettings(el) {
  el.innerHTML = `
    <div class="card" style="margin-bottom:16px">
      <div class="card-header">
        <div class="card-title">预定规则配置</div>
      </div>
      <form id="settingsForm" style="max-width:500px">
        <div class="form-group">
          <label>默认提前预定天数</label>
          <input type="number" class="form-input" value="3">
        </div>
        <div class="form-group">
          <label>定金比例（%）</label>
          <input type="number" class="form-input" value="30" min="0" max="100">
        </div>
        <div class="form-group">
          <label>订单自动取消时间（分钟）</label>
          <input type="number" class="form-input" value="30">
        </div>
        <button type="button" class="btn btn-primary" onclick="showToast('设置已保存')">保存设置</button>
      </form>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">管理员信息</div>
      </div>
      <div style="max-width:500px">
        <div class="form-group">
          <label>当前管理员</label>
          <input type="text" class="form-input" value="${localStorage.getItem('admin_name') || 'admin'}" disabled>
        </div>
        <div class="form-group">
          <label>修改密码</label>
          <input type="password" class="form-input" placeholder="输入新密码">
        </div>
        <button type="button" class="btn btn-primary" onclick="showToast('密码修改成功')">修改密码</button>
      </div>
    </div>
  `
}
