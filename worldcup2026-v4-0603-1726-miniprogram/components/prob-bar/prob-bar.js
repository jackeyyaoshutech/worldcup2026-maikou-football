// prob-bar.js - 概率条组件

Component({
  /**
   * 组件属性
   */
  properties: {
    // 主队胜概率（0-100）
    homeProb: {
      type: Number,
      value: 0
    },
    // 平局概率（0-100）
    drawProb: {
      type: Number,
      value: 0
    },
    // 客队胜概率（0-100）
    awayProb: {
      type: Number,
      value: 0
    },
    // 是否显示标签
    showLabel: {
      type: Boolean,
      value: true
    },
    // 是否显示百分比数字
    showPercent: {
      type: Boolean,
      value: true
    },
    // 条高度（rpx）
    barHeight: {
      type: Number,
      value: 40
    }
  },

  /**
   * 组件数据
   */
  data: {
    homeWidth: '33.33%',
    drawWidth: '33.33%',
    awayWidth: '33.34%'
  },

  /**
   * 数据监听器
   */
  observers: {
    'homeProb, drawProb, awayProb': function (home, draw, away) {
      const total = home + draw + away
      if (total === 0) {
        this.setData({
          homeWidth: '33.33%',
          drawWidth: '33.33%',
          awayWidth: '33.34%'
        })
        return
      }
      this.setData({
        homeWidth: `${(home / total * 100).toFixed(2)}%`,
        drawWidth: `${(draw / total * 100).toFixed(2)}%`,
        awayWidth: `${(away / total * 100).toFixed(2)}%`
      })
    }
  },

  /**
   * 组件方法
   */
  methods: {}
})
