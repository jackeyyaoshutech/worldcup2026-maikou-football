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
      gf: s.gf, ga: s.ga, pts: s.pts
    }));

    // 球队卡片
    const teams = st.map(s => ({
      code: s.code, name: D.name(s.code), flag: D.flg(s.code),
      scorers: (D.TEAMS[s.code] && D.TEAMS[s.code].scorers) ? D.TEAMS[s.code].scorers.split(' ').slice(0, 2).join(' ') + ' …' : '待更新'
    }));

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
  },

  onOpenTeam(e) {
    const t = e.currentTarget.dataset.t;
    wx.showToast({ title: D.name(t) + ' 详情即将上线', icon: 'none' });
  },

  onOpenMatch(e) {
    const idx = e.currentTarget.dataset.idx;
    wx.navigateTo({ url: '/pages/detail/detail?idx=' + idx });
  },

  onPay() {
    wx.switchTab({ url: '/pages/my/my' });
    getApp().globalData.triggerPay = true;
  }
});
