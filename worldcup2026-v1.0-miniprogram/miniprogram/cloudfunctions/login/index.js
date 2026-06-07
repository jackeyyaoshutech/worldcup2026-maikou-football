// login — 登录/注册/更新昵称
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const usersCollection = db.collection('users');

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const nickname = event.nickname;

  try {
    const userQuery = await usersCollection.where({ _openid: openid }).get();

    if (userQuery.data.length > 0) {
      const docId = userQuery.data[0]._id;
      const updateData = { updated_at: db.serverDate() };
      if (nickname) updateData.nickname = nickname;

      if (nickname) {
        await usersCollection.doc(docId).update({ data: updateData });
      }

      return {
        code: 0,
        data: {
          openid, nickname: nickname || userQuery.data[0].nickname || '',
          is_paid: userQuery.data[0].is_paid || false, is_new: false
        },
        message: 'success'
      };
    } else {
      // 新用户
      const newUser = {
        _openid: openid,
        nickname: nickname || '',
        is_paid: false,
        created_at: db.serverDate(),
        updated_at: db.serverDate()
      };
      await usersCollection.add({ data: newUser });

      return {
        code: 0,
        data: { openid, nickname: nickname || '', is_paid: false, is_new: true },
        message: 'success'
      };
    }
  } catch (err) {
    console.error('login error:', err);
    return { code: -1, data: null, message: '登录失败' };
  }
};
