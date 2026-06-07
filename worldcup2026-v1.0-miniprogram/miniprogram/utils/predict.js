// utils/predict.js — AI 世界杯预测引擎（Sigmoid 排名模型）
// 自包含，无循环依赖

// 球队基础数据（仅 predict 需要的字段，避免循环引用 data.js）
const TEAM_BASE = {
  MEX: { rank: 15, conf: 'CONCACAF', host: true },
  CZE: { rank: 41, conf: 'UEFA',     host: false },
  RSA: { rank: 60, conf: 'CAF',      host: false },
  KOR: { rank: 25, conf: 'AFC',      host: false },
  CAN: { rank: 30, conf: 'CONCACAF', host: true },
  BIH: { rank: 52, conf: 'UEFA',     host: false },
  QAT: { rank: 35, conf: 'AFC',      host: false },
  SUI: { rank: 14, conf: 'UEFA',     host: false },
  BRA: { rank: 6,  conf: 'CONMEBOL', host: false },
  MAR: { rank: 8,  conf: 'CAF',      host: false },
  HAI: { rank: 83, conf: 'CONCACAF', host: false },
  SCO: { rank: 47, conf: 'UEFA',     host: false },
  USA: { rank: 16, conf: 'CONCACAF', host: true },
  PAR: { rank: 64, conf: 'CONMEBOL', host: false },
  AUS: { rank: 24, conf: 'AFC',      host: false },
  TUR: { rank: 42, conf: 'UEFA',     host: false },
  GER: { rank: 10, conf: 'UEFA',     host: false },
  CUW: { rank: 81, conf: 'CONCACAF', host: false },
  CIV: { rank: 33, conf: 'CAF',      host: false },
  ECU: { rank: 28, conf: 'CONMEBOL', host: false },
  NED: { rank: 7,  conf: 'UEFA',     host: false },
  JPN: { rank: 17, conf: 'AFC',      host: false },
  SWE: { rank: 39, conf: 'UEFA',     host: false },
  TUN: { rank: 40, conf: 'CAF',      host: false },
  BEL: { rank: 9,  conf: 'UEFA',     host: false },
  EGY: { rank: 31, conf: 'CAF',      host: false },
  IRN: { rank: 22, conf: 'AFC',      host: false },
  NZL: { rank: 98, conf: 'OFC',      host: false },
  ESP: { rank: 3,  conf: 'UEFA',     host: false },
  CPV: { rank: 72, conf: 'CAF',      host: false },
  KSA: { rank: 53, conf: 'AFC',      host: false },
  URU: { rank: 13, conf: 'CONMEBOL', host: false },
  FRA: { rank: 1,  conf: 'UEFA',     host: false },
  SEN: { rank: 20, conf: 'CAF',      host: false },
  IRQ: { rank: 61, conf: 'AFC',      host: false },
  NOR: { rank: 44, conf: 'UEFA',     host: false },
  ARG: { rank: 2,  conf: 'CONMEBOL', host: false },
  ALG: { rank: 34, conf: 'CAF',      host: false },
  AUT: { rank: 26, conf: 'UEFA',     host: false },
  JOR: { rank: 65, conf: 'AFC',      host: false },
  POR: { rank: 5,  conf: 'UEFA',     host: false },
  COD: { rank: 58, conf: 'CAF',      host: false },
  UZB: { rank: 55, conf: 'AFC',      host: false },
  COL: { rank: 11, conf: 'CONMEBOL', host: false },
  ENG: { rank: 4,  conf: 'UEFA',     host: false },
  CRO: { rank: 12, conf: 'UEFA',     host: false },
  GHA: { rank: 63, conf: 'CAF',      host: false },
  PAN: { rank: 67, conf: 'CONCACAF', host: false }
};

function sigmoid(x) {
  return 1 / (1 + Math.exp(-x / 30));
}

function predict(h, a) {
  const ht = TEAM_BASE[h];
  const at = TEAM_BASE[a];
  if (!ht || !at) return { hwp: 33, dp: 34, awp: 33, ho: 3.0, ddo: 3.0, ao: 3.0, rec: 'draw' };

  const rd = at.rank - ht.rank;

  let hwp = sigmoid(rd) * 100;

  if (ht.host && !at.host) hwp += 5;
  if (!ht.host && at.host) hwp -= 5;

  const confScore = { UEFA: 3, CONMEBOL: 2.5, CAF: 1.5, AFC: 1, CONCACAF: 1, OFC: 0.5 };
  let cb = (confScore[ht.conf] || 0) - (confScore[at.conf] || 0);
  hwp += Math.max(-3, Math.min(3, cb));

  hwp += ((ht.rank <= 10 ? 2 : 0) - (at.rank <= 10 ? 2 : 0));

  hwp = Math.max(12, Math.min(88, hwp));

  let dp = Math.max(8, Math.min(35, 35 - Math.abs(rd) * 0.3));
  let awp = 100 - hwp - dp;

  if (awp < 4) { dp -= (4 - awp); awp = 4; }
  if (dp < 8) dp = 8;

  const t = hwp + dp + awp;
  hwp = Math.round(hwp / t * 100);
  dp = Math.round(dp / t * 100);
  awp = 100 - hwp - dp;
  if (awp < 0) { dp += awp; awp = 0; }

  const margin = 1.06;
  const ho = +(100 / hwp * margin).toFixed(2);
  const ddo = +(100 / dp * margin).toFixed(2);
  const ao = +(100 / awp * margin).toFixed(2);

  let rec = 'draw';
  if (awp > hwp && awp > dp) rec = 'away';
  else if (hwp > dp && hwp > awp) rec = 'home';

  return { hwp, dp, awp, ho, ddo, ao, rec };
}

module.exports = { predict };
