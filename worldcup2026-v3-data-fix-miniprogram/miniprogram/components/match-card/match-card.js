// match-card.js - 赛程卡片组件
const { formatTime, formatStage } = require('../../utils/format')
const { MATCH_STATUS } = require('../../utils/constants')

Component({
  /**
   * 组件属性
   */
  properties: {
    // 比赛数据对象
    match: {
      type: Object,
      value: {}
    },
    // 是否已付费（决定是否显示锁定图标）
    isPaid: {
      type: Boolean,
      value: false
    }
  },

  /**
   * 组件数据
   */
  data: {
    matchTime: '',     // 格式化后的比赛时间
    stageLabel: '',    // 阶段标签
    statusClass: '',   // 状态样式类名
    statusLabel: '',   // 状态文字
    isLocked: false,   // 是否锁定
    homeWinProb: 0,    // 主队胜概率
    drawProb: 0,       // 平局概率
    awayWinProb: 0     // 客队胜概率
  },

  /**
   * 数据监听器
   */
  observers: {
    'match, isPaid': function (match) {
      if (!match || !match._id) return

      // 格式化时间
      const matchTime = formatTime(match.kickoff_time, 'time')

      // 阶段标签
      const stageLabel = formatStage(match.stage)

      // 状态样式和文字
      let statusClass = 'status-upcoming'
      let statusLabel = '未开始'
      if (match.status === MATCH_STATUS.LIVE) {
        statusClass = 'status-live'
        statusLabel = '进行中'
      } else if (match.status === MATCH_STATUS.FINISHED) {
        statusClass = 'status-finished'
        statusLabel = '已结束'
      }

      // 锁定状态：非免费且未付费
      const isLocked = !match.is_free && !this.data.isPaid

      // 概率数据
      const homeWinProb = match.home_win_prob || 0
      const drawProb = match.draw_prob || 0
      const awayWinProb = match.away_win_prob || 0

      this.setData({
        matchTime,
        stageLabel,
        statusClass,
        statusLabel,
        isLocked,
        homeWinProb,
        drawProb,
        awayWinProb
      })
    }
  },

  /**
   * 组件方法
   */
  methods: {
    /**
     * 点击卡片，跳转比赛详情
     */
    onTapCard() {
      const match = this.data.match
      if (!match || !match._id) return
      wx.navigateTo({
        url: `/pages/detail/detail?id=${match._id}`
      })
    }
  }
})
