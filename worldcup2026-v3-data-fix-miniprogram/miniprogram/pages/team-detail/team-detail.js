// pages/team-detail/team-detail.js
const D = require('../../utils/data.js');

Page({
  data: {
    code: '', name: '', flag: '', rank: '', conf: '', confCN: '', group: '',
    scorers: '', scorerList: [], scorerList2: [], coach: '',
    squadGK: [], squadDEF: [], squadMID: [], squadFWD: [],
    yellows: 0, reds: 0, injuries: '', hasDiscipline: false,
    standing: null, matches: [], avgGF: '-', avgGA: '-', gd: 0
  },

  onLoad(options) {
    this.setData({ themeClass: 'theme-' + getApp().getTheme() });
    const code = options.t;
    if (!code || !D.TEAMS[code]) { wx.navigateBack(); return; }

    const tm = D.TEAMS[code];
    this.setData({
      code, name: tm.name, flag: D.flg(code),
      rank: tm.rank, conf: tm.conf, confCN: D.confName(tm.conf),
      coach: tm.coach || '暂无数据',
      // 静态阵容兜底，云函数数据到达后覆盖
      squadGK: (tm.squad_gk || '').split(' ').filter(Boolean),
      squadDEF: (tm.squad_def || '').split(' ').filter(Boolean),
      squadMID: (tm.squad_mid || '').split(' ').filter(Boolean),
      squadFWD: (tm.squad_fwd || '').split(' ').filter(Boolean),
      // 静态纪律和射手兜底
      yellows: tm.yellows || 0,
      reds: tm.reds || 0,
      scorers: tm.scorers || '',
      scorerList: (tm.scorers || '').split(' ').filter(Boolean),
      injuries: (tm.injuries && tm.injuries !== '无重大伤情') ? tm.injuries : '',
      hasDiscipline: (tm.yellows > 0 || tm.reds > 0)
    });

    this.loadGroup(code);
    this.loadMatches(code);

    // 异步尝试云函数获取更新数据（覆盖静态数据）
    this.fetchRealTimeData(code, tm);
  },

  fetchRealTimeData(code, tm) {
    if (!wx.cloud) return;
    wx.cloud.callFunction({
      name: 'getTeamDetail',
      data: { name: tm.name }
    }).then(res => {
      if (res.result && res.result.code === 0) {
        const d = res.result.data;
        // 教练
        if (d.coach) this.setData({ coach: d.coach });
        // 射手
        if (d.scorerList && d.scorerList.length > 0) {
          this.setData({ scorers: d.scorers, scorerList: d.scorerList });
        }
        // 阵容
        if (d.squad_gk) {
          this.setData({
            squadGK: d.squad_gk.split(' ').filter(Boolean),
            squadDEF: d.squad_def.split(' ').filter(Boolean),
            squadMID: d.squad_mid.split(' ').filter(Boolean),
            squadFWD: d.squad_fwd.split(' ').filter(Boolean)
          });
        }
        // 纪律
        const hasDiscipline = (d.yellows > 0) || (d.reds > 0);
        this.setData({
          yellows: d.yellows || 0,
          reds: d.reds || 0,
          injuries: d.injuries || '',
          hasDiscipline: hasDiscipline
        });
      }
    }).catch(() => {});
  },

  loadGroup(code) {
    const groups = 'ABCDEFGHIJKL';
    for (const g of groups) {
      const st = D.calcStandings(g);
      if (st.some(s => s.code === code)) {
        const row = st.find(s => s.code === code);
        this.setData({
          group: g,
          standing: { rank: st.indexOf(row) + 1, gp: row.gp, w: row.w, d: row.d, l: row.l, gf: row.gf, ga: row.ga, gd: (row.gf||0)-(row.ga||0), pts: row.pts }
        });
        this._updateStats();
        return;
      }
    }
  },

  loadMatches(code) {
    const isPaid = getApp().getIsPaid();
    const matches = D.MATCHES
      .filter(m => m.home === code || m.away === code)
      .map(m => {
        const fin = m.status === 'finished' && m.home_score != null;
        const locked = !m.is_free && !isPaid && m.idx > 2;
        const pred = locked ? {} : (m.prediction || {});
        return {
          idx: m.idx, date: D.bjDate(m), time: D.fmtH(m),
          homeName: D.name(m.home), awayName: D.name(m.away),
          homeFlag: D.flg(m.home), awayFlag: D.flg(m.away),
          homeScore: m.home_score, awayScore: m.away_score,
          finished: fin, locked, code,
          hwp: pred.hwp, dp: pred.dp, awp: pred.awp,
          recLabel: pred.rec ? D.recL(pred.rec) : '-'
        };
      });
    this.setData({ matches });
  },

  onOpenMatch(e) {
    wx.navigateTo({ url: '/pages/detail/detail?idx=' + e.currentTarget.dataset.idx });
  },

  onPay() {
    wx.switchTab({ url: '/pages/my/my' });
    getApp().globalData.triggerPay = true;
  },

  loadFromCloud(code, tm) {
    if (!wx.cloud) {
      // 无云环境回退：基础阵容/纪律不显示模拟数据
      this._applyFallback(tm);
      return;
    }
    const db = wx.cloud.database();
    db.collection('teams').where({ name: tm.name }).get().then(res => {
      if (res.data.length > 0) {
        const t = res.data[0];
        // 战绩
        this.setData({
          standing: { rank: this.data.standing?.rank || '-', gp: t.gp || 0, w: t.w || 0, d: t.d || 0, l: t.l || 0, gf: t.gf || 0, ga: t.ga || 0, gd: (t.gf||0)-(t.ga||0), pts: t.pts || 0 }
        });
        this._updateStats();

        // 纪律与伤病 — 仅同步有实际数值的数据
        const yellows = t.yellows || 0;
        const reds = t.reds || 0;
        const injuries = t.injuries || '';
        const hasDiscipline = yellows > 0 || reds > 0 || (injuries && injuries !== '无重大伤情');

        // 射手 — 云数据优先，无则留空（非模拟）
        if (t.scorers) {
          this.setData({ scorers: t.scorers, scorerList: t.scorers.split(' ').filter(Boolean) });
        }

        // 阵容 — 按位置分类
        if (t.squad_gk) {
          this.setData({
            squadGK: (t.squad_gk || '').split(' ').filter(Boolean),
            squadDEF: (t.squad_def || '').split(' ').filter(Boolean),
            squadMID: (t.squad_mid || '').split(' ').filter(Boolean),
            squadFWD: (t.squad_fwd || '').split(' ').filter(Boolean)
          });
        }

        this.setData({ yellows, reds, injuries, hasDiscipline });
      } else {
        this._applyFallback(tm);
      }
    }).catch(() => {
      this._applyFallback(tm);
    });
  },

  /* 计算场均统计 */
  _updateStats() {
    const s = this.data.standing;
    if (!s || s.gp === 0) return;
    const avgGF = (s.gf / s.gp).toFixed(1);
    const avgGA = (s.ga / s.gp).toFixed(1);
    this.setData({ avgGF, avgGA, gd: s.gd });
  },

  /* 无云数据的回退：阵容可从静态种子拉取（球员名单），但射手/纪律/伤病不展示模拟数据 */
  _applyFallback(tm) {
    // 射手：仅云端数据，无则不展示模拟数据
    // 阵容：静态种子可用于参考展示
    if (tm.squad_gk) {
      this.setData({
        squadGK: tm.squad_gk.split(' ').filter(Boolean),
        squadDEF: (tm.squad_def || '').split(' ').filter(Boolean),
        squadMID: (tm.squad_mid || '').split(' ').filter(Boolean),
        squadFWD: (tm.squad_fwd || '').split(' ').filter(Boolean)
      });
    }
    this.setData({ yellows: 0, reds: 0, injuries: '', hasDiscipline: false, scorerList: [] });
  }
});
