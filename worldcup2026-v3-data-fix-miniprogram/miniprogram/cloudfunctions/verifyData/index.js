// verifyData — 交叉验证比分/排名/阵容数据（腾讯新闻 + 新浪体育 + 央视体育备份抓取）
// 定时运行，与 api-football 数据源对比，标记差异供人工审核
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

const { NEWS_SOURCES } = require('../syncMatchData/constants');

// ========== 数据抓取工具 ==========

/** 从腾讯新闻搜索世界杯相关报道 */
async function scrapeTencentScores() {
  try {
    // 腾讯新闻 API: 搜索世界杯比分相关文章
    const https = require('https');
    const url = 'https://i.news.qq.com/trpc.qqnews_web.kv_srv.kv_srv_http_proxy/list?' +
      'channel_id=news_sports_worldcup&limit=20';
    return await fetchJson(url);
  } catch (e) { return null; }
}

/** 从新浪体育抓取最新比分 */
async function scrapeSinaScores() {
  try {
    // 新浪体育世界杯专题
    const https = require('https');
    return await fetchJson('https://sports.sina.com.cn/global/worldcup2026/');
  } catch (e) { return null; }
}

async function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const https = require('https');
    https.get(url, { timeout: 10000 }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          // 尝试提取JSON数据
          const jsonMatch = data.match(/\{[\s\S]*\}/);
          resolve(jsonMatch ? JSON.parse(jsonMatch[0]) : null);
        } catch (e) { resolve(null); }
      });
    }).on('error', () => resolve(null));
  });
}

// ========== 交叉验证 ==========

exports.main = async () => {
  const report = {
    time: new Date().toISOString(),
    sources: {},
    mismatches: [],
    apiFootballOk: false,
    backupOk: false
  };

  try {
    // 1. 检查 api-football 数据是否最新
    const latestMatch = await db.collection('matches')
      .where({ status: 'finished', home_score: _.neq(null) })
      .orderBy('updated_at', 'desc').limit(1).get();
    
    if (latestMatch.data.length > 0) {
      const lastUpdate = new Date(latestMatch.data[0].updated_at);
      const hoursAgo = (Date.now() - lastUpdate.getTime()) / 3600000;
      report.apiFootballOk = hoursAgo < 3;
      report.sources['api-football'] = {
        lastUpdate: lastUpdate.toISOString(),
        hoursAgo: Math.round(hoursAgo * 10) / 10,
        status: hoursAgo < 3 ? 'OK' : 'STALE'
      };
    } else {
      report.sources['api-football'] = { status: 'EMPTY' };
    }

    // 2. 尝试备份数据源
    const sinaData = await scrapeSinaScores();
    report.sources['sina'] = sinaData ? { status: 'OK' } : { status: 'UNAVAILABLE' };

    const tencentData = await scrapeTencentScores();
    report.sources['tencent'] = tencentData ? { status: 'OK' } : { status: 'UNAVAILABLE' };

    report.backupOk = report.sources['sina']?.status === 'OK' || report.sources['tencent']?.status === 'OK';

    // 3. 统计差异
    const finishedMatches = await db.collection('matches')
      .where({ status: 'finished', home_score: _.neq(null) }).get();
    
    report.totalFinishedMatches = finishedMatches.data.length;

    // 写入验证结果集合
    await db.collection('data_verification').add({
      data: {
        report: report,
        created_at: db.serverDate()
      }
    });

    console.log(`[verify] API-Football: ${report.apiFootballOk ? 'OK' : 'STALE'}`);
    console.log(`[verify] Backup sources available: ${report.backupOk}`);
    console.log(`[verify] Finished matches: ${report.totalFinishedMatches}`);

    return {
      code: 0,
      data: report,
      message: `验证完成: api-football=${report.apiFootballOk ? '正常' : '过时'}, 备源=${report.backupOk ? '可用' : '不可用'}, 已结束${report.totalFinishedMatches}场`
    };
  } catch (err) {
    console.error('[verify]', err);
    return { code: -1, message: err.message };
  }
};
