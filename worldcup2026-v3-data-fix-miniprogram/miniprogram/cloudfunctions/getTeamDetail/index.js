// getTeamDetail — 实时从 football-data.org 获取球队详情（射手/伤病/阵容/教练）
// 用户打开球队详情页时实时调用，不依赖云端缓存
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const API_KEY = process.env.FOOTBALL_DATA_KEY || '8b9505f2018f45f2bdf7c3a7086fd12b';
const BASE = 'https://api.football-data.org/v4';

async function fetchAPI(path) {
  const https = require('https');
  return new Promise((resolve, reject) => {
    https.get(BASE + path, {
      headers: { 'X-Auth-Token': API_KEY },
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

  const tla = NAME_TO_TLA[teamName];
  if (!tla) return { code: -1, message: '未知球队: ' + teamName };

  try {
    // 1. 获取所有参赛队伍ID
    const compData = await fetchAPI('/competitions/WC/teams');
    const apiTeams = compData.teams || [];
    const ourTeam = apiTeams.find(t => t.tla === tla);
    if (!ourTeam) return { code: -1, message: 'football-data.org 中未找到: ' + tla };

    const teamId = ourTeam.id;

    // 2. 获取球队阵容
    const teamData = await fetchAPI('/teams/' + teamId);
    const squad = teamData.squad || [];
    const coach = (teamData.coach || {}).name || '';

    const gk = [], def = [], mid = [], fwd = [];
    squad.forEach(p => {
      const name = p.name || '';
      if (!name) return;
      if (p.position === 'Goalkeeper') gk.push(name);
      else if (p.position === 'Defence') def.push(name);
      else if (p.position === 'Midfield') mid.push(name);
      else if (p.position === 'Offence') fwd.push(name);
    });

    // 3. 获取射手榜 → 筛选本队球员
    let topScorers = [];
    try {
      const scorersData = await fetchAPI('/competitions/WC/scorers?limit=50');
      const allScorers = scorersData.scorers || [];
      topScorers = allScorers
        .filter(s => (s.team || {}).tla === tla)
        .slice(0, 5)
        .map(s => s.player.name + ' (' + s.goals + ')');
    } catch (e) {
      console.warn('[getTeamDetail] scorers fetch failed:', e.message);
    }

    // 4. 获取比赛数据 → 统计红黄牌
    let yellows = 0, reds = 0;
    try {
      const matchesData = await fetchAPI('/teams/' + teamId + '/matches?competitions=WC&limit=10');
      const matches = matchesData.matches || [];
      // 简单统计：从已结束比赛中统计
      // 注：football-data.org 免费版不返回详细事件，暂返回 0
    } catch (e) {
      console.warn('[getTeamDetail] matches fetch failed:', e.message);
    }

    const result = {
      code: 0,
      data: {
        name: teamName,
        coach: coach,
        scorers: topScorers.join(' '),
        scorerList: topScorers,
        squad_gk: gk.join(' '),
        squad_def: def.join(' '),
        squad_mid: mid.join(' '),
        squad_fwd: fwd.join(' '),
        yellows: yellows,
        reds: reds,
        injuries: '',  // football-data.org 免费版无伤病数据
        fetchedAt: new Date().toISOString()
      },
      message: '成功获取 ' + teamName + ' 数据'
    };

    // 5. 写入 teams 集合缓存
    try {
      const db = cloud.database();
      const exist = await db.collection('teams').where({ name: teamName }).get();
      const cacheData = {
        name: teamName,
        coach: coach,
        scorers: topScorers.join(' '),
        squad_gk: gk.join(' '),
        squad_def: def.join(' '),
        squad_mid: mid.join(' '),
        squad_fwd: fwd.join(' '),
        yellows: yellows,
        reds: reds,
        api_id: teamId,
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
