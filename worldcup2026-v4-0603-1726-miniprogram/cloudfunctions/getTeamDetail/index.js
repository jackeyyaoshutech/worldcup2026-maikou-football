// getTeamDetail — 实时获取球队详情（阵容/教练/射手/伤停）
// 数据源：football-data.org（阵容/教练） + api-football（伤停/红黄牌）
// 伤停数据定期自动更新，缓存6小时
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const FD_API_KEY = 'fa157aa9d58d4bf0b81e34f5787f5f2b';
const FD_BASE = 'https://api.football-data.org/v4';

// api-football 配置（用于伤停数据，这是唯一提供伤病信息的源）
const AF_API_KEY = '595cc7782cb72c7389e253b647b34f8a';
const AF_BASE = 'https://v3.football.api-sports.io';

// 中文队名 → api-football team_id 映射（2026世界杯32强）
const NAME_TO_AF_ID = {
  '德国': 157,
  '西班牙': 146,
  '法国': 161,
  '阿根廷': 239,
  '巴西': 144,
  '葡萄牙': 200,
  '英格兰': 171,
  '荷兰': 163,
  '意大利': 175,
  '克罗地亚': 169,
  '乌拉圭': 234,
  '比利时': 180,
  '哥伦比亚': 252,
  '墨西哥': 229,
  '美国': 135,
  '日本': 179,
  '塞内加尔': 181,
  '摩洛哥': 184,
  '厄瓜多尔': 235,
  '沙特阿拉伯': 153,
  '伊朗': 188,
  '韩国': 178,
  '突尼斯': 190,
  '喀麦隆': 212,
  '加拿大': 137,
  '塞尔维亚': 209,
  '瑞士': 166,
  '加纳': 152,
  '波兰': 156,
  '澳大利亚': 142,
  '瑞典': 170,
  '丹麦': 162,
  '奥地利': 167,
  '捷克': 151,
  '土耳其': 145,
  '埃及': 183,
  '尼日利亚': 232,
  '南非': 193,
  '卡塔尔': 2880,
  '哥斯达黎卡': 233,
  '威尔士': 210,
  '中国': 141,
};

function fetchFD(path) {
  const https = require('https');
  return new Promise((resolve, reject) => {
    https.get(FD_BASE + path, {
      headers: { 'X-Auth-Token': FD_API_KEY },
      timeout: 12000
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

function fetchAF(path) {
  const https = require('https');
  return new Promise((resolve, reject) => {
    const url = new URL(AF_BASE + path);
    const options = {
      hostname: url.hostname,
      path: url.pathname + url.search,
      headers: {
        'x-rapidapi-host': 'v3.football.api-sports.io',
        'x-rapidapi-key': AF_API_KEY
      },
      timeout: 15000
    };
    https.get(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

// Chinese name → football-data.org TLA mapping
const NAME_TO_TLA = {
  '墨西哥':'MEX','捷克':'CZE','南非':'RSA','韩国':'KOR','加拿大':'CAN','波黑':'BIH','卡塔尔':'QAT','瑞士':'SUI',
  '巴西':'BRA','摩洛哥':'MAR','海地':'HAI','苏格兰':'SCO','美国':'USA','巴拉圭':'PAR','澳大利亚':'AUS','土耳其':'TUR',
  '德国':'GER','库拉索':'CUW','科特迪瓦':'CIV','厄瓜多尔':'ECU','荷兰':'NED','日本':'JPN','瑞典':'SWE','突尼斯':'TUN',
  '比利时':'BEL','埃及':'EGY','伊朗':'IRN','新西兰':'NZL','西班牙':'ESP','佛得角':'CPV','沙特阿拉伯':'KSA','乌拉圭':'URU',
  '法国':'FRA','塞内加尔':'SEN','伊拉克':'IRQ','挪威':'NOR','阿根廷':'ARG','阿尔及利亚':'ALG','奥地利':'AUT','约旦':'JOR',
  '葡萄牙':'POR','民主刚果':'COD','乌兹别克斯坦':'UZB','哥伦比亚':'COL','英格兰':'ENG','克罗地亚':'CRO','加纳':'GHA','巴拿马':'PAN',
};

exports.main = async (event) => {
  const teamName = event.name;
  if (!teamName) return { code: -1, message: '缺少队名' };

  try {
    const db = cloud.database();

    // 1. 优先读缓存（伤停数据缓存6小时，其他数据缓存7天）
    const cached = await db.collection('teams').where({ name: teamName }).limit(1).get();
    if (cached.data.length > 0) {
      const doc = cached.data[0];
      const d = doc.data || doc;
      const now = Date.now();
      const updatedAt = d.updated_at ? new Date(d.updated_at).getTime() : 0;
      // 缓存有效期内直接返回
      if (now - updatedAt < 6 * 3600 * 1000) {
        return {
          code: 0,
          data: {
            name: teamName,
            coach: d.coach || '',
            scorers: d.scorers || '',
            scorerList: (d.scorers || '').split(' ').filter(Boolean),
            squad_gk: d.squad_gk || '',
            squad_def: d.squad_def || '',
            squad_mid: d.squad_mid || '',
            squad_fwd: d.squad_fwd || '',
            yellows: d.yellows || 0,
            reds: d.reds || 0,
            injuries: d.injuries || '',
            injuryList: d.injuryList || [],
            suspensions: d.suspensions || '',
            suspensionList: d.suspensionList || [],
            cachedAt: d.updated_at
          },
          message: '缓存命中'
        };
      }
    }

    // 2. 并行获取：football-data.org 阵容 + api-football 伤停
    const tla = NAME_TO_TLA[teamName];
    const afTeamId = NAME_TO_AF_ID[teamName];

    let coach = '', squad_gk = '', squad_def = '', squad_mid = '', squad_fwd = '';
    let scorers = [], injuryList = [], suspensionList = [];
    let yellows = 0, reds = 0;

    // --- football-data.org：阵容/教练/射手 ---
    if (tla) {
      try {
        const compData = await fetchFD('/competitions/WC/teams');
        const apiTeams = compData.teams || [];
        const ourTeam = apiTeams.find(t => t.tla === tla);
        if (ourTeam) {
          const teamData = await fetchFD('/teams/' + ourTeam.id);
          const squad = teamData.squad || [];
          coach = (teamData.coach || {}).name || '';
          const gk = [], def = [], mid = [], fwd = [];
          squad.forEach(p => {
            const name = p.name || '';
            if (!name) return;
            if (p.position === 'Goalkeeper') gk.push(name);
            else if (p.position === 'Defence') def.push(name);
            else if (p.position === 'Midfield') mid.push(name);
            else if (p.position === 'Offence') fwd.push(name);
          });
          squad_gk = gk.join(' ');
          squad_def = def.join(' ');
          squad_mid = mid.join(' ');
          squad_fwd = fwd.join(' ');
        }

        // 射手榜
        try {
          const scorersData = await fetchFD('/competitions/WC/scorers?limit=50');
          const allScorers = scorersData.scorers || [];
          scorers = allScorers
            .filter(s => (s.team || {}).tla === tla)
            .slice(0, 5)
            .map(s => s.player.name + ' (' + s.goals + ')');
        } catch (e) {
          console.warn('[getTeamDetail] scorers failed:', e.message);
        }
      } catch (e) {
        console.warn('[getTeamDetail] FD API failed:', e.message);
      }
    }

    // --- api-football：伤停数据（核心新增功能）---
    if (afTeamId) {
      try {
        // 获取伤病球员
        const injData = await fetchAF('/injuries?team=' + afTeamId + '&season=2025');
        const injuries = injData.response || [];
        injuryList = injuries.map(i => {
          const p = i.player || {};
          return {
            name: p.name || '',
            photo: p.photo || '',
            reason: i.reason || '受伤',
            type: i.type || 'injury',  // injury | suspension | other
            from: new Date((i.from || '').replace(' ', 'T')).getTime() || Date.now(),
            until: i.until || ''
          };
        }).filter(i => i.name);

        // 统计红黄牌（从停赛数据中提取）
        suspensionList = injuryList.filter(i => i.type === 'suspension' || i.reason.includes('停赛') || i.reason.includes('黄牌') || i.reason.includes('红牌'));
        yellows = suspensionList.filter(i => i.reason.includes('黄牌')).length || 0;
        reds = suspensionList.filter(i => i.reason.includes('红牌')).length || 0;

      } catch (e) {
        console.warn('[getTeamDetail] AF injuries failed:', e.message);
      }
    }

    // 构建伤停显示文本
    const injuryText = injuryList.length > 0
      ? injuryList.map(i => i.name + '(' + i.reason + ')').join(' ')
      : '';
    const suspText = suspensionList.length > 0
      ? suspensionList.map(i => i.name).join(' ')
      : '';

    const result = {
      code: 0,
      data: {
        name: teamName,
        coach: coach,
        scorers: scorers.join(' '),
        scorerList: scorers,
        squad_gk: squad_gk,
        squad_def: squad_def,
        squad_mid: squad_mid,
        squad_fwd: squad_fwd,
        yellows: yellows,
        reds: reds,
        injuries: injuryText,
        injuryList: injuryList,
        suspensions: suspText,
        suspensionList: suspensionList.map(s => s.name),
        fetchedAt: new Date().toISOString()
      },
      message: '成功获取 ' + teamName + ' 数据（含伤停）'
    };

    // 3. 写入 teams 集合缓存
    try {
      const exist = await db.collection('teams').where({ name: teamName }).get();
      const cacheData = {
        name: teamName,
        coach: coach,
        scorers: scorers.join(' '),
        squad_gk: squad_gk,
        squad_def: squad_def,
        squad_mid: squad_mid,
        squad_fwd: squad_fwd,
        yellows: yellows,
        reds: reds,
        injuries: injuryText,
        injuryList: injuryList,
        suspensions: suspText,
        suspensionList: suspensionList.map(s => s.name),
        updated_at: db.serverDate()
      };
      if (exist.data.length > 0) {
        await db.collection('teams').doc(exist.data[0]._id).update({ data: cacheData });
      } else {
        await db.collection('teams').add({ data: { ...cacheData, created_at: db.serverDate() } });
      }
    } catch (e) {
      console.warn('[getTeamDetail] cache write failed:', e.message);
    }

    return result;
  } catch (err) {
    console.error('[getTeamDetail]', err);
    return { code: -1, message: err.message };
  }
};
