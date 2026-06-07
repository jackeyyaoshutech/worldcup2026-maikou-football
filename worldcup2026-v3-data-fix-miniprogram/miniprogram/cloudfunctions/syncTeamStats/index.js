// syncTeamStats — 从 api-football 同步球队黄红牌、伤病到 teams 集合
// 注：进球球员数据已由 syncMatchData 聚合写入；本函数仅补全卡片数据
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const teamsColl = db.collection('teams');

// 复用 syncMatchData 的统一API配置
const { API_CONFIG } = require('../syncMatchData/constants');

async function requestAF(path, retries = 0) {
  const sources = API_CONFIG.fallbackOrder;
  const sourceKey = retries < sources.length ? sources[retries] : null;
  if (!sourceKey) throw new Error('所有API源均失败');

  const cfg = API_CONFIG.endpoints[sourceKey];
  if (!cfg || !cfg.apiKey) return requestAF(path, retries + 1);

  try {
    const https = require('https');
    return new Promise((resolve, reject) => {
      const url = new URL(cfg.baseUrl + path);
      https.get(url.href, {
        headers: typeof cfg.headers === 'function' ? cfg.headers(cfg.apiKey) : cfg.headers,
        timeout: cfg.timeout || 10000
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try { resolve(JSON.parse(data)); }
          catch (e) { reject(e); }
        });
      }).on('error', reject);
    });
  } catch (e) {
    console.warn(`[syncTeamStats] ${sourceKey} 失败: ${e.message}`);
    return requestAF(path, retries + 1);
  }
}

exports.main = async () => {
  try {
    const teams = await teamsColl.get();
    if (teams.data.length === 0) {
      return { code: -1, message: 'teams 集合为空，请先运行 syncTeamData' };
    }

    let updated = 0;
    let skipped = 0;

    for (const t of teams.data) {
      try {
        const searchRes = await requestAF('/teams?search=' + encodeURIComponent(t.name));
        if (!searchRes.response || searchRes.response.length === 0) {
          skipped++;
          continue;
        }

        const teamId = searchRes.response[0].team.id;
        const statsRes = await requestAF('/teams/statistics?team=' + teamId + '&season=2026&league=' + (API_CONFIG.endpoints['api-football'].worldCupId || 1));

        let yellows = 0, reds = 0;
        if (statsRes.response && statsRes.response.cards) {
          const y = statsRes.response.cards.yellow || {};
          const r = statsRes.response.cards.red || {};
          const slots = ['0-15', '16-30', '31-45', '46-60', '61-75', '76-90', '91-105'];
          yellows = slots.reduce((s, k) => s + (y[k]?.total || 0), 0);
          reds = slots.reduce((s, k) => s + (r[k]?.total || 0), 0);
        }

        await teamsColl.doc(t._id).update({
          data: { yellows, reds, updated_at: db.serverDate() }
        });
        updated++;
      } catch (e) {
        console.error('[syncTeamStats] team error:', t.name, e.message);
        skipped++;
      }
    }

    return {
      code: 0,
      data: { updated, skipped },
      message: 'updated ' + updated + ' teams, skipped ' + skipped
    };
  } catch (err) {
    console.error('[syncTeamStats]', err);
    return { code: -1, message: err.message };
  }
};
