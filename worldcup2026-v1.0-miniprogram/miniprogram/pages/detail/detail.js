// pages/detail/detail.js
const D = require('../../utils/data.js');
const app = getApp();

Page({
  data: {
    match: null
  },

  onLoad(options) {
    this.setData({ themeClass: 'theme-' + app.getTheme() });
    const idx = parseInt(options.idx);
    const m = D.MATCHES[idx];
    if (!m) {
      wx.showToast({ title: '比赛不存在', icon: 'none' });
      wx.navigateBack();
      return;
    }

    const fin = m.status === 'finished' && m.home_score != null;
    const locked = D.lk(idx);
    const pred = m.prediction || {};

    this.setData({
      match: {
        idx: idx,
        homeName: D.name(m.home),
        awayName: D.name(m.away),
        homeFlag: D.flg(m.home),
        awayFlag: D.flg(m.away),
        homeScore: m.home_score,
        awayScore: m.away_score,
        finished: fin,
        stageLabel: D.stageL(m.group),
        statusClass: D.scls(m.status),
        statusText: D.stxt(m.status),
        dateTime: D.bjDate(m) + ' ' + D.fmtH(m) + ' 北京时间',
        venue: D.VENUES[m.venue] || m.venue,
        venueRaw: D.VENUES[m.venue],
        locked: locked,
        hwp: pred.hwp || 0,
        dp: pred.dp || 0,
        awp: pred.awp || 0,
        ho: pred.ho || '-',
        ddo: pred.ddo || '-',
        ao: pred.ao || '-',
        recLabel: '⭐ ' + D.recL(pred.rec || 'home')
      }
    });
  },

  onPay() {
    wx.switchTab({ url: '/pages/my/my' });
    app.globalData.triggerPay = true;
  }
});
