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
    const paidLock = D.lk(idx);
    // 检查是否已过开赛时间
    const now = new Date();
    const kickoffDate = new Date(m.date + 'T' + D.fmtH(m) + ':00+08:00');
    const kickoffLocked = now >= kickoffDate;
    const locked = paidLock || kickoffLocked;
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
        lockReason: kickoffLocked ? '比赛已开始' : (paidLock ? '付费解锁' : ''),
        kickoffLocked: kickoffLocked,
        paidLock: paidLock,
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
    // 先按 match_id 查，fallback 按队名组合查
    db.collection('matches').where({ match_id: matchId }).limit(1).get().then(res => {
      if (res.data && res.data.length > 0) return res.data[0];
      return db.collection('matches').where({
        home_team: m.homeName, away_team: m.awayName
      }).limit(1).get().then(r2 => r2.data && r2.data[0] ? r2.data[0] : null);
    }).then(cm => {
      if (!cm) return;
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
    const m = this.data.match;
    if (m.locked) {
      wx.showToast({ title: m.lockReason || '已锁定', icon: 'none' });
      return;
    }
    const pred = e.currentTarget.dataset.pred;
    app.setPred(m.idx, pred);
    this.setData({ myPred: pred, myPredLabel: D.recL(pred) });
    wx.showToast({ title: '预测成功', icon: 'success', duration: 1500 });
    if (wx.cloud) {
      const matchData = D.MATCHES[m.idx];
      // 使用标准化 match_id: FIX_{homeCode}_{awayCode}_{group}
      const stdMid = 'FIX_' + matchData.home + '_' + matchData.away + '_' + matchData.group;
      wx.cloud.callFunction({
        name: 'savePrediction',
        data: {
          match_id: stdMid,
          prediction: pred,
          match_idx: m.idx,
          home_code: matchData.home,
          away_code: matchData.away,
          group: matchData.group
        }
      }).catch(() => {});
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
