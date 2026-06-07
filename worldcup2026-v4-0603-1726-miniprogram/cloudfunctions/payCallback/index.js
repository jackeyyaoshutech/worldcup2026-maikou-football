// payCallback云函数 - 微信支付回调处理（含订单验证）
const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();
const _ = db.command;
const usersCollection = db.collection('users');
const ordersCollection = db.collection('orders');

/**
 * 处理微信支付回调
 * 1. 验证支付结果
 * 2. 校验订单真实性（查询 orders 集合）
 * 3. 防重放：已支付订单直接返回成功
 * 4. 更新订单状态 + 用户 is_paid
 * 5. 返回成功应答给微信
 */
exports.main = async (event, context) => {
  try {
    // 兼容两种字段命名（云开发映射 vs 原始回调）
    const outTradeNo = event.outTradeNo || event.out_trade_no || '';
    const totalFee = event.totalFee || event.total_fee || 0;
    const resultCode = event.resultCode || event.result_code || '';
    const transactionId = event.transactionId || event.transaction_id || '';

    console.log('[payCallback] 收到回调:', { outTradeNo, totalFee, resultCode, transactionId });

    if (!outTradeNo) {
      console.error('[payCallback] 缺少 outTradeNo');
      return { errcode: -1, errmsg: '缺少订单号' };
    }

    // 根据 outTradeNo 查询订单
    const orderRes = await ordersCollection.where({ out_trade_no: outTradeNo }).get();
    if (orderRes.data.length === 0) {
      console.error('[payCallback] 订单不存在:', outTradeNo);
      return { errcode: -1, errmsg: '订单不存在' };
    }

    const order = orderRes.data[0];

    // 防重放：订单已支付，直接返回成功
    if (order.status === 'paid') {
      console.log('[payCallback] 订单已处理，跳过:', outTradeNo);
      return { errcode: 0, errmsg: 'SUCCESS' };
    }

    // 验证支付是否成功
    if (resultCode !== 'SUCCESS') {
      console.log('[payCallback] 支付未成功:', resultCode);
      // 更新订单状态为 failed
      await ordersCollection.doc(order._id).update({
        data: {
          status: 'failed',
          fail_reason: resultCode,
          updated_at: db.serverDate()
        }
      });
      return { errcode: 0, errmsg: 'SUCCESS' }; // 仍返回成功，避免微信重复回调
    }

    // 验证金额（防篡改）
    if (totalFee !== order.total_fee) {
      console.error('[payCallback] 金额异常:', { expected: order.total_fee, actual: totalFee });
      await ordersCollection.doc(order._id).update({
        data: {
          status: 'suspicious',
          suspicious_reason: '金额不匹配',
          callback_data: event,
          updated_at: db.serverDate()
        }
      });
      return { errcode: -1, errmsg: '金额异常' };
    }

    // 使用事务确保原子性：更新订单状态 + 更新用户 is_paid
    const wxContext = cloud.getWXContext();
    const payerOpenid = order.openid; // 以订单中的 openid 为准，不以回调中的为准

    await db.runTransaction(async (transaction) => {
      // 1. 更新订单状态
      await transaction.collection('orders').doc(order._id).update({
        data: {
          status: 'paid',
          transaction_id: transactionId,
          paid_at: db.serverDate(),
          callback_data: event,
          updated_at: db.serverDate()
        }
      });

      // 2. 查找用户并更新 is_paid
      const userRes = await transaction.collection('users').where({ _openid: payerOpenid }).get();
      if (userRes.data.length > 0) {
        await transaction.collection('users').doc(userRes.data[0]._id).update({
          data: {
            is_paid: true,
            paid_at: db.serverDate(),
            updated_at: db.serverDate()
          }
        });
        console.log('[payCallback] 用户付费状态更新成功, openid:', payerOpenid);
      } else {
        console.error('[payCallback] 未找到用户记录, openid:', payerOpenid);
        // 用户记录不存在，创建一条（兜底）
        await transaction.collection('users').add({
          data: {
            _openid: payerOpenid,
            is_paid: true,
            paid_at: db.serverDate(),
            created_at: db.serverDate(),
            updated_at: db.serverDate()
          }
        });
      }
    });

    console.log('[payCallback] 订单处理成功:', outTradeNo);

    // 返回成功应答给微信支付服务器（重要！否则微信会重复回调）
    return {
      errcode: 0,
      errmsg: 'SUCCESS'
    };
  } catch (err) {
    console.error('[payCallback] 处理失败:', err);
    // 注意：回调失败返回非0时，微信会重复发送回调（最多10次）
    return {
      errcode: -1,
      errmsg: '处理失败'
    };
  }
};
