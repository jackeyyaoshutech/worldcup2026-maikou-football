// pages/team-detail/team-detail.js
const D = require('../../utils/data.js');
const PM = require('../../utils/player-names.js');

Page({
  data: {
    code: '', name: '', flag: '', rank: '', conf: '', confCN: '', group: '',
    scorers: '', scorerList: [], scorerList2: [], coach: '',
    squadGK: [], squadDEF: [], squadMID: [], squadFWD: [],
    yellows: 0, reds: 0, injuries: '', injuryList: [], suspensions: '', suspensionList: [], hasDiscipline: false,
    standing: null, matches: [], avgGF: '-', avgGA: '-', gd: 0
  },

  // 翻译并拆分英文阵容字符串为中文数组
  _translateSquad(d) {
    return {
      squadGK: PM.trSquad(d.squad_gk).split(' ').filter(Boolean),
      squadDEF: PM.trSquad(d.squad_def).split(' ').filter(Boolean),
      squadMID: PM.trSquad(d.squad_mid).split(' ').filter(Boolean),
      squadFWD: PM.trSquad(d.squad_fwd).split(' ').filter(Boolean)
    };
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
      // 已公布名单作为初始展示（翻译为中文），云端数据到后覆盖
      ...this._translateSquad({
        squad_gk: tm.squad_gk || '',
        squad_def: tm.squad_def || '',
        squad_mid: tm.squad_mid || '',
        squad_fwd: tm.squad_fwd || ''
      }),
      yellows: 0, reds: 0,
      scorers: '', scorerList: [],
      injuries: '', hasDiscipline: false
    });

    this.loadGroup(code);
    this.loadMatches(code);

    // 直接从云端 teams 集合读取完整阵容（绕过云函数调用链）
    this._loadFromCloud(code, tm);

    // 异步尝试云函数获取实时数据（射手/红黄牌等）
    this.fetchRealTimeData(code, tm);
  },

    _loadFromCloud(code, tm) {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    db.collection('teams').where({ name: tm.name }).limit(1).get().then(res => {
      if (!res.data || res.data.length === 0) return;
      const t = res.data[0];
      const updates = {};
      if (t.coach && (!tm.coach || tm.coach === '空')) updates.coach = t.coach;
      if (t.squad_gk) Object.assign(updates, this._translateSquad(t));
      if (t.yellows > 0 || t.reds > 0) {
        updates.yellows = t.yellows;
        updates.reds = t.reds;
        updates.hasDiscipline = true;
      }
      if (Object.keys(updates).length > 0) this.setData(updates);
    }).catch(() => {});
  },

  fetchRealTimeData(code, tm) {
    if (!wx.cloud) return;
    // 先调 getTeamDetail 获取 API 数据（免费版无红黄牌）
    wx.cloud.callFunction({
      name: 'getTeamDetail',
      data: { name: tm.name }
    }).then(res => {
      if (res.result && res.result.code === 0) {
        const d = res.result.data;
        if (d.coach) this.setData({ coach: d.coach });
        if (d.scorerList && d.scorerList.length > 0) {
          this.setData({ scorers: d.scorers, scorerList: d.scorerList });
        }
        if (d.squad_gk) {
          this.setData(this._translateSquad(d));
        }
        if (d.injuries) this.setData({ injuries: d.injuries });
        if (d.injuryList && d.injuryList.length > 0) {
          this.setData({ injuryList: d.injuryList, hasDiscipline: true });
        }
        if (d.suspensionList && d.suspensionList.length > 0) {
          this.setData({ suspensionList: d.suspensionList, hasDiscipline: true });
        }
        // API 只返回非零红黄牌时才覆盖（免费版始终为 0）
        if (d.yellows > 0 || d.reds > 0) {
          this.setData({ yellows: d.yellows, reds: d.reds, hasDiscipline: true });
        }
      }
      // 兜底：从 teams 集合读取 syncMatchData 写入的完整数据（含红黄牌+进球统计）
      this._patchFromCloudCache(tm);
    }).catch(() => { this._patchFromCloudCache(tm); });
  },

  _patchFromCloudCache(tm) {
    if (!wx.cloud) return;
    const db = wx.cloud.database();
    db.collection('teams').where({ name: tm.name }).limit(1).get().then(res => {
      if (!res.data || res.data.length === 0) return;
      const doc = res.data[0];
      const d = doc.data || doc;  // syncTeamSquads 写入时包在 data 字段里
      const updates = {};
      // 只覆盖 API 没有的数据（红黄牌/射手/教练，以非空为准）
      if (d.yellows > 0 || d.reds > 0) {
        updates.yellows = d.yellows;
        updates.reds = d.reds;
        updates.hasDiscipline = true;
      }
      if (d.scorers && !this.data.scorerList.length) {
        updates.scorers = d.scorers;
        updates.scorerList = d.scorers.split(' ').filter(Boolean);
      }
      if (d.coach && this.data.coach === '暂无数据') {
        updates.coach = d.coach;
      }
      if (d.squad_gk) {
        Object.assign(updates, this._translateSquad(d));
      }
      if (Object.keys(updates).length > 0) this.setData(updates);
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

        // 阵容 — 按位置分类（翻译为中文）
        if (t.squad_gk) {
          this.setData(this._translateSquad({
            squad_gk: t.squad_gk || '',
            squad_def: t.squad_def || '',
            squad_mid: t.squad_mid || '',
            squad_fwd: t.squad_fwd || ''
          }));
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
    // 阵容：静态种子可用于参考展示（翻译为中文）
    if (tm.squad_gk) {
      this.setData(this._translateSquad({
        squad_gk: tm.squad_gk,
        squad_def: tm.squad_def || '',
        squad_mid: tm.squad_mid || '',
        squad_fwd: tm.squad_fwd || ''
      }));
    }
    this.setData({ yellows: 0, reds: 0, injuries: '', hasDiscipline: false, scorerList: [] });
  }
});
