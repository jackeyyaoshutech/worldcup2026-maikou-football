// pay云函数 - 微信支付统一下单
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const usersCollection = db.collection('users')

/**
 * 发起支付
 * 1. 校验用户是否已付费
 * 2. 调用微信支付统一下单接口
 * 3. 返回支付参数给前端
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  try {
    // 检查用户是否已付费
    const userRes = await usersCollection.where({ _openid: openid }).get()
    if (userRes.data.length > 0 && userRes.data[0].is_paid) {
      return {
        code: -1,
        data: null,
        message: '您已解锁，无需重复支付'
      }
    }

    // 支付金额（6.9元=690分）
    const totalFee = 690
    const body = '2026世界杯预测助手-全赛事解锁'

    // 调用云支付统一下单
    const res = await cloud.cloudPay.unifiedOrder({
      body: body,
      outTradeNo: 'WC2026_' + Date.now() + '_' + openid.substring(0, 8),
      spbillCreateIp: '127.0.0.1',
      subMchId: '', // 子商户号，如果没有留空
      totalFee: totalFee,
      envId: cloud.DYNAMIC_CURRENT_ENV,
      functionName: 'payCallback' // 支付回调云函数
    })

    // 返回支付参数
    return {
      code: 0,
      data: {
        timeStamp: res.timeStamp,
        nonceStr: res.nonceStr,
        package: res.package,
        signType: 'MD5',
        paySign: res.paySign
      },
      message: 'success'
    }
  } catch (err) {
    console.error('统一下单失败:', err)
    return {
      code: -1,
      data: null,
      message: '创建订单失败，请稍后重试'
    }
  }
}
