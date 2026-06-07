// getLeaderboard — 付费用户排行榜（≥10次预测），含奖品规则
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event, context) => {
  try {
    // 分批获取所有付费用户
    const paidIds = [];
    let paidSkip = 0;
    while (true) {
      const batch = await db.collection('users').where({ is_paid: true }).field({ _openid: true }).skip(paidSkip).limit(100).get();
      paidIds.push(...batch.data.map(u => u._openid));
      if (batch.data.length < 100) break;
      paidSkip += 100;
    }
    if (paidIds.length === 0) return { code: 0, data: [], rules: { minPredictions: 10, paidOnly: true }, message: '暂无付费用户' };

    // 分批获取所有已结束比赛
    const resultMap = {};
    let matchSkip = 0;
    while (true) {
      const batch = await db.collection('matches').where({ status: 'finished', home_score: _.neq(null), away_score: _.neq(null) }).skip(matchSkip).limit(100).get();
      for (const m of batch.data) {
        let actual = 'draw';
        if (m.home_score > m.away_score) actual = 'home';
        else if (m.home_score < m.away_score) actual = 'away';
        resultMap[m.match_id] = actual;
      }
      if (batch.data.length < 100) break;
      matchSkip += 100;
    }
    if (Object.keys(resultMap).length === 0) return { code: 0, data: [], rules: { minPredictions: 10, paidOnly: true }, message: '暂无已结束比赛' };

    const finishedIds = Object.keys(resultMap);
    const allPreds = [];
    let skip = 0;
    while (true) {
      const batch = await db.collection('user_predictions')
        .where({ match_id: _.in(finishedIds.slice(skip, skip + 100)), _openid: _.in(paidIds) })
        .field({ _openid: true, match_id: true, prediction: true }).limit(100).get();
      allPreds.push(...batch.data);
      if (batch.data.length < 100) break;
      skip += 100;
    }

    const userStats = {};
    for (const p of allPreds) {
      const uid = p._openid;
      if (!userStats[uid]) userStats[uid] = { total: 0, correct: 0 };
      userStats[uid].total++;
      if (p.prediction === resultMap[p.match_id]) userStats[uid].correct++;
    }

    const qualified = Object.entries(userStats)
      .filter(([_, s]) => s.total >= 10)
      .map(([uid, s], idx) => ({
        rank: idx + 1,
        openid: uid,         // 内部使用，不返回给前端
        nickname: '',
        total: s.total,
        correct: s.correct,
        accuracy: Math.round(s.correct / s.total * 100)
      }))
      .sort((a, b) => b.accuracy - a.accuracy || b.total - a.total)
      .map((x, idx) => ({ ...x, rank: idx + 1 }));   // 重新排序后更新 rank

    if (qualified.length > 0) {
      const uidList = qualified.map(x => x.openid);
      const nickMap = {};
      for (let i = 0; i < uidList.length; i += 100) {
        const batch = await db.collection('users')
          .where({ _openid: _.in(uidList.slice(i, i + 100)) })
          .field({ _openid: true, nickname: true }).limit(100).get();
        batch.data.forEach(u => { nickMap[u._openid] = u.nickname || '匿名用户'; });
      }
      qualified.forEach(x => { x.nickname = nickMap[x.openid] || '匿名用户'; });
    }

    // 返回给前端的数据：去掉完整 openid，保留 uid（前8位，用于前端匹配自己）
    const safeData = qualified.map(({ openid, ...rest }) => ({
      ...rest,
      uid: openid.slice(-8)  // 仅保留末尾8位，既保护隐私又能匹配
    }));

    return {
      code: 0, data: safeData,
      rules: {
        minPredictions: 10, paidOnly: true,
        prizes: [
          { rank: 1, name: '一等奖', prize: '世界杯吉祥物公仔套装 25cm' },
          { rank: 2, name: '二等奖', prize: '世界杯官方比赛用球 TRIONDA（复刻版）' },
          { rank: 3, name: '三等奖', prize: '世界杯主题运动背包' }
        ],
        rule: '每奖仅1人；同分随机抽选。'
      },
      message: '排行榜已更新'
    };
  } catch (err) {
    console.error('[leaderboard]', err);
    return { code: -1, data: [], message: err.message };
  }
};
