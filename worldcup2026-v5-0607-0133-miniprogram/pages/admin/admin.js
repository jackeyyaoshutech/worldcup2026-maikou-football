// pages/admin/admin.js
Page({
  data: {
    stats: {
      usersCount: '-', paidCount: '-', predsCount: '-',
      todayUsers: '-', todayPreds: '-',
      finishedMatches: '-', totalMatches: '-',
      recentUsers: []
    }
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
        wx.showToast({ title: res.result?.message || '同步失败（API Key未配置？）', icon: 'none', duration: 3000 });
      }
      this.loadStats();
    }).catch(() => {
      wx.hideLoading();
      wx.showToast({ title: '同步超时', icon: 'none' });
    });
  }
});
