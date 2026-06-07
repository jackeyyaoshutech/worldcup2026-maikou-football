// pages/schedule/schedule.js
const D = require('../../utils/data.js');
const app = getApp();

Page({
  data: {
    themeClass: 'theme-' + (wx.getStorageSync('wc2026_theme') || 'blue'),
    filter: 'all', searchText: '',
    groupKeys: 'ABCDEFGHIJKL'.split(''),
    scheduleList: [],
    ko32: [], ko16: [], koQf: [], koSf: [], koFinal: []
  },

  onLoad() {
    this._curTheme = app.getTheme();
  },

  onShow() {
    const theme = app.getTheme();
    // 只在主题变化时才更新，避免每次切 tab 都 setData
    if (theme !== this._curTheme) {
      this._curTheme = theme;
      this.setData({ themeClass: 'theme-' + theme });
    }
    // 动态设置 placeholder 颜色，跟随主题
    if (theme === 'blue') {
      this.setData({ placeholderStyle: 'color: #4a5a78' });
    } else if (theme === 'red') {
      this.setData({ placeholderStyle: 'color: #c0392b; opacity: 0.45' });
    } else if (theme === 'green') {
      this.setData({ placeholderStyle: 'color: #1e8449; opacity: 0.45' });
    }
    const savedFilter = app.globalData.scheduleFilter;
    if (savedFilter) {
      this.setData({ filter: savedFilter });
      app.globalData.scheduleFilter = null;
    }
    this.loadSchedule();
    this.buildKnockout();
  },

  onFilter(e) {
    const f = e.currentTarget.dataset.filter;
    this.setData({ filter: f });
    this.loadSchedule();
  },

  onSearch(e) {
    this.setData({ searchText: e.detail.value });
    this.loadSchedule();
  },

  onClearSearch() {
    this.setData({ searchText: '' });
    this.loadSchedule();
  },

  loadSchedule() {
    const preds = app.getPreds();
    const isPaid = app.getIsPaid();
    const filter = this.data.filter;

    let list = D.MATCHES;
    if (filter !== 'all') {
      list = list.filter(m => m.group === filter);
    }

    // 搜索过滤：按中文队名
    const q = this.data.searchText.trim();
    if (q) {
      list = list.filter(m => {
        const hn = D.name(m.home);
        const an = D.name(m.away);
        return hn.includes(q) || an.includes(q);
      });
    }

    // 按日期分组
    const grps = {};
    list.forEach(m => {
      const d = D.bjDate(m);
      if (!grps[d]) grps[d] = [];
      grps[d].push(m);
    });

    const scheduleList = Object.keys(grps).sort().map(d => {
      return {
        date: d,
        matches: grps[d].map(m => {
          const fin = m.status === 'finished' && m.home_score != null;
          const started = m.status !== 'upcoming' || m.home_score != null;
          const locked = D.lk(m.idx);
          const pred = m.prediction || {};
          const up = preds[m.idx];
          let myResult = '';
          if (fin && up) {
            const ok = (up === 'home' && m.home_score > m.away_score) ||
                       (up === 'draw' && m.home_score === m.away_score) ||
                       (up === 'away' && m.away_score > m.home_score);
            myResult = ok ? 'correct' : 'wrong';
          }
          return {
            idx: m.idx,
            homeCode: m.home, awayCode: m.away,
            homeName: D.name(m.home), awayName: D.name(m.away),
            homeFlag: D.flg(m.home), awayFlag: D.flg(m.away),
            homeScore: m.home_score, awayScore: m.away_score,
            finished: fin, started: started,
            stageLabel: D.stageL(m.group),
            statusClass: D.scls(m.status),
            statusText: D.stxt(m.status),
            time: D.fmtH(m),
            venue: D.VENUES[m.venue] || m.venue,
            locked: locked,
            hwp: pred.hwp || 0, dp: pred.dp || 0, awp: pred.awp || 0,
            ho: pred.ho || '-', ddo: pred.ddo || '-', ao: pred.ao || '-',
            myPred: up || '', myPredLabel: up ? D.recL(up) : '',
            myResult: myResult
          };
        })
      };
    });

    this.setData({ scheduleList });
    if (wx.cloud) this._patchFromCloud();
  },

  _patchFromCloud() {
    const db = wx.cloud.database();
    // 分批读取所有云端比赛，突破 20 条限制
    const cloudMap = {};
    const fetchPage = () => db.collection('matches').limit(100).get();
    fetchPage().then(res => {
      if (!res.data || res.data.length === 0) return;
      // 同时用 match_id 和 队名组合建索引
      res.data.forEach(cm => {
        const key1 = (cm.home_team || '') + '|' + (cm.away_team || '');
        const key2 = (cm.away_team || '') + '|' + (cm.home_team || '');
        cloudMap[key1] = cm; cloudMap[key2] = cm;
        if (cm.match_id) cloudMap[cm.match_id] = cm;
      });
      const scheduleList = this.data.scheduleList.map(day => ({
        date: day.date,
        matches: day.matches.map(m => {
          // 优先用三字码拼 key 匹配（云端 home_team/away_team 存的是三字码）
          const key1 = m.home + '|' + m.away;
          const key2 = m.away + '|' + m.home;
          const cm = cloudMap[key1] || cloudMap[key2] || (cloudMap[m.home + '|' + m.away]) || (cloudMap[m.away + '|' + m.home]);
          if (!cm) return m;
          const fin = cm.status === 'finished' && cm.home_score != null;
          return { ...m, homeScore: cm.home_score != null ? cm.home_score : m.homeScore, awayScore: cm.away_score != null ? cm.away_score : m.awayScore, finished: fin, statusClass: D.scls(cm.status), statusText: D.stxt(cm.status) };
        })
      }));
      this.setData({ scheduleList });
    }).catch(() => {});
  },

  buildKnockout() {
    const mk = (d, h, a, v) => ({ date: d, home: h, away: a, venue: D.VENUES[v] || v });

    this.setData({
      ko32: [
        mk('6/28', 'A2', 'B2', 'la'),
        mk('6/29', 'E1', '最佳第3', 'boston'),
        mk('6/29', 'F1', 'C2', 'monterrey'),
        mk('6/29', 'C1', 'F2', 'houston'),
        mk('6/30', 'I1', '最佳第3', 'ny'),
        mk('6/30', 'E2', 'I2', 'dallas'),
        mk('6/30', 'A1', '最佳第3', 'azteca'),
        mk('7/1', 'L1', '最佳第3', 'atlanta'),
        mk('7/1', 'D1', '最佳第3', 'sf'),
        mk('7/1', 'G1', '最佳第3', 'seattle'),
        mk('7/2', 'K2', 'L2', 'toronto'),
        mk('7/2', 'H1', 'J2', 'la'),
        mk('7/2', 'B1', '最佳第3', 'vancouver'),
        mk('7/3', 'J1', 'H2', 'miami'),
        mk('7/3', 'K1', '最佳第3', 'kc'),
        mk('7/3', 'D2', 'G2', 'dallas')
      ],
      ko16: [
        mk('7/4', 'W74', 'W77', 'philly'),
        mk('7/4', 'W73', 'W75', 'houston'),
        mk('7/5', 'W76', 'W78', 'ny'),
        mk('7/5', 'W79', 'W80', 'azteca'),
        mk('7/6', 'W83', 'W84', 'dallas'),
        mk('7/6', 'W81', 'W82', 'seattle'),
        mk('7/7', 'W86', 'W88', 'atlanta'),
        mk('7/7', 'W85', 'W87', 'vancouver')
      ],
      koQf: [
        mk('7/9', 'W89', 'W90', 'boston'),
        mk('7/10', 'W93', 'W94', 'la'),
        mk('7/11', 'W91', 'W92', 'miami'),
        mk('7/11', 'W95', 'W96', 'kc')
      ],
      koSf: [
        mk('7/14', 'W97', 'W98', 'dallas'),
        mk('7/15', 'W99', 'W100', 'atlanta')
      ],
      koFinal: [
        mk('7/18', 'W101-L', 'W102-L', 'miami'),
        mk('7/19', 'W101-W', 'W102-W', 'ny')
      ]
    });
  },

  onPred(e) {
    const idx = parseInt(e.currentTarget.dataset.idx);
    const pred = e.currentTarget.dataset.pred;
    const match = D.MATCHES[idx];
    if (!match) return;
    // 锁定：比赛已开始或已结束不可预测
    if (match.status !== 'upcoming') {
      wx.showToast({ title: '比赛已开始，无法预测', icon: 'none' });
      return;
    }
    app.setPred(idx, pred);
    this.loadSchedule();
    wx.showToast({ title: '预测成功', icon: 'success', duration: 1500 });

    // 同步到云数据库
    if (wx.cloud) {
      const match = D.MATCHES[idx];
      const stdMid = 'FIX_' + match.home + '_' + match.away + '_' + match.group;
      wx.cloud.callFunction({
        name: 'savePrediction',
        data: {
          match_id: stdMid,
          prediction: pred,
          match_idx: idx,
          home_code: match.home,
          away_code: match.away,
          group: match.group
        }
      }).catch(() => {});
    }
  },

  onOpenDetail(e) {
    const idx = parseInt(e.currentTarget.dataset.idx);
    wx.navigateTo({ url: '/pages/detail/detail?idx=' + idx });
  },

  onOpenTeam(e) {
    const code = e.currentTarget.dataset.code;
    if (code) wx.navigateTo({ url: '/pages/team-detail/team-detail?t=' + code });
  },

  onPay() {
    // 跳转到"我的"页触发支付
    wx.switchTab({ url: '/pages/my/my' });
    // 设置标记让 my 页自动弹出支付
    app.globalData.triggerPay = true;
  },

  onPullDownRefresh() {
    this.loadSchedule(); wx.stopPullDownRefresh();
  }
});
