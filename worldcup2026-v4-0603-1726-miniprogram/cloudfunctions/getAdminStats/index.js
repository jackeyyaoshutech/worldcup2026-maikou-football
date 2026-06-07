// getAdminStats — 后台管理统计数据（含管理员认证 + 真实准确率）
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

// 管理员 openid 白名单（改为环境变量或数据库配置更安全）
const ADMIN_OPENIDS = [
  // 在这里填入管理员 openid，例如：
  // 'oXXXXXX...',
];

// 校验调用者是否为管理员
async function checkAdmin() {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID || wxContext.FROM_OPENID || '';
  if (!ADMIN_OPENIDS.includes(openid)) {
    return { code: 403, data: {}, message: '无权限' };
  }
  return null;
}

// 真实计算全局预测准确率
async function calcAccuracy() {
  // 1. 获取所有已结束且有比分的比赛
  const finishedRes = await db.collection('matches').where({
    status: 'finished',
    home_score: _.neq(null),
    away_score: _.neq(null)
  }).field({ match_id: true, home_score: true, away_score: true }).get();

  if (finishedRes.data.length === 0) {
    return { totalPredictions: 0, totalCorrect: 0, accuracy: 0 };
  }

  // 比赛结果映射：match_id → 'home'/'away'/'draw'
  const resultMap = {};
  finishedRes.data.forEach(m => {
    let actual = 'draw';
    if (m.home_score > m.away_score) actual = 'home';
    else if (m.home_score < m.away_score) actual = 'away';
    resultMap[m.match_id] = actual;
  });

  // 2. 获取所有用户的预测（仅统计已结束比赛的预测）
  const predsRes = await db.collection('user_predictions')
    .where({
      match_id: _.in(Object.keys(resultMap))
    }).get();

  let totalCorrect = 0;
  let totalPredictions = 0;

  predsRes.data.forEach(p => {
    const actual = resultMap[p.match_id];
    if (!actual) return;
    totalPredictions++;
    if (p.prediction === actual) {
      totalCorrect++;
    }
  });

  const accuracy = totalPredictions > 0
    ? Math.round((totalCorrect / totalPredictions) * 100)
    : 0;

  return { totalPredictions, totalCorrect, accuracy };
}

exports.main = async () => {
  // 管理员认证
  const authErr = await checkAdmin();
  if (authErr) return authErr;

  try {
    // 用户总数
    const usersCount = (await db.collection('users').count()).total;

    // 付费用户数
    const paidCount = (await db.collection('users').where({ is_paid: true }).count()).total;

    // 预测总数
    const predsCount = (await db.collection('user_predictions').count()).total;

    // 今日新增用户
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayUsers = (await db.collection('users')
      .where({ created_at: _.gte(today) }).count()).total;

    // 今日预测数
    const todayPreds = (await db.collection('user_predictions')
      .where({ created_at: _.gte(today) }).count()).total;

    // 最近注册用户（前20）
    const recentUsers = (await db.collection('users')
      .orderBy('created_at', 'desc').limit(20).get()).data.map(u => ({
      nickname: u.nickname || '匿名用户',
      is_paid: u.is_paid || false,
      created_at: u.created_at
    }));

    // 已结束比赛数
    const finishedMatches = (await db.collection('matches')
      .where({ status: 'finished' }).count()).total;

    // 总比赛数
    const totalMatches = (await db.collection('matches').count()).total;

    // 真实预测准确率
    const { totalPredictions, totalCorrect, accuracy } = await calcAccuracy();

    return {
      code: 0,
      data: {
        usersCount, paidCount, predsCount,
        todayUsers, todayPreds,
        finishedMatches, totalMatches,
        totalCorrect,          // 正确预测数
        totalPredictions,      // 已完赛预测总数
        accuracy,             // 准确率（百分比）
        recentUsers
      },
      message: 'ok'
    };
  } catch (err) {
    console.error('getAdminStats error:', err);
    return { code: -1, data: {}, message: err.message };
  }
};
