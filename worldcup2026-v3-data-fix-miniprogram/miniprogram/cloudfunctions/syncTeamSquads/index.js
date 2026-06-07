// syncTeamSquads — 从 football-data.org 批量拉取48队球员名单，并发处理
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const API_KEY = process.env.FOOTBALL_DATA_KEY || '8b9505f2018f45f2bdf7c3a7086fd12b';
const BASE = 'https://api.football-data.org/v4';

const TLA_TO_NAME = {
  MEX:'墨西哥', CZE:'捷克', RSA:'南非', KOR:'韩国', CAN:'加拿大', BIH:'波黑', QAT:'卡塔尔', SUI:'瑞士',
  BRA:'巴西', MAR:'摩洛哥', HAI:'海地', SCO:'苏格兰', USA:'美国', PAR:'巴拉圭', AUS:'澳大利亚', TUR:'土耳其',
  GER:'德国', CIV:'科特迪瓦', ECU:'厄瓜多尔', NED:'荷兰', JPN:'日本', SWE:'瑞典', TUN:'突尼斯',
  BEL:'比利时', EGY:'埃及', IRN:'伊朗', NZL:'新西兰', ESP:'西班牙', CPV:'佛得角', KSA:'沙特阿拉伯', URU:'乌拉圭',
  FRA:'法国', SEN:'塞内加尔', IRQ:'伊拉克', NOR:'挪威', ARG:'阿根廷', ALG:'阿尔及利亚', AUT:'奥地利', JOR:'约旦',
  POR:'葡萄牙', COD:'民主刚果', UZB:'乌兹别克斯坦', COL:'哥伦比亚', ENG:'英格兰', CRO:'克罗地亚', GHA:'加纳', PAN:'巴拿马',
  CUW:'库拉索',
};

async function fetchAPI(path) {
  const https = require('https');
  return new Promise((resolve) => {
    const req = https.get(BASE + path, {
      headers: { 'X-Auth-Token': API_KEY },
      timeout: 10000
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { resolve(null); }
      });
    });
    req.on('error', () => resolve(null));
    req.setTimeout(10000, () => { req.destroy(); resolve(null); });
  });
}

async function processTeam(at, teamsColl) {
  const tla = at.tla;
  const cnName = TLA_TO_NAME[tla];
  if (!cnName) return { name: tla, status: 'skip' };

  try {
    const teamData = await fetchAPI('/teams/' + at.id);
    if (!teamData || !teamData.squad) return { name: cnName, status: 'fail' };

    const squad = teamData.squad || [];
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
    return { name: cnName, status: 'error', msg: e.message };
  }
}

exports.main = async () => {
  try {
    console.log('[syncSquad] Fetching team list...');
    const compData = await fetchAPI('/competitions/WC/teams');
    const apiTeams = (compData && compData.teams) ? compData.teams : [];
    console.log('[syncSquad] ' + apiTeams.length + ' teams');

    if (apiTeams.length === 0) {
      return { code: -1, message: 'football-data.org 返回 0 队' };
    }

    const teamsColl = db.collection('teams');

    // 并发处理，每批10队，大幅缩短总时间
    const BATCH = 10;
    let updated = 0, skipped = 0;
    const results = [];

    for (let i = 0; i < apiTeams.length; i += BATCH) {
      const batch = apiTeams.slice(i, i + BATCH);
      const batchResults = await Promise.all(batch.map(at => processTeam(at, teamsColl)));
      results.push(...batchResults);
      console.log('[syncSquad] Batch ' + (i/BATCH+1) + ': ' + batchResults.filter(r=>r.status==='ok').length + ' OK');
    }

    results.forEach(r => {
      if (r.status === 'ok') updated++;
      else skipped++;
    });

    return {
      code: 0,
      data: { updated, skipped, total: apiTeams.length, results: results.slice(0, 20) },
      message: '同步完成: ' + updated + ' 队更新, ' + skipped + ' 队跳过'
    };
  } catch (err) {
    console.error('[syncSquad]', err);
    return { code: -1, message: err.message };
  }
};
