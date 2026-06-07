App({
  globalData: {
    userInfo: null,
    isPaid: false,      // 默认未付费，必须云端验证
    curTheme: 'blue',
    userPreds: {},
    openid: '',
    loginReady: false     // 登录完成标志，页面可等待此标志
  },

  onLaunch() {
    // 初始化云开发
    if (wx.cloud) {
      wx.cloud.init({
        traceUser: true
      });
    }

    // 恢复本地缓存（仅用于 UI 快速展示，关键操作必须查云端）
    const theme = wx.getStorageSync('wc2026_theme');
    if (theme) this.globalData.curTheme = theme;

    const preds = wx.getStorageSync('wc2026_preds');
    if (preds) this.globalData.userPreds = preds;

    // 注意：不恢复 wc2026_paid！必须以云端为准，防止本地篡改

    // 微信登录静默获取 openid
    this.wxLogin();
  },

  // 等待登录完成（供页面使用）
  waitLogin(maxWait = 5000) {
    return new Promise((resolve) => {
      if (this.globalData.loginReady) return resolve();
      const start = Date.now();
      const timer = setInterval(() => {
        if (this.globalData.loginReady) {
          clearInterval(timer);
          resolve();
        } else if (Date.now() - start > maxWait) {
          clearInterval(timer);
          resolve(); // 超时也继续
        }
      }, 100);
    });
  },

  async wxLogin() {
    try {
      if (!wx.cloud) { this.globalData.loginReady = true; return; }
      const { code } = await wx.login();
      console.log('[login] code:', code);
      // 调云函数交换 openid 并创建/更新用户记录
      const res = await wx.cloud.callFunction({ name: 'login' });
      if (res.result && res.result.code === 0) {
        this.globalData.openid = res.result.data.openid;
        // 以云端 is_paid 为准，同时更新本地缓存（仅缓存作用）
        const cloudPaid = res.result.data.is_paid || false;
        this.globalData.isPaid = cloudPaid;
        wx.setStorageSync('wc2026_paid', cloudPaid); // 缓存，非权威
        console.log('[login] 用户已注册, openid:', res.result.data.openid, 'isPaid:', cloudPaid);
      }
    } catch (e) {
      console.error('[login] fail:', e);
    } finally {
      this.globalData.loginReady = true;
    }
  },

  getUserInfo() {
    return this.globalData.userInfo;
  },

  // 获取付费状态（优先返回缓存，关键操作请调云函数二次确认）
  getIsPaid() {
    return this.globalData.isPaid;
  },

  // 仅用于本地 UI 状态同步，不改变云端状态
  // 云端 is_paid 只能通过 payCallback 修改
  setPaid(val) {
    this.globalData.isPaid = val;
    wx.setStorageSync('wc2026_paid', val);
  },

  getTheme() {
    return this.globalData.curTheme;
  },

  setTheme(theme) {
    this.globalData.curTheme = theme;
    wx.setStorageSync('wc2026_theme', theme);
  },

  getPreds() {
    return this.globalData.userPreds;
  },

  setPred(idx, pred) {
    this.globalData.userPreds[idx] = pred;
    wx.setStorageSync('wc2026_preds', this.globalData.userPreds);

    // 同步到云数据库 user_predictions，使用标准化 match_id
    if (wx.cloud && this.globalData.openid) {
      const D = require('./utils/data.js');
      const m = D.MATCHES[idx];
      const stdMid = 'FIX_' + m.home + '_' + m.away + '_' + m.group;
      wx.cloud.callFunction({
        name: 'savePrediction',
        data: {
          match_id: stdMid,
          prediction: pred,
          match_idx: idx,
          home_code: m.home,
          away_code: m.away,
          group: m.group
        }
      }).catch(() => {});
    }
  }
});
