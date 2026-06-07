// pages/news-detail/news-detail.js
const D = require('../../utils/data.js');

Page({
  data: {
    news: { title: '', date: '', source: '', content: '' }
  },

  onLoad(options) {
    this.setData({ themeClass: 'theme-' + getApp().getTheme() });
    const id = options.id;
    if (!id) { wx.navigateBack(); return; }

    const item = D.NEWS_LIST.find(n => n.id === id);
    if (!item) { wx.navigateBack(); return; }

    wx.setNavigationBarTitle({ title: item.title.substring(0, 12) + '...' });
    this.setData({
      news: {
        title: item.title, date: item.date, source: item.source,
        content: item.summary, img: item.img || '',
        imgs: item.imgs || [], url: item.url || ''
      }
    });
  },

  onOpenSource() {
    const url = this.data.news.url;
    if (url) {
      wx.navigateTo({
        url: '/pages/news-reader/news-reader?url=' + encodeURIComponent(url) + '&title=' + encodeURIComponent(this.data.news.title)
      });
    }
  }
});
