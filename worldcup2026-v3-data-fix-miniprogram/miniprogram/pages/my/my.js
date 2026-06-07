// pages/my/my.js
const D = require('../../utils/data.js');
const app = getApp();

Page({
  data: {
    themeClass: 'theme-' + (wx.getStorageSync('wc2026_theme') || 'blue'),
    userName: '点击设置昵称',
    userEmail: '', userPhone: '', wechatAuthorized: false,
    isPaid: false, curTheme: wx.getStorageSync('wc2026_theme') || 'blue',
    predTotal: 0, predCorrect: 0, predRate: 0,
    leaderboard: [], leaderboardTop20: [], showLbModal: false, myRank: null,
    lbRules: { minPredictions: 10, paidOnly: true }, lbPrizeText: '', lbRuleText: '每奖仅1人；同分随机抽选。',
    showPayModal: false,
    showPredModal: false, predDetails: [],
    showDisclaimer: false,
    showNickModal: false, nickInput: '',
    supportWechat: 'NewLifeYT'
  },

  onLoad() {
    this._curTheme = app.getTheme();
  },

  onShow() {
    const theme = app.getTheme();
    if (theme !== this._curTheme) {
      this._curTheme = theme;
      this.setData({ themeClass: 'theme-' + theme, curTheme: theme });
    }
    wx.showShareMenu({ withShareTicket: false, menus: ['shareAppMessage'] });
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
    const email = wx.getStorageSync('wc2026_email') || '';
    const phone = wx.getStorageSync('wc2026_phone') || '';
    this.setData({ isPaid, curTheme });
    if (saved) this.setData({ userName: saved });
    if (email) this.setData({ userEmail: email });
    if (phone) this.setData({ userPhone: phone });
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
    if (wx.cloud) {
      wx.cloud.callFunction({ name: 'getLeaderboard' }).then(res => {
        if (res.result && res.result.code === 0) {
          const all = res.result.data || [];
          all.forEach((x, i) => { x.rank = i + 1; });
          const myOpenid = app.globalData.openid || wx.getStorageSync('wc2026_openid') || '';
          const me = all.find(x => x.openid === myOpenid || x.nickname === this.data.userName);
          const rules = res.result.rules || { minPredictions: 10, paidOnly: true };
          const prizes = rules.prizes || [];
          this.setData({
            leaderboard: all,
            leaderboardTop20: all.slice(0, 20),
            myRank: me ? me.rank : null,
            lbRules: rules,
            lbPrizeText: prizes.map(p => p.name + ': ' + p.prize).join(' | '),
            lbRuleText: rules.rule || '每奖仅1人；同分随机抽选。'
          });
        }
      }).catch(() => {});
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

    // 广播主题到所有页面
    const pages = getCurrentPages();
    const cls = 'theme-' + theme;
    pages.forEach(page => {
      if (page !== this) page.setData({ themeClass: cls });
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

  // ===== 联系人管理 =====
  onEditNickname() {
    this.setData({
      showNickModal: true,
      nickInput: this.data.userName === '点击设置昵称' ? '' : this.data.userName,
      nickEmail: this.data.userEmail || '',
      nickPhone: this.data.userPhone || '',
    });
  },

  onNickInput(e) { this.setData({ nickInput: e.detail.value }); },
  onEmailInput(e) { this.setData({ nickEmail: e.detail.value }); },
  onPhoneInput(e) { this.setData({ nickPhone: e.detail.value }); },

  onSaveNickname() {
    const name = (this.data.nickInput || '').trim();
    const email = (this.data.nickEmail || '').trim();
    const phone = (this.data.nickPhone || '').trim();
    if (!name) { wx.showToast({ title: '昵称不能为空', icon: 'none' }); return; }
    if (name.length < 2) { wx.showToast({ title: '昵称至少2个字', icon: 'none' }); return; }

    wx.setStorageSync('wc2026_nickname', name);
    wx.setStorageSync('wc2026_email', email);
    wx.setStorageSync('wc2026_phone', phone);
    app.globalData.nickName = name;
    this.setData({ userName: name, userEmail: email, userPhone: phone, showNickModal: false });

    if (wx.cloud) {
      wx.cloud.callFunction({ name: 'login', data: { nickname: name, email, phone } }).catch(() => {});
    }
    wx.showToast({ title: '已保存', icon: 'success' });
  },

  onCloseNickModal() {
    this.setData({ showNickModal: false });
  },

  onShowPrivacy() {
    wx.navigateTo({ url: '/pages/privacy/privacy' });
  },

  onShare() {
    // 在小程序右上角菜单中显示分享
  },

  onShareAppMessage() {
    return {
      title: '麦扣足球 · 2026世界杯AI预测',
      path: '/pages/groups/groups',
      imageUrl: '/images/tab-groups-a.png'
    };
  },

  onShowFullLeaderboard() {
    this.setData({ showLbModal: true });
  },

  onCloseLbModal() {
    this.setData({ showLbModal: false });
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
