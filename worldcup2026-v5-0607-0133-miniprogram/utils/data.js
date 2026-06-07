// utils/data.js — 世界杯球队、比赛、场馆数据

const flagImg = code => `https://flagcdn.com/w80/${code.toLowerCase()}.png`;

// 场馆
const VENUES = {
  azteca: '墨西哥城·阿兹特克', akron: '瓜达拉哈拉·阿克伦',
  toronto: '多伦多·BMO球场', la: '洛杉矶·SoFi',
  boston: '波士顿·吉列球场', vancouver: '温哥华·BC Place',
  ny: '纽约·大都会人寿', sf: '旧金山·李维斯',
  philly: '费城·林肯金融', houston: '休斯顿·NRG',
  dallas: '达拉斯·AT&T', monterrey: '蒙特雷·BBVA',
  miami: '迈阿密·硬石', atlanta: '亚特兰大·梅赛德斯',
  seattle: '西雅图·流明', kc: '堪萨斯城·箭头'
};

// 48支球队
const TEAMS = {
  MEX: { name: '墨西哥', flag: flagImg('mx'), rank: 15, conf: 'CONCACAF', host: true,  scorers: '希门尼斯 洛萨诺 阿尔瓦雷斯' },
  CZE: { name: '捷克',   flag: flagImg('cz'), rank: 41, conf: 'UEFA',     host: false, scorers: '希克 索切克 赫洛泽克' },
  RSA: { name: '南非',   flag: flagImg('za'), rank: 60, conf: 'CAF',      host: false, scorers: '马科帕 塔乌 莫科纳' },
  KOR: { name: '韩国',   flag: flagImg('kr'), rank: 25, conf: 'AFC',      host: false, scorers: '孙兴慜 黄喜灿 李刚仁' },
  CAN: { name: '加拿大', flag: flagImg('ca'), rank: 30, conf: 'CONCACAF', host: true,  scorers: '戴维 戴维斯 布坎南' },
  BIH: { name: '波黑',   flag: flagImg('ba'), rank: 52, conf: 'UEFA',     host: false, scorers: '哲科 皮亚尼奇 德米洛维奇' },
  QAT: { name: '卡塔尔', flag: flagImg('qa'), rank: 35, conf: 'AFC',      host: false, scorers: '阿菲夫 阿里 海多斯' },
  SUI: { name: '瑞士',   flag: flagImg('ch'), rank: 14, conf: 'UEFA',     host: false, scorers: '恩博洛 沙奇里 阿姆杜尼' },
  BRA: { name: '巴西',   flag: flagImg('br'), rank: 6,  conf: 'CONMEBOL', host: false, scorers: '维尼修斯 罗德里戈 恩德里克' },
  MAR: { name: '摩洛哥', flag: flagImg('ma'), rank: 8,  conf: 'CAF',      host: false, scorers: '哈基米 恩内斯里 布法尔' },
  HAI: { name: '海地',   flag: flagImg('ht'), rank: 83, conf: 'CONCACAF', host: false, scorers: '纳宗 皮埃罗 安托万' },
  SCO: { name: '苏格兰', flag: flagImg('gb-sct'), rank: 47, conf: 'UEFA', host: false, scorers: '麦金 亚当斯 麦克托米奈' },
  USA: { name: '美国',   flag: flagImg('us'), rank: 16, conf: 'CONCACAF', host: true,  scorers: '普利西奇 巴洛贡 雷纳' },
  PAR: { name: '巴拉圭', flag: flagImg('py'), rank: 64, conf: 'CONMEBOL', host: false, scorers: '阿尔米隆 萨纳布里亚 戈麦斯' },
  AUS: { name: '澳大利亚', flag: flagImg('au'), rank: 24, conf: 'AFC',    host: false, scorers: '苏塔尔 杜克 伊兰昆达' },
  TUR: { name: '土耳其', flag: flagImg('tr'), rank: 42, conf: 'UEFA',     host: false, scorers: '恰尔汗奥卢 伊尔马兹 居莱尔' },
  GER: { name: '德国',   flag: flagImg('de'), rank: 10, conf: 'UEFA',     host: false, scorers: '穆夏拉 维尔茨 哈弗茨' },
  CUW: { name: '库拉索', flag: flagImg('cw'), rank: 81, conf: 'CONCACAF', host: false, scorers: '扬加 巴库纳 安东尼奥' },
  CIV: { name: '科特迪瓦', flag: flagImg('ci'), rank: 33, conf: 'CAF',    host: false, scorers: '阿莱 佩佩 福法纳' },
  ECU: { name: '厄瓜多尔', flag: flagImg('ec'), rank: 28, conf: 'CONMEBOL', host: false, scorers: '凯塞多 埃斯图皮南 瓦伦西亚' },
  NED: { name: '荷兰',   flag: flagImg('nl'), rank: 7,  conf: 'UEFA',     host: false, scorers: '加克波 德佩 西蒙斯' },
  JPN: { name: '日本',   flag: flagImg('jp'), rank: 17, conf: 'AFC',      host: false, scorers: '三笘薰 久保建英 上田绮世' },
  SWE: { name: '瑞典',   flag: flagImg('se'), rank: 39, conf: 'UEFA',     host: false, scorers: '伊萨克 库卢塞夫斯基 林德洛夫' },
  TUN: { name: '突尼斯', flag: flagImg('tn'), rank: 40, conf: 'CAF',      host: false, scorers: '姆萨克尼 哈兹里 斯里曼' },
  BEL: { name: '比利时', flag: flagImg('be'), rank: 9,  conf: 'UEFA',     host: false, scorers: '德布劳内 卢卡库 多库' },
  EGY: { name: '埃及',   flag: flagImg('eg'), rank: 31, conf: 'CAF',      host: false, scorers: '萨拉赫 马尔穆什 特雷泽盖' },
  IRN: { name: '伊朗',   flag: flagImg('ir'), rank: 22, conf: 'AFC',      host: false, scorers: '塔雷米 阿兹蒙 莫赫比' },
  NZL: { name: '新西兰', flag: flagImg('nz'), rank: 98, conf: 'OFC',      host: false, scorers: '伍德 巴巴罗斯 加伯特' },
  ESP: { name: '西班牙', flag: flagImg('es'), rank: 3,  conf: 'UEFA',     host: false, scorers: '亚马尔 莫拉塔 尼科威廉姆斯' },
  CPV: { name: '佛得角', flag: flagImg('cv'), rank: 72, conf: 'CAF',      host: false, scorers: '罗德里格斯 门德斯 福蒂斯' },
  KSA: { name: '沙特',   flag: flagImg('sa'), rank: 53, conf: 'AFC',      host: false, scorers: '达瓦萨里 谢赫里 阿尔布赖坎' },
  URU: { name: '乌拉圭', flag: flagImg('uy'), rank: 13, conf: 'CONMEBOL', host: false, scorers: '努涅斯 巴尔韦德 阿劳霍' },
  FRA: { name: '法国',   flag: flagImg('fr'), rank: 1,  conf: 'UEFA',     host: false, scorers: '姆巴佩 登贝莱 格列兹曼' },
  SEN: { name: '塞内加尔', flag: flagImg('sn'), rank: 20, conf: 'CAF',    host: false, scorers: '马内 萨尔 迪亚' },
  IRQ: { name: '伊拉克', flag: flagImg('iq'), rank: 61, conf: 'AFC',      host: false, scorers: '侯赛因 贾西姆 阿里' },
  NOR: { name: '挪威',   flag: flagImg('no'), rank: 44, conf: 'UEFA',     host: false, scorers: '哈兰德 厄德高 索尔洛特' },
  ARG: { name: '阿根廷', flag: flagImg('ar'), rank: 2,  conf: 'CONMEBOL', host: false, scorers: '梅西 阿尔瓦雷斯 劳塔罗' },
  ALG: { name: '阿尔及利亚', flag: flagImg('dz'), rank: 34, conf: 'CAF',  host: false, scorers: '马赫雷斯 贝拉伊利 布奈贾' },
  AUT: { name: '奥地利', flag: flagImg('at'), rank: 26, conf: 'UEFA',     host: false, scorers: '萨比策 阿瑙托维奇 莱默尔' },
  JOR: { name: '约旦',   flag: flagImg('jo'), rank: 65, conf: 'AFC',      host: false, scorers: '奈马特 塔马里 奥尔万' },
  POR: { name: '葡萄牙', flag: flagImg('pt'), rank: 5,  conf: 'UEFA',     host: false, scorers: 'C罗 莱奥 B费' },
  COD: { name: '民主刚果', flag: flagImg('cd'), rank: 58, conf: 'CAF',    host: false, scorers: '巴坎布 维萨 伊隆加' },
  UZB: { name: '乌兹别克斯坦', flag: flagImg('uz'), rank: 55, conf: 'AFC', host: false, scorers: '绍穆罗多夫 马沙里波夫 乌鲁诺夫' },
  COL: { name: '哥伦比亚', flag: flagImg('co'), rank: 11, conf: 'CONMEBOL', host: false, scorers: '迪亚斯 J罗 科尔多瓦' },
  ENG: { name: '英格兰', flag: flagImg('gb-eng'), rank: 4, conf: 'UEFA',  host: false, scorers: '凯恩 福登 萨卡' },
  CRO: { name: '克罗地亚', flag: flagImg('hr'), rank: 12, conf: 'UEFA',   host: false, scorers: '莫德里奇 克拉马里奇 佩里西奇' },
  GHA: { name: '加纳',   flag: flagImg('gh'), rank: 63, conf: 'CAF',      host: false, scorers: '库杜斯 乔丹阿尤 威廉姆斯' },
  PAN: { name: '巴拿马', flag: flagImg('pa'), rank: 67, conf: 'CONCACAF', host: false, scorers: '法哈多 迪亚斯 马丁内斯' }
};

// 小组分组
const GROUPS = {
  A: ['MEX', 'CZE', 'RSA', 'KOR'],
  B: ['CAN', 'BIH', 'QAT', 'SUI'],
  C: ['BRA', 'MAR', 'HAI', 'SCO'],
  D: ['USA', 'PAR', 'AUS', 'TUR'],
  E: ['GER', 'CUW', 'CIV', 'ECU'],
  F: ['NED', 'JPN', 'SWE', 'TUN'],
  G: ['BEL', 'EGY', 'IRN', 'NZL'],
  H: ['ESP', 'CPV', 'KSA', 'URU'],
  I: ['FRA', 'SEN', 'IRQ', 'NOR'],
  J: ['ARG', 'ALG', 'AUT', 'JOR'],
  K: ['POR', 'COD', 'UZB', 'COL'],
  L: ['ENG', 'CRO', 'GHA', 'PAN']
};

const WD = '日一二三四五六';

// 比赛数据
function M(d, h, a, g, v, fr) {
  const p = require('./predict.js').predict(h, a);
  return {
    home: h, away: a, group: g, venue: v,
    date: '2026-' + d,
    home_score: null, away_score: null,
    status: 'upcoming',
    is_free: fr || false,
    prediction: p
  };
}

const MATCHES = [
  // 小组赛第一轮
  M('06-11', 'MEX', 'RSA', 'A', 'azteca', true),
  M('06-11', 'KOR', 'CZE', 'A', 'akron', true),
  M('06-12', 'CAN', 'BIH', 'B', 'toronto', true),
  M('06-12', 'USA', 'PAR', 'D', 'la'),
  M('06-13', 'QAT', 'SUI', 'B', 'sf'),
  M('06-13', 'BRA', 'MAR', 'C', 'ny'),
  M('06-13', 'HAI', 'SCO', 'C', 'boston'),
  M('06-14', 'AUS', 'TUR', 'D', 'vancouver'),
  M('06-14', 'GER', 'CUW', 'E', 'houston'),
  M('06-14', 'NED', 'JPN', 'F', 'dallas'),
  M('06-14', 'CIV', 'ECU', 'E', 'philly'),
  M('06-14', 'SWE', 'TUN', 'F', 'monterrey'),
  M('06-15', 'ESP', 'CPV', 'H', 'atlanta'),
  M('06-15', 'BEL', 'EGY', 'G', 'seattle'),
  M('06-15', 'KSA', 'URU', 'H', 'miami'),
  M('06-15', 'IRN', 'NZL', 'G', 'la'),
  M('06-16', 'FRA', 'SEN', 'I', 'ny'),
  M('06-16', 'IRQ', 'NOR', 'I', 'boston'),
  M('06-16', 'ARG', 'ALG', 'J', 'kc'),
  M('06-17', 'AUT', 'JOR', 'J', 'sf'),
  M('06-17', 'POR', 'COD', 'K', 'houston'),
  M('06-17', 'ENG', 'CRO', 'L', 'dallas'),
  M('06-17', 'GHA', 'PAN', 'L', 'toronto'),
  M('06-17', 'UZB', 'COL', 'K', 'azteca'),
  // 小组赛第二轮
  M('06-18', 'CZE', 'RSA', 'A', 'atlanta'),
  M('06-18', 'SUI', 'BIH', 'B', 'la'),
  M('06-18', 'CAN', 'QAT', 'B', 'vancouver'),
  M('06-18', 'MEX', 'KOR', 'A', 'akron'),
  M('06-19', 'USA', 'AUS', 'D', 'seattle'),
  M('06-19', 'SCO', 'MAR', 'C', 'boston'),
  M('06-19', 'BRA', 'HAI', 'C', 'philly'),
  M('06-19', 'TUR', 'PAR', 'D', 'sf'),
  M('06-20', 'NED', 'SWE', 'F', 'houston'),
  M('06-20', 'GER', 'CIV', 'E', 'toronto'),
  M('06-20', 'ECU', 'CUW', 'E', 'kc'),
  M('06-21', 'TUN', 'JPN', 'F', 'monterrey'),
  M('06-21', 'ESP', 'KSA', 'H', 'atlanta'),
  M('06-21', 'BEL', 'IRN', 'G', 'la'),
  M('06-21', 'URU', 'CPV', 'H', 'miami'),
  M('06-21', 'NZL', 'EGY', 'G', 'vancouver'),
  M('06-22', 'ARG', 'AUT', 'J', 'dallas'),
  M('06-22', 'FRA', 'IRQ', 'I', 'philly'),
  M('06-22', 'NOR', 'SEN', 'I', 'ny'),
  M('06-22', 'JOR', 'ALG', 'J', 'sf'),
  M('06-23', 'POR', 'UZB', 'K', 'houston'),
  M('06-23', 'ENG', 'GHA', 'L', 'boston'),
  M('06-23', 'PAN', 'CRO', 'L', 'toronto'),
  M('06-23', 'COL', 'COD', 'K', 'akron'),
  // 小组赛第三轮
  M('06-24', 'SUI', 'CAN', 'B', 'vancouver'),
  M('06-24', 'BIH', 'QAT', 'B', 'seattle'),
  M('06-24', 'SCO', 'BRA', 'C', 'miami'),
  M('06-24', 'MAR', 'HAI', 'C', 'atlanta'),
  M('06-24', 'CZE', 'MEX', 'A', 'azteca'),
  M('06-24', 'RSA', 'KOR', 'A', 'monterrey'),
  M('06-25', 'CUW', 'CIV', 'E', 'philly'),
  M('06-25', 'ECU', 'GER', 'E', 'ny'),
  M('06-25', 'JPN', 'SWE', 'F', 'dallas'),
  M('06-25', 'TUN', 'NED', 'F', 'kc'),
  M('06-25', 'TUR', 'USA', 'D', 'la'),
  M('06-25', 'PAR', 'AUS', 'D', 'sf'),
  M('06-26', 'NOR', 'FRA', 'I', 'boston'),
  M('06-26', 'SEN', 'IRQ', 'I', 'toronto'),
  M('06-26', 'CPV', 'KSA', 'H', 'houston'),
  M('06-26', 'URU', 'ESP', 'H', 'akron'),
  M('06-26', 'EGY', 'IRN', 'G', 'seattle'),
  M('06-26', 'NZL', 'BEL', 'G', 'vancouver'),
  M('06-27', 'PAN', 'ENG', 'L', 'ny'),
  M('06-27', 'CRO', 'GHA', 'L', 'philly'),
  M('06-27', 'COL', 'POR', 'K', 'miami'),
  M('06-27', 'COD', 'UZB', 'K', 'atlanta'),
  M('06-27', 'ALG', 'AUT', 'J', 'kc'),
  M('06-27', 'JOR', 'ARG', 'J', 'dallas')
];

// 开球时间（美东时间）
const ET_KICKOFF = {};
(function () {
  const K = '0611=15:00;22:00|0612=15:00;21:00|0613=15:00;18:00;21:00|0614=00:00;13:00;16:00;19:00;22:00|0615=12:00;15:00;18:00;21:00|0616=15:00;18:00;21:00|0617=00:00;13:00;16:00;19:00;22:00|0618=12:00;15:00;18:00;21:00|0619=15:00;18:00;20:30;23:00|0620=13:00;16:00;20:00|0621=00:00;12:00;15:00;18:00;21:00|0622=13:00;17:00;20:00;23:00|0623=13:00;16:00;19:00;22:00|0624=15:00;15:00;18:00;18:00;21:00;21:00|0625=16:00;16:00;19:00;19:00;22:00;22:00|0626=15:00;15:00;20:00;20:00;23:00;23:00|0627=17:00;17:00;19:30;19:30;22:00;22:00'.split('|');
  K.forEach(x => {
    const d = x.substring(0, 4);
    const ts = x.substring(5).split(';');
    ET_KICKOFF[d] = ts;
  });
})();

// 获取北京时间的比赛日期
function bjDate(m) {
  const dk = m.date.replace(/-/g, '').substring(4);
  const ets = ET_KICKOFF[dk] || ['15:00'];
  let idx = 0;
  const dms = [];
  MATCHES.forEach(x => { if (x.date === m.date) dms.push(x); });
  idx = dms.findIndex(x => x === m || (x.home === m.home && x.away === m.away && x.date === m.date));
  const et = ets[Math.min(idx < 0 ? 0 : idx, ets.length - 1)];
  const eh = parseInt(et.split(':')[0]);
  const bj = eh + 12;
  const nd = bj >= 24 ? 1 : 0;
  const p = m.date.split('-');
  const d = new Date(Date.UTC(2026, parseInt(p[1]) - 1, parseInt(p[2])));
  d.setUTCDate(d.getUTCDate() + nd);
  return '2026年' + (d.getUTCMonth() + 1) + '月' + d.getUTCDate() + '日 周' + WD[d.getUTCDay()];
}

// 获取比赛北京时间
function fmtH(m) {
  const dk = m.date.replace(/-/g, '').substring(4);
  const ets = ET_KICKOFF[dk] || ['15:00'];
  let idx = 0;
  const dms = [];
  MATCHES.forEach(x => { if (x.date === m.date) dms.push(x); });
  idx = dms.findIndex(x => x === m || (x.home === m.home && x.away === m.away && x.date === m.date));
  const et = ets[Math.min(idx < 0 ? 0 : idx, ets.length - 1)];
  const [lh, lm] = et.split(':').map(Number);
  const bj = lh + 12;
  const bj2 = bj >= 24 ? bj - 24 : bj;
  return String(bj2).padStart(2, '0') + ':' + String(lm).padStart(2, '0');
}

// 通过索引查找比赛（给每个 match 加上 idx）
MATCHES.forEach((m, i) => { m.idx = i; });

// 辅助函数
function name(t) { return (TEAMS[t] || {}).name || t; }
function flg(t)  { return (TEAMS[t] || {}).flag || ''; }
function rank(t) { return (TEAMS[t] || {}).rank || 0; }

function stageL(g) { return (g >= 'A' && g <= 'L') ? g + '组' : '淘汰赛'; }
function scls(s) { return s === 'live' ? 'sl' : s === 'finished' ? 'sf' : 'su'; }
function stxt(s) { return s === 'live' ? '进行中' : s === 'finished' ? '已结束' : '未开始'; }
function recL(r) { return r === 'home' ? '主胜' : r === 'draw' ? '平局' : '客胜'; }
function recColor(r) { return r === 'home' ? 'var(--g1)' : r === 'draw' ? 'var(--g2)' : 'var(--g3)'; }

function lk(i) { return !MATCHES[i].is_free && !getApp().globalData.isPaid && i > 2; }
function predLk(i) { return !getApp().globalData.isPaid && i > 2; }

// 计算小组积分
function calcStandings(g) {
  const teams = {};
  GROUPS[g].forEach(t => {
    teams[t] = { code: t, rank: TEAMS[t].rank, pts: 0, gf: 0, ga: 0, gp: 0, w: 0, d: 0, l: 0 };
  });
  MATCHES.filter(m => m.group === g && m.status === 'finished' && m.home_score != null).forEach(m => {
    const h = teams[m.home], a = teams[m.away];
    h.gp++; a.gp++;
    h.gf += m.home_score; h.ga += m.away_score;
    a.gf += m.away_score; a.ga += m.home_score;
    if (m.home_score > m.away_score) { h.pts += 3; h.w++; a.l++; }
    else if (m.away_score > m.home_score) { a.pts += 3; a.w++; h.l++; }
    else { h.pts += 1; a.pts += 1; h.d++; a.d++; }
  });
  return Object.values(teams).sort((a, b) =>
    b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf
  );
}

// 生成模拟排行榜
const LB_NAMES = ['球王梅西', 'C罗铁粉', '绿茵战神', '大力神杯', '桑巴舞者', '红魔先锋', '蓝武士', '潘帕斯鹰', '郁金香骑士', '高卢雄鸡', '斗牛士', '德意志战车', '三狮铁卫', '格子军团', '非洲雄狮', '蓝白信仰', '金球先生', '闪电侠', '绝杀王', '帽子戏法', '任意球大师', '禁区之狐', '中场核心', '铁血后卫', '门神', '超级替补', '足球诗人'];

function genLeaderboard() {
  let d = wx.getStorageSync('wc2026_lb');
  if (d) return d;
  d = LB_NAMES.slice(0, 60).map((n, i) => ({
    nickname: n,
    accuracy: Math.max(30, Math.round(100 - i * 0.7 - Math.random() * 8))
  })).sort((a, b) => b.accuracy - a.accuracy);
  d.forEach((x, i) => { x.rank = i + 1; });
  wx.setStorageSync('wc2026_lb', d);
  return d;
}

// 轮播图数据
const CAROUSEL_DATA = [
  { img: 'https://images.unsplash.com/photo-1551958219-acbc608c6377?w=800&h=400&fit=crop&q=80', t: '2026世界杯 · 北京时间6月12日03:00开幕', d: '48支球队 · 104场巅峰对决 · 美加墨三国联合主办' },
  { img: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&h=400&fit=crop&q=80', t: '法国队 · 世界排名第1', d: '姆巴佩领衔高卢雄鸡冲击第三座大力神杯' },
  { img: 'https://images.unsplash.com/photo-1489944440615-453fc2b6a9a9?w=800&h=400&fit=crop&q=80', t: '阿根廷 · 卫冕冠军出征', d: '梅西最后一届世界杯' },
  { img: 'https://images.unsplash.com/photo-1543326727-cf6c39e8f84c?w=800&h=400&fit=crop&q=80', t: '16座场馆 · 横跨3国', d: '决赛：纽约大都会人寿球场' }
];

module.exports = {
  TEAMS, GROUPS, MATCHES, VENUES, CAROUSEL_DATA, LB_NAMES,
  name, flg, rank, stageL, scls, stxt, recL, recColor, lk, predLk,
  calcStandings, genLeaderboard, bjDate, fmtH
};
