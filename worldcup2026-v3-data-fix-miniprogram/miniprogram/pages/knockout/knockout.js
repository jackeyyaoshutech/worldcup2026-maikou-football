// pages/knockout/knockout.js — 赛事信息：排名/射手/助攻/攻防统计
const D = require('../../utils/data.js');

Page({
  data: {
    themeClass: 'theme-' + (wx.getStorageSync('wc2026_theme') || 'blue'),
    scorers: [], assister: [], teamRanking: [],
    groupLeaders: [], showFullRanking: false, showFullNews: false,
    showFullScorers: false, showFullAssists: false,
    displayedScorers: [], displayedAssists: [],
    displayedRanking: [],
    newsList: D.NEWS_LIST,
    displayedNews: D.NEWS_LIST.slice(0, 10)
  },

  onLoad() {
    this._curTheme = getApp().getTheme();
  },

  onShow() {
    const theme = getApp().getTheme();
    if (theme !== this._curTheme) {
      this._curTheme = theme;
      this.setData({ themeClass: 'theme-' + theme });
    }
    this.loadAll();
  },

  loadAll() {
    if (!wx.cloud) return;
    const db = wx.cloud.database();

    // 射手榜
    db.collection('scorers').orderBy('goals', 'desc').limit(20).get().then(res => {
      if (res.data.length > 0) {
        const list = res.data.map((s, i) => ({ ...s, rank: i + 1 }));
        this.setData({
          scorers: list,
          displayedScorers: this.data.showFullScorers ? list : list.slice(0, 5)
        });
      }
    }).catch(() => {});

    // 助攻榜
    db.collection('scorers').orderBy('assists', 'desc').limit(20).get().then(res => {
      if (res.data.length > 0 && (res.data.some(s => s.assists > 0) || true)) {
        const list = res.data.filter(s => s.assists > 0).slice(0, 20).map((s, i) => ({ ...s, rank: i + 1 }));
        this.setData({
          assister: list,
          displayedAssists: this.data.showFullAssists ? list : list.slice(0, 5)
        });
      }
    }).catch(() => {});

    // 球队排名 + 小组领跑者
    db.collection('standings').get().then(res => {
      const rows = res.data;
      if (rows.length === 0) return;

      // 48队完整排名：pts→gd→gf
      const sorted = [...rows].sort((a, b) => b.pts - a.pts || (b.gd || 0) - (a.gd || 0) || (b.gf || 0) - (a.gf || 0));
      const fullRanking = sorted.map((s, i) => ({ ...s, rank: i + 1 }));
      this.setData({
        teamRanking: fullRanking,
        displayedRanking: fullRanking.slice(0, 10)
      });

      // 各小组领跑者
      const groups = {};
      rows.forEach(s => {
        const g = s.group; if (!g) return;
        if (!groups[g] || s.pts > groups[g].pts || (s.pts === groups[g].pts && (s.gd || 0) > (groups[g].gd || 0))) {
          groups[g] = s;
        }
      });
      const leaders = Object.values(groups).sort((a, b) => (a.group || '').localeCompare(b.group || ''));
      this.setData({ groupLeaders: leaders });
    }).catch(() => {});
  },

  onToggleRanking() {
    const full = !this.data.showFullRanking;
    this.setData({
      showFullRanking: full,
      displayedRanking: full ? this.data.teamRanking : this.data.teamRanking.slice(0, 10)
    });
  },

  onToggleScorers() {
    const full = !this.data.showFullScorers;
    this.setData({
      showFullScorers: full,
      displayedScorers: full ? this.data.scorers : this.data.scorers.slice(0, 5)
    });
  },

  onToggleAssists() {
    const full = !this.data.showFullAssists;
    this.setData({
      showFullAssists: full,
      displayedAssists: full ? this.data.assister : this.data.assister.slice(0, 5)
    });
  },

  onToggleNews() {
    const full = !this.data.showFullNews;
    this.setData({
      showFullNews: full,
      displayedNews: full ? this.data.newsList : this.data.newsList.slice(0, 10)
    });
  },

  onOpenNews(e) {
    wx.navigateTo({ url: '/pages/news-detail/news-detail?id=' + e.currentTarget.dataset.id });
  },

  onOpenTeam(e) {
    const teamName = e.currentTarget.dataset.team;
    const code = teamName ? D.codeByName(teamName) : null;
    if (code) wx.navigateTo({ url: '/pages/team-detail/team-detail?t=' + code });
  },

  onPullDownRefresh() { this.loadAll(); wx.stopPullDownRefresh(); },
});
