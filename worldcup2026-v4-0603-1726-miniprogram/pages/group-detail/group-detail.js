// pages/group-detail/group-detail.js
const D = require('../../utils/data.js');

Page({
  data: {
    group: '', standings: [], teams: [], matches: []
  },

  onLoad(options) {
    this.setData({ themeClass: 'theme-' + getApp().getTheme() });
    const g = options.g;
    if (!g) { wx.navigateBack(); return; }
    this.setData({ group: g });
    this.loadData(g);
  },

  loadData(g) {
    // 积分榜
    const st = D.calcStandings(g);
    const standings = st.map(s => ({
      code: s.code, name: D.name(s.code), flag: D.flg(s.code),
      gp: s.gp, w: s.w, d: s.d, l: s.l,
      gf: s.gf, ga: s.ga, gd: s.gf - s.ga, pts: s.pts
    }));

    // 球队卡片（云端数据异步覆盖，初始只展示基础信息）
    const teams = st.map(s => {
      const tm = D.TEAMS[s.code] || {};
      const avgGF = s.gp > 0 ? (s.gf / s.gp).toFixed(1) : '-';
      const avgGA = s.gp > 0 ? (s.ga / s.gp).toFixed(1) : '-';
      const gdStr = s.gp > 0 ? (s.gd >= 0 ? '+' + s.gd : '' + s.gd) : '-';
      return {
        code: s.code, name: D.name(s.code), flag: D.flg(s.code),
        coach: '暂无数据',
        scorers: '',
        yellows: 0, reds: 0,
        injuries: '',
        avgGF, avgGA, gdStr,
        hasStats: s.gp > 0
      };
    });

    // 组内赛程
    const isPaid = getApp().getIsPaid();
    const matches = D.MATCHES.filter(m => m.group === g).map(m => {
      const fin = m.status === 'finished' && m.home_score != null;
      const locked = !m.is_free && !isPaid && m.idx > 2;
      const pred = locked ? {} : (m.prediction || {});
      return {
        idx: m.idx, date: D.bjDate(m), time: D.fmtH(m),
        homeName: D.name(m.home), awayName: D.name(m.away),
        homeFlag: D.flg(m.home), awayFlag: D.flg(m.away),
        homeScore: m.home_score, awayScore: m.away_score, finished: fin,
        venue: D.VENUES[m.venue] || m.venue,
        locked: locked,
        hwp: pred.hwp || 0, dp: pred.dp || 0, awp: pred.awp || 0,
        recLabel: pred.rec ? D.recL(pred.rec) : '-'
      };
    });

    this.setData({ standings, teams, matches });

    // 异步加载云端数据：教练/射手/纪律/伤病
    this._loadTeamExtras();
  },

  onOpenTeam(e) {
    const t = e.currentTarget.dataset.t;
    wx.navigateTo({ url: '/pages/team-detail/team-detail?t=' + t });
  },

  onOpenMatch(e) {
    const idx = e.currentTarget.dataset.idx;
    wx.navigateTo({ url: '/pages/detail/detail?idx=' + idx });
  },

  onPay() {
    wx.switchTab({ url: '/pages/my/my' });
    getApp().globalData.triggerPay = true;
  },

  _loadTeamExtras() {
    if (!wx.cloud) return;
    try {
      const D = require('../../utils/data.js');
      const db = wx.cloud.database();
      const names = this.data.teams.map(t => D.name(t.code));
      if (names.length === 0) return;
      // 分页查询 teams 集合获取完整数据（突破 20 条限制）
      const orCond = db.command.or(names.map(n => ({ name: n })));
      const fetchTeams = async () => {
        const map = {};
        let skip = 0;
        while (true) {
          const batch = await db.collection('teams').where(orCond).skip(skip).limit(100).get();
          batch.data.forEach(t => { map[t.name] = t; });
          if (batch.data.length < 100) break;
          skip += 100;
        }
        return map;
      };
      fetchTeams().then(map => {
        if (Object.keys(map).length === 0) return;
        const teams = this.data.teams.map(t => {
          const cloud = map[D.name(t.code)];
          if (!cloud) return t;
          return {
            ...t,
            coach: cloud.coach || t.coach,
            scorers: cloud.scorers ? cloud.scorers.split(' ').slice(0, 3).join(' ') : '',
            yellows: cloud.yellows != null ? cloud.yellows : t.yellows,
            reds: cloud.reds != null ? cloud.reds : t.reds,
            injuries: (cloud.injuries && cloud.injuries !== '无重大伤情') ? cloud.injuries : ''
          };
        });
        this.setData({ teams });
      }).catch(() => {});
    } catch (e) {
      console.warn('[group-detail] _loadTeamExtras failed:', e.message);
    }
  }
});
