// syncMatchData — 从外部API同步比赛数据到云数据库（带重试机制和数据验证）
const cloud = require('wx-server-sdk');
const axios = require('axios');
const { API_CONFIG, validateApiKey, testWorldCupLeagueId } = require('./constants');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

// 云函数集合
const matchesColl = db.collection('matches');
const standingsColl = db.collection('standings');
const scorersColl = db.collection('scorers');
const injuriesColl = db.collection('injuries'); // 新增：伤停数据集合
const teamsColl = db.collection('teams'); // 新增：球队集合（用于获取伤停数据）

// ============ API 调用封装 ============

const apiConfig = API_CONFIG.endpoints[API_CONFIG.primary];
const retryConfig = apiConfig.retry || { maxRetries: 3, retryDelay: 1000, retryMultiplier: 2 };

// 创建 axios 实例
const http = axios.create({
  baseURL: apiConfig.baseUrl,
  timeout: 15000,
  headers: apiConfig.headers(apiConfig.apiKey)
});

// 工具函数：sleep
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// 工具函数：指数退避延迟
function getRetryDelay(retryCount, baseDelay, multiplier) {
  return baseDelay * Math.pow(multiplier, retryCount);
}

/**
 * 通用 API 调用封装（带重试机制）
 */
async function callApi(endpoint, params, retryCount = 0) {
  try {
    const { data } = await http.get(endpoint, { params });
    return data;
  } catch (err) {
    // 如果是 429 (限流) 或 5xx (服务器错误)，进行重试
    if ((err.response?.status === 429 || err.response?.status >= 500) && retryCount < retryConfig.maxRetries) {
      const delay = getRetryDelay(retryCount, retryConfig.retryDelay, retryConfig.retryMultiplier);
      console.warn(`[sync] API调用失败(${endpoint})，${retryCount + 1}/${retryConfig.maxRetries} 次重试，${delay}ms后重试...`, err.message);
      await sleep(delay);
      return await callApi(endpoint, params, retryCount + 1);
    }
    // 如果是 401 (认证失败)，直接抛出错误
    if (err.response?.status === 401) {
      throw new Error(`API 认证失败，请检查 API Key 是否有效：${err.message}`);
    }
    // 其他错误，如果是最后一次重试，则抛出
    if (retryCount >= retryConfig.maxRetries) {
      throw new Error(`API 调用失败(${endpoint})，已重试 ${retryConfig.maxRetries} 次：${err.message}`);
    }
    throw err;
  }
}

/**
 * 从 api-football 获取指定赛事的所有比赛
 * @param {number} leagueId - 联赛ID（世界杯=1）
 * @param {string} season - 赛季（如 "2026"）
 */
async function fetchMatches(leagueId, season) {
  const data = await callApi('/fixtures', { league: leagueId, season: season });
  return data.response || [];
}

/**
 * 从 api-football 获取小组排名
 */
async function fetchStandings(leagueId, season) {
  const data = await callApi('/standings', { league: leagueId, season: season });
  return data.response || [];
}

/**
 * 从 api-football 获取射手榜
 */
async function fetchScorers(leagueId, season) {
  const data = await callApi('/players/topscorers', { league: leagueId, season: season });
  return data.response || [];
}

/**
 * 从 api-football 获取球队伤停数据
 * @param {number} teamId - 球队ID
 * @param {string} season - 赛季（如 "2026"）
 */
async function fetchInjuries(teamId, season) {
  try {
    const data = await callApi('/injuries', { team: teamId, season: season });
    return data.response || [];
  } catch (err) {
    console.warn(`[sync] 获取球队 ${teamId} 伤停数据失败:`, err.message);
    return []; // 返回空数组，不影响主流程
  }
}

// ============ 数据验证函数 ============

/**
 * 验证比赛数据
 */
function validateMatch(fixture) {
  const errors = [];
  const f = fixture.fixture;
  const teams = fixture.teams;
  const goals = fixture.goals;

  // 检查必填字段
  if (!f?.id) errors.push('缺少 fixture.id');
  if (!teams?.home?.name) errors.push('缺少 home team name');
  if (!teams?.away?.name) errors.push('缺少 away team name');

  // 检查比分合法性
  if (goals?.home !== null && goals?.home < 0) errors.push('home_score 为负数');
  if (goals?.away !== null && goals?.away < 0) errors.push('away_score 为负数');

  // 检查比赛状态
  const validStatuses = ['TBD', 'NS', '1H', 'HT', '2H', 'ET', 'P', 'FT', 'AET', 'PEN', 'BT', 'SUSP', 'INT', 'PST', 'CANC', 'ABD', 'AWD', 'WO'];
  if (f?.status?.short && !validStatuses.includes(f.status.short)) {
    errors.push(`无效的比赛状态: ${f.status.short}`);
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * 验证排名数据
 */
function validateStanding(row) {
  const errors = [];
  
  if (!row?.team?.name) errors.push('缺少 team name');
  if (row?.points < 0) errors.push('points 为负数');
  if (row?.all?.played < 0) errors.push('played 为负数');
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * 验证射手数据
 */
function validateScorer(player) {
  const errors = [];
  
  if (!player?.player?.name) errors.push('缺少 player name');
  if (player?.statistics?.[0]?.goals?.total < 0) errors.push('goals 为负数');
  
  return {
    isValid: errors.length === 0,
    errors
  };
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

  return {
    match_id: 'FIX_' + f.id,
    home_team: teams?.home?.name || '',
    away_team: teams?.away?.name || '',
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

function mapStandingRow(row) {
  return {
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

function mapInjury(injury, teamId) {
  return {
    injury_id: 'INJ_' + (injury.player?.id || 'unknown') + '_' + teamId,
    player_id: 'P_' + (injury.player?.id || 'unknown'),
    player_name: injury.player?.name || '',
    team_id: 'T_' + teamId,
    team_name: injury.team?.name || '',
    injury_type: injury.player?.injury?.type || '',
    injury_date: injury.player?.injury?.start || '',
    expected_return: injury.player?.injury?.end || '',
    status: injury.player?.injury?.status || '',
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
    matches: { added: 0, updated: 0, skipped: 0 },
    standings: { added: 0, updated: 0, skipped: 0 },
    scorers: { added: 0, updated: 0, skipped: 0 },
    injuries: { added: 0, updated: 0, skipped: 0 }
  };

  const season = event.season || '2026';
  const leagueId = event.leagueId || API_CONFIG.endpoints[API_CONFIG.primary].worldCupId || 1;

  try {
    // ============ 0. 校验 API Key ============
    console.log('[sync] 校验 API Key...');
    validateApiKey(apiConfig);
    console.log('[sync] ✅ API Key 校验通过');

    // ============ 0.5 测试并确认 League ID ============
    console.log('[sync] 确认 League ID...');
    const confirmedLeagueId = await testWorldCupLeagueId(apiConfig);
    const effectiveLeagueId = event.leagueId || confirmedLeagueId;
    console.log(`[sync] 使用 League ID: ${effectiveLeagueId}`);

    // ============ 1. 同步比赛 ============
    console.log('[sync] 拉取比赛数据...');
    const fixtures = await fetchMatches(effectiveLeagueId, season);
    console.log(`[sync] 获取到 ${fixtures.length} 场比赛`);
    
    for (const f of fixtures) {
      // 数据验证
      const validation = validateMatch(f);
      if (!validation.isValid) {
        console.warn(`[sync] ⚠️ 比赛数据验证失败 (fixture_id=${f.fixture?.id}):`, validation.errors);
        stats.matches.skipped++;
        continue;
      }
      
      const match = mapMatch(f);
      const result = await upsert(matchesColl, 'match_id', match.match_id, match);
      if (result === 'added') stats.matches.added++;
      else stats.matches.updated++;
    }
    console.log(`[sync] 比赛: +${stats.matches.added} / ~${stats.matches.updated} / 跳过${stats.matches.skipped}`);

    // ============ 2. 同步小组排名 ============
    console.log('[sync] 拉取排名数据...');
    const standingsData = await fetchStandings(effectiveLeagueId, season);
    console.log(`[sync] 获取到 ${standingsData.length} 个小组排名数据`);
    
    for (const group of standingsData) {
      const groupName = group.group;
      for (const row of (group.league?.standings || [])) {
        // 数据验证
        const validation = validateStanding(row);
        if (!validation.isValid) {
          console.warn(`[sync] ⚠️ 排名数据验证失败 (team=${row.team?.name}):`, validation.errors);
          stats.standings.skipped++;
          continue;
        }
        
        const standing = mapStandingRow(row);
        standing.group = groupName;
        const key = standing.team + '_' + groupName;
        await upsert(standingsColl, 'team_key', key, standing);
      }
    }
    const countRes = await standingsColl.count();
    stats.standings.total = countRes.total;
    console.log(`[sync] 排名: 总计 ${stats.standings.total} / 跳过${stats.standings.skipped}`);

    // ============ 3. 同步射手榜 ============
    console.log('[sync] 拉取射手数据...');
    const scorers = await fetchScorers(effectiveLeagueId, season);
    console.log(`[sync] 获取到 ${scorers.length} 名射手`);
    
    for (const player of scorers) {
      // 数据验证
      const validation = validateScorer(player);
      if (!validation.isValid) {
        console.warn(`[sync] ⚠️ 射手数据验证失败 (player=${player.player?.name}):`, validation.errors);
        stats.scorers.skipped++;
        continue;
      }
      
      const scorer = mapScorer(player);
      await upsert(scorersColl, 'player_id', scorer.player_id, scorer);
    }
    const scCountRes = await scorersColl.count();
    stats.scorers.total = scCountRes.total;
    console.log(`[sync] 射手: 总计 ${stats.scorers.total} / 跳过${stats.scorers.skipped}`);

    // ============ 4. 同步伤停数据 ============
    console.log('[sync] 拉取伤停数据...');
    
    // 获取所有球队
    const teamsRes = await teamsColl.get();
    const teams = teamsRes.data || [];
    console.log(`[sync] 获取到 ${teams.length} 支球队，开始拉取伤停数据...`);
    
    if (teams.length === 0) {
      console.warn('[sync] ⚠️ 球队数据为空，跳过伤停数据同步');
    } else {
      for (const team of teams) {
        const teamId = team.team_id || team._id;
        if (!teamId) {
          console.warn('[sync] ⚠️ 球队缺少 ID，跳过:', team);
          continue;
        }
        
        const injuries = await fetchInjuries(teamId, season);
        console.log(`[sync] 球队 ${team.name || teamId} 有 ${injuries.length} 条伤停记录`);
        
        for (const injury of injuries) {
          const mappedInjury = mapInjury(injury, teamId);
          await upsert(injuriesColl, 'injury_id', mappedInjury.injury_id, mappedInjury);
        }
      }
      
      const injCountRes = await injuriesColl.count();
      stats.injuries.total = injCountRes.total;
      console.log(`[sync] 伤停: 总计 ${stats.injuries.total}`);
    }

    // ============ 5. 返回结果 ============
    return {
      code: 0,
      data: {
        ...stats,
        syncedAt: new Date().toISOString(),
        leagueId: effectiveLeagueId,
        season: season
      },
      message: `同步完成: ${fixtures.length}场比赛, ${stats.standings.total}条排名, ${stats.scorers.total}名射手, ${stats.injuries.total}条伤停`
    };
  } catch (err) {
    console.error('[sync] ❌ 同步失败:', err.message);
    console.error('[sync] 错误堆栈:', err.stack);
    return {
      code: -1,
      data: stats,
      message: '同步失败: ' + err.message
    };
  }
};
