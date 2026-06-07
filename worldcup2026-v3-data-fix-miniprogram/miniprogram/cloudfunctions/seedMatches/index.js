// seedMatches — 一次性导入种子比赛数据到 matches 集合
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const matchesColl = db.collection('matches');
const { seedData } = require('./seed-data');

exports.main = async () => {
  try {
    const exist = await matchesColl.count();
    if (exist.total > 0) {
      return { code: -1, message: 'matches集合已有 ' + exist.total + ' 条数据，跳过导入' };
    }

    let added = 0;
    for (const m of seedData) {
      await matchesColl.add({
        data: { ...m, created_at: db.serverDate(), updated_at: db.serverDate() }
      });
      added++;
    }

    return { code: 0, data: { added }, message: '导入成功：' + added + ' 场比赛' };
  } catch (err) {
    console.error('[seedMatches]', err);
    return { code: -1, message: err.message };
  }
};
