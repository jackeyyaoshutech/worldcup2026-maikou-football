// pages/my/my.js
const D = require('../../utils/data.js');
const app = getApp();

Page({
  data: {
    userName: '点击设置昵称',
    isPaid: false,
    curTheme: 'blue',
    predTotal: 0, predCorrect: 0, predRate: 0,
    leaderboard: [],
    showPayModal: false,
    showPredModal: false, predDetails: [],
    showDisclaimer: false,
    showNickModal: false,
    nickInput: ''
  },

  onShow() {
    this.setData({ themeClass: 'theme-' + app.getTheme() });
    this.loadAll();

    // 自动触发支付
    if (app.globalData.triggerPay) {
      app.globalData.triggerPay = false;
      this.onPay();
    }
  },

  loadAll() {
    const isPaid = app.getIsPaid();
    const curTheme = app.getTheme();
    const saved = wx.getStorageSync('wc2026_nickname');
    this.setData({ isPaid, curTheme });
    if (saved) this.setData({ userName: saved });
    this.loadPredStats();
    this.loadLeaderboard();
  },

  loadPredStats() {
    const preds = app.getPreds();
    let total = 0, correct = 0;
    Object.entries(preds).forEach(([id, pred]) => {
      const m = D.MATCHES[parseInt(id)];
      if (!m) return;
      if (m.status === 'finished' && m.home_score != null) {
        total++;
        const hs = m.home_score, as = m.away_score;
        if ((pred === 'home' && hs > as) || (pred === 'draw' && hs === as) || (pred === 'away' && as > hs)) correct++;
      } else {
        total++;
      }
    });
    const rate = total ? Math.round(correct / total * 100) : 0;
    this.setData({ predTotal: total, predCorrect: correct, predRate: rate });
  },

  loadLeaderboard() {
    // 优先从云函数获取真实排行榜，失败则用本地模拟
    if (wx.cloud) {
      wx.cloud.callFunction({ name: 'getLeaderboard' }).then(res => {
        if (res.result && res.result.code === 0 && res.result.data.length > 0) {
          this.setData({ leaderboard: res.result.data });
          return;
        }
        this.setData({ leaderboard: D.genLeaderboard() });
      }).catch(() => {
        this.setData({ leaderboard: D.genLeaderboard() });
      });
    } else {
      this.setData({ leaderboard: D.genLeaderboard() });
    }
  },

  onPay() {
    // 微信支付流程
    wx.showModal({
      title: '确认支付',
      content: '支付金额：¥6.90\n一经支付解锁，无法退还\n是否确认支付？',
      success: (res) => {
        if (!res.confirm) return;
        this.startPay();
      }
    });
  },

  async startPay() {
    this.setData({ showPayModal: true });
    if (!wx.cloud) {
      wx.showToast({ title: '云开发未就绪', icon: 'none' });
      return;
    }
    try {
      wx.showLoading({ title: '创建订单...' });
      // 1. 调云函数创建统一下单
      const res = await wx.cloud.callFunction({ name: 'pay' });
      wx.hideLoading();

      if (res.result.code === -1) {
        wx.showToast({ title: res.result.message, icon: 'none' });
        return;
      }

      if (res.result.code !== 0 || !res.result.data) {
        wx.showToast({ title: '创建订单失败', icon: 'none' });
        return;
      }

      // 2. 拉起微信支付
      const payData = res.result.data;
      wx.requestPayment({
        timeStamp: payData.timeStamp,
        nonceStr: payData.nonceStr,
        package: payData.package,
        signType: payData.signType || 'RSA',
        paySign: payData.paySign,
        success: () => {
          this.setData({ showPayModal: false });
          app.setPaid(true);
          this.setData({ isPaid: true });
          this.loadAll();
          wx.showToast({ title: '支付成功！已解锁全部预测', icon: 'success', duration: 2000 });
        },
        fail: (err) => {
          this.setData({ showPayModal: false });
          if (err.errMsg.indexOf('cancel') < 0) {
            wx.showToast({ title: '支付失败', icon: 'none' });
          }
        }
      });
    } catch (err) {
      this.setData({ showPayModal: false });
      wx.hideLoading();
      console.error('[pay]', err);
      wx.showToast({ title: '支付失败，请稍后重试', icon: 'none' });
    }
  },

  onClosePayModal() {
    this.setData({ showPayModal: false });
  },

  onTheme(e) {
    const theme = e.currentTarget.dataset.theme;
    app.setTheme(theme);
    this.setData({ curTheme: theme, themeClass: 'theme-' + theme });

    // 广播主题到所有页面 + 改底色
    this.applyTheme(theme);
  },

  applyTheme(theme) {
    const pages = getCurrentPages();
    const cls = 'theme-' + theme;

    // 背景色映射
    const bgMap = { blue: '#0b1422', red: '#faf5f0', green: '#f2f7f2' };

    pages.forEach(page => {
      page.setData({ themeClass: cls });
    });

    // 改页面底色
    wx.setBackgroundColor({
      backgroundColor: bgMap[theme] || '#0b1422',
      backgroundColorTop: bgMap[theme] || '#0b1422',
      backgroundColorBottom: bgMap[theme] || '#0b1422'
    });
  },

  onShowPredDetail() {
    const preds = app.getPreds();
    const entries = Object.entries(preds).sort(([a], [b]) => parseInt(a) - parseInt(b));
    const details = entries.map(([id, pred]) => {
      const m = D.MATCHES[parseInt(id)];
      if (!m) return null;
      const fin = m.status === 'finished' && m.home_score != null;
      let correct = false;
      if (fin) {
        const hs = m.home_score, as = m.away_score;
        correct = (pred === 'home' && hs > as) || (pred === 'draw' && hs === as) || (pred === 'away' && as > hs);
      }
      return {
        idx: id,
        group: (m.group || '淘汰赛') + (m.group >= 'A' && m.group <= 'L' ? '组' : ''),
        home: D.name(m.home), away: D.name(m.away),
        predLabel: D.recL(pred),
        finished: fin, correct: correct,
        score: fin ? (m.home_score + ':' + m.away_score) : ''
      };
    }).filter(Boolean);

    this.setData({ showPredModal: true, predDetails: details });
  },

  onClosePredModal() {
    this.setData({ showPredModal: false });
  },

  onShowDisclaimer() {
    this.setData({ showDisclaimer: true });
  },

  onCloseDisclaimer() {
    this.setData({ showDisclaimer: false });
  },

  // ===== 昵称管理 =====
  onEditNickname() {
    this.setData({
      showNickModal: true,
      nickInput: this.data.userName === '点击设置昵称' ? '' : this.data.userName
    });
  },

  onNickInput(e) {
    this.setData({ nickInput: e.detail.value });
  },

  onSaveNickname() {
    const name = (this.data.nickInput || '').trim();
    if (!name) {
      wx.showToast({ title: '昵称不能为空', icon: 'none' });
      return;
    }
    if (name.length < 2) {
      wx.showToast({ title: '昵称至少2个字', icon: 'none' });
      return;
    }

    wx.setStorageSync('wc2026_nickname', name);
    app.globalData.nickName = name;
    this.setData({ userName: name, showNickModal: false });

    // 同步到云数据库
    if (wx.cloud) {
      wx.cloud.callFunction({
        name: 'login',
        data: { nickname: name }
      }).catch(() => {});
    }

    wx.showToast({ title: '昵称已保存', icon: 'success' });
  },

  onCloseNickModal() {
    this.setData({ showNickModal: false });
  },

  // 管理员入口：连续点"数据来源"5次进入后台
  adminTapCount: 0,
  adminTapTimer: null,
  onAdminTap() {
    this.adminTapCount++;
    if (this.adminTapTimer) clearTimeout(this.adminTapTimer);
    if (this.adminTapCount >= 5) {
      this.adminTapCount = 0;
      wx.navigateTo({ url: '/pages/admin/admin' });
      return;
    }
    this.adminTapTimer = setTimeout(() => { this.adminTapCount = 0; }, 2000);
  },

  noop() {}
});
