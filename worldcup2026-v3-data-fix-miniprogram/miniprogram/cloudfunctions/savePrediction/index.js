// savePrediction — 保存用户预测（upsert）
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const predsColl = db.collection('user_predictions');

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const { match_id, prediction } = event;

  if (!match_id || !prediction) {
    return { code: -1, message: '缺少match_id或prediction' };
  }

  try {
    const exist = await predsColl.where({
      _openid: openid,
      match_id: match_id
    }).get();

    if (exist.data.length > 0) {
      await predsColl.doc(exist.data[0]._id).update({
        data: { prediction, updated_at: db.serverDate() }
      });
    } else {
      await predsColl.add({
        data: {
          _openid: openid,
          match_id,
          prediction,
          created_at: db.serverDate(),
          updated_at: db.serverDate()
        }
      });
    }

    return { code: 0, message: 'ok' };
  } catch (err) {
    console.error('savePrediction error:', err);
    return { code: -1, message: err.message };
  }
};
