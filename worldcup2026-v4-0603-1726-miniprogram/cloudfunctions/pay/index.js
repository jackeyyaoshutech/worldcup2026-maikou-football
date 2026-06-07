// pay云函数 - 微信支付统一下单（含订单记录）
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const usersCollection = db.collection('users');
const ordersCollection = db.collection('orders');

/**
 * 发起支付
 * 1. 校验用户是否已付费
 * 2. 在数据库中创建订单记录
 * 3. 调用微信支付统一下单接口
 * 4. 返回支付参数给前端
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  if (!openid) {
    return { code: -1, data: null, message: '获取用户身份失败' };
  }

  try {
    // 检查用户是否已付费
    const userRes = await usersCollection.where({ _openid: openid }).get();
    if (userRes.data.length > 0 && userRes.data[0].is_paid) {
      return {
        code: -1,
        data: null,
        message: '您已解锁，无需重复支付'
      };
    }

    // 支付金额（6.9元=690分）
    const totalFee = 690;
    const body = '麦扣足球-全赛事解锁';

    // 生成更安全的订单号：WC + 时间戳 + 随机串 + openid后缀
    const outTradeNo = 'WC' + Date.now() + '_' + Math.random().toString(36).substring(2, 8) + '_' + openid.substring(0, 8);

    // 先在数据库中创建订单记录（status: 'pending'）
    await ordersCollection.add({
      data: {
        out_trade_no: outTradeNo,
        openid: openid,
        total_fee: totalFee,
        body: body,
        status: 'pending',       // pending -> paid -> refunded
        created_at: db.serverDate(),
        updated_at: db.serverDate()
      }
    });
    console.log('[pay] 订单已创建:', outTradeNo);

    // 调用云支付统一下单
    const res = await cloud.cloudPay.unifiedOrder({
      body: body,
      outTradeNo: outTradeNo,
      spbillCreateIp: '127.0.0.1',
      subMchId: '', // 子商户号，如果没有留空
      totalFee: totalFee,
      envId: cloud.DYNAMIC_CURRENT_ENV,
      functionName: 'payCallback' // 支付回调云函数
    });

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
    };
  } catch (err) {
    console.error('[pay] 统一下单失败:', err);
    return {
      code: -1,
      data: null,
      message: '创建订单失败，请稍后重试'
    };
  }
};
