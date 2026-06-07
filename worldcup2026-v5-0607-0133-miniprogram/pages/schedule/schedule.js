// pages/schedule/schedule.js
const D = require('../../utils/data.js');
const app = getApp();

Page({
  data: {
    filter: 'all',
    groupKeys: 'ABCDEFGHIJKL'.split(''),
    scheduleList: [],
    ko32: [], ko16: [], koQf: [], koSf: [], koFinal: []
  },

  onShow() {
    this.setData({ themeClass: 'theme-' + app.getTheme() });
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

  loadSchedule() {
    const preds = app.getPreds();
    const isPaid = app.getIsPaid();
    const filter = this.data.filter;

    let list = D.MATCHES;
    if (filter !== 'all') {
      list = list.filter(m => m.group === filter);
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
    app.setPred(idx, pred);
    this.loadSchedule();
    wx.showToast({ title: '预测成功', icon: 'success', duration: 1500 });

    // 同步到云数据库
    if (wx.cloud) {
      const match = D.MATCHES[idx];
      const matchId = match ? (match.group + '-' + match.home + '-' + match.away) : 'M_' + idx;
      wx.cloud.callFunction({
        name: 'savePrediction',
        data: { match_id: matchId, prediction: pred }
      }).catch(() => {});
    }
  },

  onOpenDetail(e) {
    const idx = parseInt(e.currentTarget.dataset.idx);
    wx.navigateTo({ url: '/pages/detail/detail?idx=' + idx });
  },

  onPay() {
    // 跳转到"我的"页触发支付
    wx.switchTab({ url: '/pages/my/my' });
    // 设置标记让 my 页自动弹出支付
    app.globalData.triggerPay = true;
  }
});
