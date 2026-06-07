// syncTeamSquads — 增量同步48队名单，每次处理8队，通过定时触发器分段完成
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const https = require('https');

const API_KEY = 'fa157aa9d58d4bf0b81e34f5787f5f2b';
const BASE = 'https://api.football-data.org/v4';
const BATCH_SIZE = 8;

// 复用 syncMatchData 的映射，避免重复维护
const { TLA_TO_NAME } = require('../syncMatchData/constants');

function fetchAPI(path) {
  return new Promise((resolve) => {
    const req = https.get(BASE + path, {
      headers: { 'X-Auth-Token': API_KEY },
      timeout: 8000
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { resolve(null); }
      });
    });
    req.on('error', () => resolve(null));
    req.on('timeout', () => { req.destroy(); resolve(null); });
  });
}

async function processTeam(at, teamsColl) {
  const tla = at.tla;
  const cnName = TLA_TO_NAME[tla];
  if (!cnName) return { name: tla, status: 'skip' };

  try {
    const teamData = await fetchAPI('/teams/' + at.id);
    if (!teamData || !teamData.squad) return { name: cnName, status: 'fail' };

    const squad = teamData.squad;
    const coach = (teamData.coach || {}).name || '';
    const gk = [], def = [], mid = [], fwd = [];
    squad.forEach(p => {
      const name = p.name || '';
      if (!name) return;
      const pos = p.position || '';
      if (pos === 'Goalkeeper') gk.push(name);
      else if (pos === 'Defence') def.push(name);
      else if (pos === 'Midfield') mid.push(name);
      else if (pos === 'Offence') fwd.push(name);
    });

    const data = {
      name: cnName, coach,
      squad_gk: gk.join(' '), squad_def: def.join(' '),
      squad_mid: mid.join(' '), squad_fwd: fwd.join(' '),
      api_id: at.id, updated_at: db.serverDate()
    };

    const exist = await teamsColl.where({ name: cnName }).get();
    if (exist.data.length > 0) {
      await teamsColl.doc(exist.data[0]._id).update({ data });
    } else {
      await teamsColl.add({ data: { ...data, created_at: db.serverDate() } });
    }
    return { name: cnName, status: 'ok', count: squad.length };
  } catch (e) {
    return { name: cnName, status: 'fail', reason: e.message };
  }
}

exports.main = async () => {
  console.log('[syncSquad] Incremental sync, batch size=' + BATCH_SIZE);

  // 1. 获取远程48队列表
  const compData = await fetchAPI('/competitions/WC/teams');
  const apiTeams = (compData && compData.teams) ? compData.teams : [];
  if (apiTeams.length === 0) return { code: -1, message: 'No teams from API' };
  console.log('[syncSquad] API returns ' + apiTeams.length + ' teams');

  // 2. 查询本地已同步的队
  const teamsColl = db.collection('teams');
  const localRes = await teamsColl.field({ name: true }).limit(100).get();
  const syncedNames = new Set(localRes.data.map(t => t.name));
  console.log('[syncSquad] Local: ' + syncedNames.size + ' already synced');

  // 3. 挑出未同步的
  const pending = apiTeams.filter(at => {
    const cn = TLA_TO_NAME[at.tla];
    return cn && !syncedNames.has(cn);
  });
  console.log('[syncSquad] Pending: ' + pending.length);

  // 4. 取本批次处理
  const batch = pending.slice(0, BATCH_SIZE);
  if (batch.length === 0) {
    return { code: 0, data: { done: true, synced: syncedNames.size }, message: '全部48队已同步完毕' };
  }

  // 5. 处理本批次
  console.log('[syncSquad] Processing ' + batch.length + ' teams...');
  let ok = 0, fail = 0;
  for (let i = 0; i < batch.length; i++) {
    const r = await processTeam(batch[i], teamsColl);
    if (r.status === 'ok') ok++; else fail++;
    console.log('[syncSquad] ' + r.name + ' => ' + r.status);
  }

  const remaining = pending.length - batch.length;
  return {
    code: 0,
    data: {
      batch_ok: ok, batch_fail: fail,
      synced: syncedNames.size + ok,
      remaining,
      done: remaining === 0
    },
    message: '本轮: ' + ok + '/' + batch.length + ' | 剩余: ' + remaining
  };
};
