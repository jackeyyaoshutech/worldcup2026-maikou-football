// login — 登录/注册/更新用户信息（含输入验证）
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const usersCollection = db.collection('users');

// 简单输入验证
function validateInput({ nickname, email, phone, wechat_authorized }) {
  const errors = [];

  if (nickname !== undefined) {
    if (typeof nickname !== 'string') {
      errors.push('nickname 必须是字符串');
    } else if (nickname.length > 50) {
      errors.push('nickname 长度不能超过50字符');
    } else if (/[<>'"\\]/.test(nickname)) {
      errors.push('nickname 包含非法字符');
    }
  }

  if (email !== undefined && email !== '') {
    if (typeof email !== 'string') {
      errors.push('email 必须是字符串');
    } else if (email.length > 100) {
      errors.push('email 长度不能超过100字符');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push('email 格式不正确');
    }
  }

  if (phone !== undefined && phone !== '') {
    if (typeof phone !== 'string') {
      errors.push('phone 必须是字符串');
    } else if (!/^1[3-9]\d{9}$/.test(phone)) {
      errors.push('phone 格式不正确（需为11位中国大陆手机号）');
    }
  }

  if (wechat_authorized !== undefined && typeof wechat_authorized !== 'boolean') {
    errors.push('wechat_authorized 必须是布尔值');
  }

  return errors;
}

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  if (!openid) {
    return { code: -1, data: null, message: '获取用户身份失败' };
  }

  const { nickname, email, phone, wechat_authorized } = event;

  // 输入验证
  const errors = validateInput({ nickname, email, phone, wechat_authorized });
  if (errors.length > 0) {
    return { code: -1, data: null, message: errors.join('; ') };
  }

  try {
    const userQuery = await usersCollection.where({ _openid: openid }).get();

    if (userQuery.data.length > 0) {
      // 已存在用户，更新信息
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
        nickname: (nickname && typeof nickname === 'string') ? nickname.substring(0, 50) : '',
        email: (email && typeof email === 'string') ? email.substring(0, 100) : '',
        phone: (phone && typeof phone === 'string') ? phone : '',
        wechat_authorized: typeof wechat_authorized === 'boolean' ? wechat_authorized : false,
        is_paid: false,
        created_at: db.serverDate(),
        updated_at: db.serverDate()
      };
      await usersCollection.add({ data: newUser });

      return {
        code: 0,
        data: {
          openid,
          nickname: newUser.nickname,
          email: newUser.email,
          phone: newUser.phone,
          wechat_authorized: newUser.wechat_authorized,
          is_paid: false,
          is_new: true
        },
        message: 'success'
      };
    }
  } catch (err) {
    console.error('[login] error:', err);
    return { code: -1, data: null, message: '登录失败' };
  }
};
