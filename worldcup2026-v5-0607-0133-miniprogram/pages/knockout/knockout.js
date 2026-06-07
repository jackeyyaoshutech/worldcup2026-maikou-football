// pages/knockout/knockout.js
const D = require('../../utils/data.js');

Page({
  data: {
    scorers: [],
    cupRanking: []
  },

  onShow() {
    this.setData({ themeClass: 'theme-' + getApp().getTheme() });
    this.loadData();
  },

  loadData() {
    // 射手榜 - 模拟数据
    const scorers = [
      { name: '姆巴佩', team: '法国', flag: D.flg('FRA'), goals: 0 },
      { name: '梅西', team: '阿根廷', flag: D.flg('ARG'), goals: 0 },
      { name: '凯恩', team: '英格兰', flag: D.flg('ENG'), goals: 0 },
      { name: '维尼修斯', team: '巴西', flag: D.flg('BRA'), goals: 0 },
      { name: '哈兰德', team: '挪威', flag: D.flg('NOR'), goals: 0 },
      { name: 'C罗', team: '葡萄牙', flag: D.flg('POR'), goals: 0 },
      { name: '亚马尔', team: '西班牙', flag: D.flg('ESP'), goals: 0 },
      { name: '穆夏拉', team: '德国', flag: D.flg('GER'), goals: 0 },
      { name: '加克波', team: '荷兰', flag: D.flg('NED'), goals: 0 },
      { name: '萨拉赫', team: '埃及', flag: D.flg('EGY'), goals: 0 }
    ];

    // 杯赛排名
    const cupRanking = Object.entries(D.TEAMS).slice(0, 12).map(([code, t]) => ({
      code, name: t.name, flag: D.flg(code)
    }));

    this.setData({ scorers, cupRanking });
  }
});
