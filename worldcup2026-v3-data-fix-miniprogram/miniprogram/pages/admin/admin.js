// pages/admin/admin.js
Page({
  data: {
    stats: {
      usersCount: '-', paidCount: '-', predsCount: '-',
      todayUsers: '-', todayPreds: '-',
      finishedMatches: '-', totalMatches: '-',
      recentUsers: []
    },
    showDetail: false, detailTitle: '', detailList: []
  },

  onShow() {
    this.loadStats();
  },

  async loadStats() {
    if (!wx.cloud) {
      wx.showToast({ title: '云开发未初始化', icon: 'none' });
      return;
    }
    try {
      wx.showLoading({ title: '加载中' });
      const res = await wx.cloud.callFunction({ name: 'getAdminStats' });
      if (res.result && res.result.code === 0) {
        this.setData({ stats: res.result.data });
      }
    } catch (e) {
      console.error('[admin]', e);
    } finally {
      wx.hideLoading();
    }
  },

  onRefresh() {
    this.loadStats();
  },

  /* ====== 详情弹窗 — 通过云函数查询真实数据 ====== */
  async onShowDetail(e) {
    const type = e.currentTarget.dataset.type;
    const titleMap = {
      users: '总用户列表', paid: '付费用户',
      preds: '总预测记录', todayUsers: '今日新增用户',
      todayPreds: '今日预测', matches: '比赛状态'
    };
    this.setData({ showDetail: true, detailTitle: titleMap[type] || '详情', detailList: [] });
    wx.showLoading({ title: '加载中' });

    try {
      const res = await wx.cloud.callFunction({
        name: 'getAdminDetails',
        data: { type }
      });
      if (res.result && res.result.code === 0) {
        this.setData({ detailList: res.result.data || [] });
      } else {
        wx.showToast({ title: res.result?.message || '加载失败', icon: 'none' });
      }
    } catch (e) {
      console.error('[admin detail]', e);
      wx.showToast({ title: '查询失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  onCloseDetail() {
    this.setData({ showDetail: false });
  },

  /* ====== 原有操作 ====== */
  onSeedData() {
    wx.showModal({
      title: '确认导入',
      content: '将导入72场小组赛种子数据到 matches 集合，确认？',
      success: async (res) => {
        if (!res.confirm) return;
        wx.showLoading({ title: '导入中' });
        try {
          const r = await wx.cloud.callFunction({ name: 'seedMatches' });
          wx.hideLoading();
          wx.showToast({ title: r.result.message || '完成', icon: r.result.code === 0 ? 'success' : 'none' });
          this.loadStats();
        } catch (e) {
          wx.hideLoading();
          wx.showToast({ title: '导入失败', icon: 'none' });
        }
      }
    });
  },

  onSyncNow() {
    wx.showLoading({ title: '同步中...' });
    wx.cloud.callFunction({ name: 'syncMatchData' }).then(res => {
      wx.hideLoading();
      const now = new Date();
      const ts = now.getHours().toString().padStart(2,'0') + ':' + now.getMinutes().toString().padStart(2,'0') + ':' + now.getSeconds().toString().padStart(2,'0');
      this.setData({ lastSync: ts });
      if (res.result && res.result.code === 0) {
        wx.showToast({ title: res.result.message || '同步完成', icon: 'success' });
      } else {
        wx.showToast({ title: res.result?.message || '同步失败', icon: 'none', duration: 3000 });
      }
      this.loadStats();
    }).catch(() => {
      wx.hideLoading();
      wx.showToast({ title: '同步超时', icon: 'none' });
    });
  },

  onSyncTeamData() {
    wx.showLoading({ title: '同步球队数据...' });
    wx.cloud.callFunction({ name: 'syncTeamData' }).then(res => {
      wx.hideLoading();
      if (res.result && res.result.code === 0) {
        wx.showToast({ title: res.result.message, icon: 'success' });
      } else {
        wx.showToast({ title: res.result?.message || '同步失败', icon: 'none' });
      }
      this.loadStats();
    }).catch(() => {
      wx.hideLoading();
      wx.showToast({ title: '同步超时', icon: 'none' });
    });
  },

  onSyncTeamSquads() {
    wx.showModal({
      title: '同步球员名单',
      content: '将从 api-football 拉取全部48队完整球员名单，约需1-2分钟。确认？',
      success: (res) => {
        if (!res.confirm) return;
        wx.showLoading({ title: '同步中(1-2分钟)...', mask: true });
        wx.cloud.callFunction({ name: 'syncTeamSquads', data: {} }).then(res => {
          wx.hideLoading();
          if (res.result && res.result.code === 0) { wx.showToast({ title: res.result.message, icon: 'success' }); }
          else { wx.showToast({ title: res.result?.message || '同步失败', icon: 'none', duration: 3000 }); }
        }).catch(() => { wx.hideLoading(); wx.showToast({ title: '同步超时', icon: 'none' }); });
      }
    });
  }
});
