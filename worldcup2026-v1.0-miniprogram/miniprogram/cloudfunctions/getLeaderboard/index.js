// getLeaderboard — 基于用户预测记录计算TOP100排行榜
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

/**
 * 统计每个用户对已结束比赛的预测准确率
 * 返回 TOP 100 排行
 */
exports.main = async (event, context) => {
  try {
    const matchesColl = db.collection('matches');
    const predsColl = db.collection('user_predictions');

    // 查询所有已结束的比赛
    const finishedRes = await matchesColl.where({
      status: 'finished',
      home_score: _.neq(null),
      away_score: _.neq(null)
    }).get();

    // 构建 比赛ID → 实际结果 映射
    const resultMap = {};
    for (const m of finishedRes.data) {
      let actual = 'draw';
      if (m.home_score > m.away_score) actual = 'home';
      else if (m.home_score < m.away_score) actual = 'away';
      resultMap[m.match_id] = actual;
    }

    if (Object.keys(resultMap).length === 0) {
      return { code: 0, data: [], message: '暂无已结束比赛' };
    }

    // 获取所有用户对已结束比赛的预测
    const finishedIds = Object.keys(resultMap);
    const allPreds = [];
    let skip = 0;
    while (true) {
      const batch = await predsColl
        .where({ match_id: _.in(finishedIds.slice(skip, skip + 100)) })
        .field({ _openid: true, match_id: true, prediction: true })
        .limit(100)
        .get();
      allPreds.push(...batch.data);
      if (batch.data.length < 100) break;
      skip += 100;
    }

    // 按用户汇总
    const userStats = {};
    for (const p of allPreds) {
      const uid = p._openid;
      if (!userStats[uid]) userStats[uid] = { total: 0, correct: 0 };
      userStats[uid].total++;
      if (p.prediction === resultMap[p.match_id]) {
        userStats[uid].correct++;
      }
    }

    // 排序并取 TOP 100
    const leaderboard = Object.entries(userStats)
      .filter(([_, s]) => s.total >= 1)
      .map(([uid, s]) => ({
        openid: uid,
        nickname: '',
        total: s.total,
        correct: s.correct,
        accuracy: Math.round(s.correct / s.total * 100)
      }))
      .sort((a, b) => b.accuracy - a.accuracy || b.total - a.total)
      .slice(0, 100)
      .map((item, i) => ({ ...item, rank: i + 1 }));

    // 批量查昵称
    const usersColl = db.collection('users');
    const uidList = leaderboard.map(x => x.openid);
    if (uidList.length > 0) {
      const userRes = await usersColl.where({ _openid: _.in(uidList) }).field({ _openid: true, nickname: true }).get();
      const nickMap = {};
      userRes.data.forEach(u => { nickMap[u._openid] = u.nickname || '匿名用户'; });
      leaderboard.forEach(x => { x.nickname = nickMap[x.openid] || '匿名用户'; });
    }

    return {
      code: 0,
      data: leaderboard,
      message: `TOP ${leaderboard.length} 排行榜`
    };
  } catch (err) {
    console.error('[leaderboard] 失败:', err);
    return { code: -1, data: [], message: err.message };
  }
};
