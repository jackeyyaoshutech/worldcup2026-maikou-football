// pages/groups/groups.js
const D = require('../../utils/data.js');

Page({
  data: {
    themeClass: 'theme-' + (wx.getStorageSync('wc2026_theme') || 'blue'),
    banners: D.CAROUSEL_DATA,
    groupList: []
  },

  onLoad() {
    this._curTheme = getApp().getTheme();
  },

  onShow() {
    const theme = getApp().getTheme();
    if (theme !== this._curTheme) {
      this._curTheme = theme;
      this.setData({ themeClass: 'theme-' + theme });
    }
    this.loadGroups();
  },

  loadGroups() {
    if (!wx.cloud) { this._fallbackGroups(); return; }
    const db = wx.cloud.database();
    db.collection('standings').get().then(res => {
      if (!res.data || res.data.length === 0) { this._fallbackGroups(); return; }
      const groups = 'ABCDEFGHIJKL';
      const list = groups.split('').map(g => {
        const rows = res.data.filter(r => r.group === g);
        rows.sort((a, b) => b.pts - a.pts || (b.gd || 0) - (a.gd || 0) || (b.gf || 0) - (a.gf || 0));
        return {
          g,
          standings: rows.map((s, i) => ({
            code: D.codeByName(s.team) || '', name: s.team, flag: s.flag || '',
            gp: s.gp || 0, w: s.w || 0, d: s.d || 0, l: s.l || 0,
            gf: s.gf || 0, ga: s.ga || 0,
            gd: ((s.gf || 0) - (s.ga || 0) >= 0 ? '+' : '') + ((s.gf || 0) - (s.ga || 0)),
            pts: s.pts || 0
          }))
        };
      });
      this.setData({ groupList: list });
    }).catch(() => { this._fallbackGroups(); });
  },

  _fallbackGroups() {
    const groups = 'ABCDEFGHIJKL';
    const list = groups.split('').map(g => {
      const st = D.calcStandings(g);
      return {
        g,
        standings: st.map(s => ({
          code: s.code, name: D.name(s.code), flag: D.flg(s.code),
          gp: s.gp, w: s.w, d: s.d, l: s.l,
          gf: s.gf, ga: s.ga,
          gd: (s.gf - s.ga >= 0 ? '+' : '') + (s.gf - s.ga),
          pts: s.pts
        }))
      };
    });
    this.setData({ groupList: list });
  },

  onOpenGroup(e) {
    const g = e.currentTarget.dataset.g;
    wx.navigateTo({ url: '/pages/group-detail/group-detail?g=' + g });
  },

  onOpenTeam(e) {
    const code = e.currentTarget.dataset.code;
    if (code) wx.navigateTo({ url: '/pages/team-detail/team-detail?t=' + code });
  },

  onBannerTap(e) {
    const newsId = e.currentTarget.dataset.id;
    if (newsId) {
      wx.navigateTo({ url: '/pages/news-detail/news-detail?id=' + newsId });
    }
  },

  onPullDownRefresh() {
    this.loadGroups();
    wx.stopPullDownRefresh();
  }
});
