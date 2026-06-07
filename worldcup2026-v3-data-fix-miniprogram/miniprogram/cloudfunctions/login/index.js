// login — 登录/注册/更新用户信息（昵称/邮箱/手机/微信授权）
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const usersCollection = db.collection('users');

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const { nickname, email, phone, wechat_authorized } = event;

  try {
    const userQuery = await usersCollection.where({ _openid: openid }).get();

    if (userQuery.data.length > 0) {
      const docId = userQuery.data[0]._id;
      const updateData = { updated_at: db.serverDate() };
      if (nickname !== undefined) updateData.nickname = nickname;
      if (email !== undefined) updateData.email = email;
      if (phone !== undefined) updateData.phone = phone;
      if (wechat_authorized !== undefined) updateData.wechat_authorized = wechat_authorized;

      const hasUpdate = Object.keys(updateData).length > 1;
      if (hasUpdate) {
        await usersCollection.doc(docId).update({ data: updateData });
      }

      const user = userQuery.data[0];
      return {
        code: 0,
        data: {
          openid,
          nickname: nickname !== undefined ? nickname : (user.nickname || ''),
          email: email !== undefined ? email : (user.email || ''),
          phone: phone !== undefined ? phone : (user.phone || ''),
          wechat_authorized: wechat_authorized !== undefined ? wechat_authorized : (user.wechat_authorized || false),
          is_paid: user.is_paid || false,
          is_new: false
        },
        message: 'success'
      };
    } else {
      // 新用户
      const newUser = {
        _openid: openid,
        nickname: nickname || '',
        email: email || '',
        phone: phone || '',
        wechat_authorized: wechat_authorized || false,
        is_paid: false,
        created_at: db.serverDate(),
        updated_at: db.serverDate()
      };
      await usersCollection.add({ data: newUser });

      return {
        code: 0,
        data: { openid, nickname: nickname || '', email: email || '', phone: phone || '', wechat_authorized: wechat_authorized || false, is_paid: false, is_new: true },
        message: 'success'
      };
    }
  } catch (err) {
    console.error('login error:', err);
    return { code: -1, data: null, message: '登录失败' };
  }
};
