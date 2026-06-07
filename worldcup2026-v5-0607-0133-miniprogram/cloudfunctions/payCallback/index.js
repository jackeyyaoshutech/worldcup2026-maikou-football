// payCallback云函数 - 微信支付回调处理
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const usersCollection = db.collection('users')

/**
 * 处理微信支付回调
 * 1. 验证支付结果
 * 2. 更新用户is_paid状态
 * 3. 返回成功应答给微信
 */
exports.main = async (event, context) => {
  try {
    // 从支付回调中提取关键信息
    const {
      outTradeNo,    // 商户订单号
      totalFee,      // 订单金额
      resultCode,    // 支付结果
      openid         // 用户openid（支付回调中包含）
    } = event

    // 验证支付是否成功
    if (resultCode === 'SUCCESS') {
      // 验证金额（690分=6.9元）
      if (totalFee !== 690) {
        console.error('支付金额异常:', totalFee)
        return { errcode: -1, errmsg: '金额异常' }
      }

      // 查找用户并更新付费状态
      const userRes = await usersCollection.where({ _openid: openid }).get()
      if (userRes.data.length > 0) {
        await usersCollection.doc(userRes.data[0]._id).update({
          data: {
            is_paid: true,
            paid_at: db.serverDate(),
            updated_at: db.serverDate()
          }
        })
        console.log('用户付费状态更新成功, openid:', openid)
      } else {
        console.error('未找到用户记录, openid:', openid)
      }
    }

    // 返回成功应答给微信支付服务器
    return {
      errcode: 0,
      errmsg: 'SUCCESS'
    }
  } catch (err) {
    console.error('支付回调处理失败:', err)
    return {
      errcode: -1,
      errmsg: '处理失败'
    }
  }
}
