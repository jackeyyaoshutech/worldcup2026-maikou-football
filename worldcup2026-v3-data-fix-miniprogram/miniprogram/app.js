App({
  globalData: {
    userInfo: null,
    isPaid: false,
    curTheme: 'blue',
    userPreds: {}
  },

  onLaunch() {
    // 初始化云开发
    if (wx.cloud) {
      wx.cloud.init({
        traceUser: true
      });
    }

    // 恢复本地状态
    const paid = wx.getStorageSync('wc2026_paid');
    if (paid) this.globalData.isPaid = true;

    const theme = wx.getStorageSync('wc2026_theme');
    if (theme) this.globalData.curTheme = theme;

    const preds = wx.getStorageSync('wc2026_preds');
    if (preds) this.globalData.userPreds = preds;

    // 微信登录静默获取 openid
    this.wxLogin();
  },

  async wxLogin() {
    try {
      if (!wx.cloud) return;
      const { code } = await wx.login();
      console.log('[login] code:', code);
      // 调云函数交换 openid 并创建用户记录
      const res = await wx.cloud.callFunction({ name: 'login' });
      if (res.result && res.result.code === 0) {
        this.globalData.openid = res.result.data.openid;
        this.globalData.isPaid = res.result.data.is_paid || false;
        console.log('[login] 用户已注册, openid:', res.result.data.openid);
      }
    } catch (e) {
      console.error('[login] fail:', e);
    }
  },

  getUserInfo() {
    return this.globalData.userInfo;
  },

  getIsPaid() {
    return this.globalData.isPaid;
  },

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

    // 同步到云数据库 user_predictions，match_id 格式与 schedule.js onPred 一致
    if (wx.cloud && this.globalData.openid) {
      const D = require('./utils/data.js');
      const m = D.MATCHES[idx];
      const matchId = m ? (m.group + '-' + m.home + '-' + m.away) : 'M_' + idx;
      wx.cloud.callFunction({
        name: 'savePrediction',
        data: { match_id: matchId, prediction: pred }
      }).catch(() => {});
    }
  }
});
