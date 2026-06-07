// index.js - 赛程列表页
const { getMatches } = require('../../utils/cloud')
const { MATCH_STAGE, STAGE_LABELS } = require('../../utils/constants')
const { formatTime, getDateKey, formatStage } = require('../../utils/format')

const app = getApp()

Page({
  /**
   * 页面数据
   */
  data: {
    // 当前选中的tab索引
    activeTab: 0,
    // tab列表
    tabs: [
      { key: 'all', label: '全部' },
      { key: MATCH_STAGE.GROUP, label: '小组赛' },
      { key: MATCH_STAGE.ROUND_OF_16, label: '16强' },
      { key: MATCH_STAGE.QUARTER, label: '8强' },
      { key: MATCH_STAGE.SEMI, label: '半决赛' },
      { key: MATCH_STAGE.FINAL, label: '决赛' }
    ],
    // 按日期分组的比赛数据
    groupedMatches: [],
    // 是否正在加载
    loading: true,
    // 是否已付费
    isPaid: false
  },

  /**
   * 页面显示时刷新付费状态
   */
  onShow() {
    this.setData({ isPaid: app.globalData.isPaid })
  },

  /**
   * 页面加载
   */
  onLoad() {
    this.loadMatches()
  },

  /**
   * 下拉刷新
   */
  async onPullDownRefresh() {
    await this.loadMatches()
    wx.stopPullDownRefresh()
  },

  /**
   * 加载赛程数据
   */
  async loadMatches() {
    this.setData({ loading: true })
    try {
      const activeTab = this.data.tabs[this.data.activeTab]
      const params = {}
      // 如果不是"全部"tab，添加stage过滤
      if (activeTab.key !== 'all') {
        params.stage = activeTab.key
      }

      const matches = await getMatches(params)
      // 按日期分组
      const groupedMatches = this.groupByDate(matches || [])

      this.setData({
        groupedMatches,
        loading: false
      })
    } catch (err) {
      console.error('加载赛程失败:', err)
      wx.showToast({
        title: '加载失败，请下拉刷新',
        icon: 'none',
        duration: 2000
      })
      this.setData({ loading: false })
    }
  },

  /**
   * 将比赛按日期分组
   * @param {Array} matches - 比赛列表
   * @returns {Array} 分组后的数据 [{dateKey, dateLabel, matches: []}]
   */
  groupByDate(matches) {
    const groupMap = {}

    matches.forEach(match => {
      const dateKey = getDateKey(match.kickoff_time)
      if (!groupMap[dateKey]) {
        groupMap[dateKey] = {
          dateKey,
          dateLabel: formatTime(match.kickoff_time, 'group'),
          matches: []
        }
      }
      groupMap[dateKey].matches.push(match)
    })

    // 按日期排序
    const sortedKeys = Object.keys(groupMap).sort()
    return sortedKeys.map(key => groupMap[key])
  },

  /**
   * 切换tab
   */
  onTabChange(e) {
    const index = e.currentTarget.dataset.index
    if (index === this.data.activeTab) return

    this.setData({ activeTab: index })
    this.loadMatches()
  }
})
