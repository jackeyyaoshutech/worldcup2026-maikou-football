// savePrediction — 保存用户预测（upsert），含开赛锁
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const predsColl = db.collection('user_predictions');

function stdMatchId(homeCode, awayCode, group) {
  return 'FIX_' + homeCode + '_' + awayCode + '_' + group;
}

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const { match_id, prediction, match_idx, home_code, away_code, group } = event;

  if (!prediction) {
    return { code: -1, message: '缺少预测结果' };
  }
  if (prediction !== 'home' && prediction !== 'draw' && prediction !== 'away') {
    return { code: -1, message: '无效预测值' };
  }

  try {
    // 校验用户是否已付费（防止未付费提交预测）
    const userRes = await db.collection('users').where({ _openid: openid }).limit(1).get();
    const isPaid = userRes.data.length > 0 && userRes.data[0].is_paid === true;
    if (!isPaid) {
      return { code: 403, message: '请先解锁全赛事预测' };
    }

    // 标准化 match_id
    const mid = (home_code && away_code && group)
      ? stdMatchId(home_code, away_code, group)
      : match_id;
    if (!mid) {
      return { code: -1, message: '缺少 match_id' };
    }

    // 查询比赛开赛时间，锁定预测
    let kickoff = null;
    try {
      const matchRes = await db.collection('matches')
        .where({ match_id: mid })
        .field({ kickoff_time: true, status: true })
        .limit(1).get();

      if (matchRes.data.length > 0) {
        const m = matchRes.data[0];
        if (m.status === 'live' || m.status === 'finished') {
          return { code: -2, message: '比赛已开始，无法预测' };
        }
        if (m.kickoff_time) {
          kickoff = new Date(m.kickoff_time);
          const now = new Date();
          // 开赛前5分钟锁定
          if (now >= new Date(kickoff.getTime() - 5 * 60 * 1000)) {
            return { code: -2, message: '比赛即将开始，无法预测' };
          }
        }
      }
      // 未在 matches 集合中找到比赛 → 不锁定（匹配 seed 数据未导入的情况）
    } catch (e) {
      console.warn('[savePrediction] match lookup failed:', e.message);
      // 查不到比赛时不阻断，只记录日志
    }

    // 存储预测（upsert）
    const exist = await predsColl.where({
      _openid: openid,
      match_id: mid
    }).get();

    if (exist.data.length > 0) {
      await predsColl.doc(exist.data[0]._id).update({
        data: { prediction, updated_at: db.serverDate() }
      });
    } else {
      await predsColl.add({
        data: {
          _openid: openid,
          match_id: mid,
          prediction,
          match_idx: match_idx || null,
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
