// getAdminDetails — 后台管理详情查询
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

// 根据 openid 批量读取用户昵称
async function userMap(openids) {
  const uniq = [...new Set(openids.filter(Boolean))];
  if (uniq.length === 0) return {};
  const map = {};
  // 分批查询
  for (let i = 0; i < uniq.length; i += 100) {
    const batch = await db.collection('users')
      .where({ _openid: _.in(uniq.slice(i, i + 100)) })
      .field({ _openid: true, nickname: true, email: true, phone: true })
      .get();
    batch.data.forEach(u => { map[u._openid] = u; });
  }
  return map;
}

exports.main = async (event) => {
  const { type } = event;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  try {
    switch (type) {
      case 'users': {
        const res = await db.collection('users').orderBy('created_at', 'desc').limit(100).get();
        return {
          code: 0,
          data: res.data.map((u, i) => ({
            idx: i,
            label: u.nickname || '未设置',
            desc: [u.email, u.phone].filter(Boolean).join(' ') || u._openid?.slice(-8) || '',
            value: u.is_paid ? '已付费' : '未付费'
          }))
        };
      }

      case 'paid': {
        const res = await db.collection('users').where({ is_paid: true }).orderBy('created_at', 'desc').limit(100).get();
        return {
          code: 0,
          data: res.data.map((u, i) => ({
            idx: i,
            label: u.nickname || '未设置',
            desc: u.email || u.phone || '',
            value: '¥6.90'
          }))
        };
      }

      case 'preds': {
        const count = (await db.collection('user_predictions').count()).total;
        const res = await db.collection('user_predictions').orderBy('created_at', 'desc').limit(80).get();
        const openids = res.data.map(p => p._openid);
        const umap = await userMap(openids);
        return {
          code: 0,
          data: [
            { idx: 0, label: '总预测数', desc: '', value: count + ' 条' },
            ...res.data.map((p, i) => ({
              idx: i + 1,
              label: (umap[p._openid]?.nickname) || p._openid?.slice(-6) || '-',
              desc: '#' + (p.match_id || ''),
              value: { home: '主胜', away: '客胜', draw: '平局' }[p.prediction] || p.prediction || '-'
            }))
          ]
        };
      }

      case 'todayUsers': {
        const res = await db.collection('users').where({ created_at: _.gte(today) }).get();
        return {
          code: 0,
          data: res.data.map((u, i) => ({
            idx: i,
            label: u.nickname || '未设置',
            desc: u.created_at ? new Date(u.created_at).toLocaleTimeString('zh-CN', { hour12: false }) : '',
            value: u.is_paid ? '已付费' : '未付费'
          }))
        };
      }

      case 'todayPreds': {
        const res = await db.collection('user_predictions').where({ created_at: _.gte(today) }).limit(80).get();
        const openids = res.data.map(p => p._openid);
        const umap = await userMap(openids);
        return {
          code: 0,
          data: res.data.map((p, i) => ({
            idx: i,
            label: (umap[p._openid]?.nickname) || p._openid?.slice(-6) || '-',
            desc: '#' + (p.match_id || ''),
            value: { home: '主胜', away: '客胜', draw: '平局' }[p.prediction] || p.prediction || '-'
          }))
        };
      }

      case 'matches': {
        const all = await db.collection('matches').get();
        const fin = all.data.filter(m => m.status === 'finished');
        return {
          code: 0,
          data: [
            { idx: 0, label: '总比赛数', desc: '', value: all.data.length + ' 场' },
            { idx: 1, label: '已完赛', desc: '', value: fin.length + ' 场' },
            { idx: 2, label: '即将/进行中', desc: '', value: (all.data.length - fin.length) + ' 场' },
            ...fin.slice(0, 40).map((m, i) => ({
              idx: i + 3,
              label: (m.home_name || m.home || '?') + ' vs ' + (m.away_name || m.away || '?'),
              desc: '#' + (m.match_id || ''),
              value: (m.home_score ?? '-') + ':' + (m.away_score ?? '-')
            }))
          ]
        };
      }

      default:
        return { code: -1, message: '未知类型' };
    }
  } catch (err) {
    console.error('getAdminDetails error:', err);
    return { code: -1, message: err.message };
  }
};
