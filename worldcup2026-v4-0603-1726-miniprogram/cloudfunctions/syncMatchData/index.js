// syncMatchData — 每5分钟从外部API同步比赛数据到云数据库
const cloud = require('wx-server-sdk');
const axios = require('axios');
const { API_CONFIG, NEWS_SOURCES, VALIDATION, TLA_TO_NAME, NAME_TO_CODE } = require('./constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

// 云函数集合
const matchesColl = db.collection('matches');
const standingsColl = db.collection('standings');
const scorersColl = db.collection('scorers');
const teamsColl = db.collection('teams');

// ============ 多源API + fallback ============

/**
 * 创建API客户端，支持自动fallback到备份源
 */
function createApiClient() {
  const primary = API_CONFIG.endpoints[API_CONFIG.primary];
  
  /**
   * 带fallback的API请求
   * @param {string} path - API路径
   * @param {object} params - 查询参数
   */
  async function request(path, params = {}, retries = 0) {
    const sources = API_CONFIG.fallbackOrder;
    const sourceKey = retries < sources.length ? sources[retries] : null;
    if (!sourceKey) throw new Error('所有API源均请求失败');
    
    const cfg = API_CONFIG.endpoints[sourceKey];
    if (!cfg || !cfg.apiKey) {
      console.warn(`[api] ${sourceKey} 未配置，跳过`);
      return request(path, params, retries + 1);
    }

    try {
      const http = axios.create({
        baseURL: cfg.baseUrl,
        timeout: cfg.timeout || 10000,
        headers: typeof cfg.headers === 'function' ? cfg.headers(cfg.apiKey) : cfg.headers
      });

      const { data } = await http.get(path, { params });
      console.log(`[api] ${sourceKey} 请求成功: ${path}`);
      return data.response || [];
    } catch (err) {
      console.warn(`[api] ${sourceKey} 请求失败 (${path}): ${err.message}`);
      return request(path, params, retries + 1);
    }
  }

  return { request };
}

/**
 * 从 api-football 获取指定赛事的所有比赛
 */
async function fetchMatches(leagueId, season) {
  const api = createApiClient();
  return await api.request('/fixtures', { league: leagueId, season: season });
}

/**
 * 获取小组排名
 */
async function fetchStandings(leagueId, season) {
  const api = createApiClient();
  return await api.request('/standings', { league: leagueId, season: season });
}

/**
 * 获取射手榜
 */
async function fetchScorers(leagueId, season) {
  const api = createApiClient();
  return await api.request('/players/topscorers', { league: leagueId, season: season });
}

// ============ 转换函数 ============

function mapMatch(fixture) {
  const f = fixture.fixture;
  const teams = fixture.teams;
  const goals = fixture.goals;
  const league = fixture.league;

  // 比赛状态映射
  let status = 'upcoming';
  if (f.status?.short === 'FT' || f.status?.short === 'AET' || f.status?.short === 'PEN') {
    status = 'finished';
  } else if (f.status?.short?.includes('LIVE') || f.status?.elapsed) {
    status = 'live';
  }

  // match_id: FIX_<三字代码>_<三字代码>_<小组字母>
  const groupLetter = (league?.round || '').replace(/Group /i, '');
  const homeName = (teams?.home?.name || '');
  const awayName = (teams?.away?.name || '');
  const homeCode = NAME_TO_CODE[homeName] || homeName.substring(0,3);
  const awayCode = NAME_TO_CODE[awayName] || awayName.substring(0,3);
  const matchId = 'FIX_' + homeCode + '_' + awayCode + '_' + groupLetter;

  return {
    match_id: matchId,
    home_team: homeName,
    away_team: awayName,
    home_flag: teams?.home?.logo || '',
    away_flag: teams?.away?.logo || '',
    kickoff_time: f.date,
    stage: league?.round || 'group',
    group: (league?.round || '').replace(/Group /i, ''),
    venue: fixture.venue?.name || '',
    status: status,
    home_score: goals?.home ?? null,
    away_score: goals?.away ?? null,
    elapsed: f.status?.elapsed || null,
    // 预测数据由 calcPrediction 负责计算
    home_win_prob: null,
    draw_prob: null,
    away_win_prob: null,
    home_odds: null,
    draw_odds: null,
    away_odds: null,
    recommendation: null,
    is_free: false,
    updated_at: db.serverDate()
  };
}

function mapStandingRow(row, groupName) {
  return {
    team_key: (row.team?.name || '') + '_' + (groupName || ''),
    rank: row.rank,
    team: row.team?.name || '',
    flag: row.team?.logo || '',
    pts: row.points || 0,
    gp: row.all?.played || 0,
    w: row.all?.win || 0,
    d: row.all?.draw || 0,
    l: row.all?.lose || 0,
    gf: row.all?.goals?.for || 0,
    ga: row.all?.goals?.against || 0,
    gd: (row.all?.goals?.for || 0) - (row.all?.goals?.against || 0),
    group: row.group || '',
    form: row.form || '',
    updated_at: db.serverDate()
  };
}

function mapScorer(player) {
  return {
    player_id: 'P_' + player.player?.id,
    name: player.player?.name || '',
    team: player.statistics?.[0]?.team?.name || '',
    flag: player.statistics?.[0]?.team?.logo || '',
    goals: player.statistics?.[0]?.goals?.total || 0,
    assists: player.statistics?.[0]?.goals?.assists || 0,
    matches: player.statistics?.[0]?.games?.appearences || 0,
    updated_at: db.serverDate()
  };
}

// ============ Upsert 辅助 ============

async function upsert(collection, idField, idValue, data) {
  const exist = await collection.where({ [idField]: idValue }).get();
  if (exist.data.length > 0) {
    await collection.doc(exist.data[0]._id).update({ data });
    return 'updated';
  }
  await collection.add({ data: { ...data, created_at: db.serverDate() } });
  return 'added';
}

// ============ 主函数 ============

exports.main = async (event, context) => {
  const stats = {
    matches: { added: 0, updated: 0 },
    standings: { added: 0, updated: 0 },
    scorers: { added: 0, updated: 0 },
    teams: { updated: 0 }
  };

  const season = event.season || '2026';
  const leagueId = event.leagueId || 1;

  try {
    // ---------- 1. 同步比赛 ----------
    console.log('[sync] 拉取比赛数据...');
    const fixtures = await fetchMatches(leagueId, season);

    // 从 fixtures 事件中聚合各队红黄牌数据
    const teamCards = {}; // { teamName: { yellows: N, reds: N } }
    for (const f of fixtures) {
      const events = f.events || [];
      for (const ev of events) {
        const teamName = ev.team?.name;
        if (!teamName) continue;
        if (!teamCards[teamName]) teamCards[teamName] = { yellows: 0, reds: 0 };
        if (ev.type === 'Card') {
          if (ev.detail === 'Yellow Card') teamCards[teamName].yellows++;
          else if (ev.detail === 'Red Card') teamCards[teamName].reds++;
        }
      }
      const match = mapMatch(f);
      const result = await upsert(matchesColl, 'match_id', match.match_id, match);
      if (result === 'added') stats.matches.added++;
      else stats.matches.updated++;
    }
    console.log(`[sync] 比赛: +${stats.matches.added} / ~${stats.matches.updated}`);

    // ---------- 2. 同步小组排名 ----------
    console.log('[sync] 拉取排名数据...');
    const standingsData = await fetchStandings(leagueId, season);
    for (const group of standingsData) {
      const groupName = group.group;
      for (const row of (group.league?.standings || [])) {
        const standing = mapStandingRow(row, groupName);
        standing.group = groupName;
        const key = standing.team + '_' + groupName;
        await upsert(standingsColl, 'team_key', key, standing);
      }
    }
    // 用返回值表示总计
    const countRes = await standingsColl.count();
    stats.standings.total = countRes.total;

    // ---------- 3. 同步射手榜 ----------
    console.log('[sync] 拉取射手数据...');
    const scorers = await fetchScorers(leagueId, season);
    for (const player of scorers) {
      const scorer = mapScorer(player);
      await upsert(scorersColl, 'player_id', scorer.player_id, scorer);
    }
    const scCountRes = await scorersColl.count();
    stats.scorers.total = scCountRes.total;

    // ---------- 4. 聚合各队进球球员 + 红黄牌 + 写入 teams ----------
    console.log('[sync] 聚合球队数据...');
    try {
      // 射手聚合 — 分批读取，避免 20 条限制
      const allScorersData = [];
      const BATCH_SIZE = 100;
      for (let skip = 0; ; skip += BATCH_SIZE) {
        const batch = await scorersColl.skip(skip).limit(BATCH_SIZE).get();
        if (batch.data.length === 0) break;
        allScorersData.push(...batch.data);
      }
      const teamScorersMap = {};
      for (const s of allScorersData) {
        const team = s.team;
        if (!team) continue;
        if (!teamScorersMap[team]) teamScorersMap[team] = [];
        teamScorersMap[team].push(s.name + ' (' + s.goals + ')');
      }
      let teamsUpdated = 0;
      // 分批读取 teams，避免默认 20 条限制
      const allTeamsData = [];
      for (let skip = 0; ; skip += BATCH_SIZE) {
        const tb = await teamsColl.skip(skip).limit(BATCH_SIZE).get();
        if (tb.data.length === 0) break;
        allTeamsData.push(...tb.data);
      }
      for (const t of allTeamsData) {
        const name = t.name;
        const scorers = teamScorersMap[name];
        const cards = teamCards[name];
        const update = {};
        if (scorers && scorers.length > 0) {
          update.scorers = scorers.join(' ');
        }
        if (cards) {
          update.yellows = cards.yellows;
          update.reds = cards.reds;
        }
        if (Object.keys(update).length > 0) {
          update.updated_at = db.serverDate();
          await teamsColl.doc(t._id).update({ data: update });
          teamsUpdated++;
        }
      }
      stats.teams = { updated: teamsUpdated };
      console.log('[sync] 球队数据已更新: ' + teamsUpdated + ' 队');
    } catch (e) {
      console.warn('[sync] 球队数据聚合失败:', e.message);
      stats.teams = { error: e.message };
    }

    return {
      code: 0,
      data: {
        ...stats,
        syncedAt: new Date().toISOString()
      },
      message: `同步完成: ${fixtures.length}场比赛, ${stats.standings.total}条排名, ${stats.scorers.total}名射手`
    };
  } catch (err) {
    console.error('[sync] 同步失败:', err.message);
    return {
      code: -1,
      data: stats,
      message: '同步失败: ' + err.message
    };
  }
};
