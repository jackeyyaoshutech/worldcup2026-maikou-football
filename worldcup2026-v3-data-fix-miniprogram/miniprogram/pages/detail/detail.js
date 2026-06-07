// pages/detail/detail.js
const D = require('../../utils/data.js');
const app = getApp();

Page({
  data: {
    match: null, loaded: false, myPred: '', myPredLabel: ''
  },

  onLoad(options) {
    this.setData({ themeClass: 'theme-' + app.getTheme() });
    const idx = parseInt(options.idx);
    const m = D.MATCHES[idx];
    if (!m) { wx.showToast({ title: '比赛不存在', icon: 'none' }); wx.navigateBack(); return; }

    const preds = app.getPreds();
    const up = preds[idx] || '';

    const fin = m.status === 'finished' && m.home_score != null;
    const locked = D.lk(idx);
    const pred = m.prediction || {};

    this.setData({
      match: {
        idx: idx,
        homeCode: m.home, awayCode: m.away, group: m.group,
        homeName: D.name(m.home), awayName: D.name(m.away),
        homeFlag: D.flg(m.home), awayFlag: D.flg(m.away),
        homeScore: m.home_score, awayScore: m.away_score,
        finished: fin,
        stageLabel: D.stageL(m.group),
        statusClass: D.scls(m.status), statusText: D.stxt(m.status),
        dateTime: D.bjDate(m) + ' ' + D.fmtH(m) + ' 北京时间',
        venue: D.VENUES[m.venue] || m.venue,
        locked: locked,
        hwp: pred.hwp || 0, dp: pred.dp || 0, awp: pred.awp || 0,
        ho: pred.ho || '-', ddo: pred.ddo || '-', ao: pred.ao || '-',
        recLabel: '⭐ ' + D.recL(pred.rec || 'home')
      },
      loaded: true,
      myPred: up,
      myPredLabel: up ? D.recL(up) : ''
    });

    if (wx.cloud) this._patchFromCloud();
  },

  _patchFromCloud() {
    const db = wx.cloud.database();
    const m = this.data.match;
    // 用统一 match_id 匹配: FIX_<三字代码>_<三字代码>_<小组>
    const matchId = 'FIX_' + m.homeCode + '_' + m.awayCode + '_' + m.group;
    db.collection('matches').where(_.or([
      { match_id: matchId },
      { home_team: m.homeName, away_team: m.awayName }
    ])).limit(5).get().then(res => {
      if (!res.data || res.data.length === 0) return;
      const cm = res.data[0];
      const fin = cm.status === 'finished' && cm.home_score != null;
      this.setData({
        'match.homeScore': cm.home_score != null ? cm.home_score : m.homeScore,
        'match.awayScore': cm.away_score != null ? cm.away_score : m.awayScore,
        'match.finished': fin,
        'match.statusClass': D.scls(cm.status),
        'match.statusText': D.stxt(cm.status)
      });
    }).catch(() => {});
  },

  onPred(e) {
    if (this.data.match.locked) { wx.showToast({ title: '已锁定', icon: 'none' }); return; }
    const pred = e.currentTarget.dataset.pred;
    const idx = this.data.match.idx;
    app.setPred(idx, pred);
    this.setData({ myPred: pred, myPredLabel: D.recL(pred) });
    wx.showToast({ title: '预测成功', icon: 'success', duration: 1500 });
    if (wx.cloud) {
      const m = D.MATCHES[idx];
      const matchId = m ? (m.group + '-' + m.home + '-' + m.away) : 'M_' + idx;
      wx.cloud.callFunction({ name: 'savePrediction', data: { match_id: matchId, prediction: pred } }).catch(() => {});
    }
  },

  onOpenTeam(e) {
    const code = e.currentTarget.dataset.code;
    if (code) wx.navigateTo({ url: '/pages/team-detail/team-detail?t=' + code });
  },

  onPay() {
    wx.switchTab({ url: '/pages/my/my' });
    app.globalData.triggerPay = true;
  }
});
