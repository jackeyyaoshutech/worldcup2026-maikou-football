// pages/groups/groups.js
const D = require('../../utils/data.js');

Page({
  data: {
    banners: D.CAROUSEL_DATA,
    groupList: []
  },

  onShow() {
    this.setData({ themeClass: 'theme-' + getApp().getTheme() });
    this.loadGroups();
  },

  loadGroups() {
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
  }
});
