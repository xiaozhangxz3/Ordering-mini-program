/**
 * 数据格式化工具 - 用于在 setData 前预处理展示数据
 */

// 格式化商品列表价格
function formatProducts(products) {
  return products.map(p => ({
    ...p,
    priceText: '¥' + (p.price / 100).toFixed(2),
    depositText: p.depositPrice ? '¥' + (p.depositPrice / 100).toFixed(2) : '',
    soldPercent: p.salesCount + p.remainingStock > 0
      ? Math.min(100, Math.round(p.salesCount / (p.salesCount + p.remainingStock) * 100))
      : 0,
    skus: p.skus ? p.skus.map(s => ({
      ...s,
      priceText: '¥' + (s.price / 100).toFixed(2),
      depositText: '¥' + (s.depositPrice / 100).toFixed(2)
    })) : []
  }))
}

// 格式化单个商品详情
function formatProductDetail(product) {
  if (!product) return null
  return {
    ...product,
    priceText: '¥' + (product.price / 100).toFixed(2),
    depositText: product.depositPrice ? '¥' + (product.depositPrice / 100).toFixed(2) : '',
    skus: product.skus ? product.skus.map(s => ({
      ...s,
      priceText: '¥' + (s.price / 100).toFixed(2),
      depositText: '¥' + (s.depositPrice / 100).toFixed(2)
    })) : []
  }
}

// 格式化金额（分 → 元显示）
function formatMoney(priceInCents) {
  return '¥' + (priceInCents / 100).toFixed(2)
}

module.exports = {
  formatProducts,
  formatProductDetail,
  formatMoney
}
