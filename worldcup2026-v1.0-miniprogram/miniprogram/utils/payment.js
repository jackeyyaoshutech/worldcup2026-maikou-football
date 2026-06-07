// payment.js - 微信支付流程封装

const { PAY_AMOUNT } = require('./constants')
const { pay } = require('./cloud')

/**
 * 发起微信支付流程
 * 1. 调用pay云函数获取支付参数
 * 2. 调用wx.requestPayment拉起支付
 * 3. 支付成功后更新globalData
 * @returns {Promise<boolean>} 支付是否成功
 */
async function doPayment() {
  const app = getApp()
  try {
    // 第一步：调用云函数获取支付参数
    wx.showLoading({ title: '正在创建订单...' })
    const payParams = await pay()
    wx.hideLoading()

    // 第二步：调用微信支付
    const payResult = await wxPay(payParams)

    // 第三步：支付成功，更新全局状态
    if (payResult) {
      app.globalData.isPaid = true
      wx.showToast({
        title: '解锁成功',
        icon: 'success',
        duration: 1500
      })
    }
    return payResult
  } catch (err) {
    wx.hideLoading()
    // 用户取消支付
    if (err.errMsg && err.errMsg.indexOf('cancel') !== -1) {
      wx.showToast({
        title: '已取消支付',
        icon: 'none',
        duration: 1500
      })
      return false
    }
    // 支付失败
    console.error('支付失败:', err)
    wx.showToast({
      title: err.message || '支付失败，请稍后重试',
      icon: 'none',
      duration: 2000
    })
    return false
  }
}

/**
 * 调用微信支付接口
 * @param {object} params - 支付参数
 * @param {string} params.timeStamp - 时间戳
 * @param {string} params.nonceStr - 随机字符串
 * @param {string} params.package - 订单详情扩展字符串
 * @param {string} params.signType - 签名类型
 * @param {string} params.paySign - 签名
 * @returns {Promise<boolean>} 支付是否成功
 */
function wxPay(params) {
  return new Promise((resolve, reject) => {
    wx.requestPayment({
      timeStamp: params.timeStamp,
      nonceStr: params.nonceStr,
      package: params.package,
      signType: params.signType || 'MD5',
      paySign: params.paySign,
      success: (res) => {
        resolve(true)
      },
      fail: (err) => {
        reject(err)
      }
    })
  })
}

/**
 * 获取支付金额描述
 * @returns {string} 金额描述字符串
 */
function getAmountDesc() {
  return `¥${(PAY_AMOUNT / 100).toFixed(2)}`
}

module.exports = {
  doPayment,
  getAmountDesc
}
