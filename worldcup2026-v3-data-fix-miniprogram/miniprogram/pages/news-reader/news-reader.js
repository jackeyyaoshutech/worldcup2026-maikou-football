Page({
  data: { title: '', html: '', loading: true, error: '' },

  onLoad(options) {
    this.setData({ themeClass: 'theme-' + getApp().getTheme() });
    const url = decodeURIComponent(options.url || '');
    const title = decodeURIComponent(options.title || '');
    if (!url) { this.setData({ error: '缺少原文链接', loading: false }); return; }
    if (title) wx.setNavigationBarTitle({ title: title.substring(0, 12) + '...' });
    this.fetchContent(url);
  },

  async fetchContent(url) {
    try {
      const res = await wx.cloud.callFunction({ name: 'fetchNewsContent', data: { url } });
      if (res.result && res.result.code === 0) {
        this.setData({ html: res.result.data.html || '', title: res.result.data.title || '', loading: false });
      } else {
        this.setData({ error: res.result?.message || '获取失败', loading: false });
      }
    } catch (e) {
      this.setData({ error: '网络错误', loading: false });
    }
  },

  onCopy() {
    wx.setClipboardData({ data: this.data.url || '', success: () => wx.showToast({ title: '已复制链接', icon: 'success' }) });
  }
});
