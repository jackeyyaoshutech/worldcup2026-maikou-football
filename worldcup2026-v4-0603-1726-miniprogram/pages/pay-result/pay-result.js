// pay-result.js - 支付结果页

Page({
  /**
   * 页面数据
   */
  data: {
    // 支付是否成功
    success: false,
    // 结果标题
    title: '',
    // 结果描述
    desc: '',
    // 结果图标
    icon: ''
  },

  /**
   * 页面加载
   */
  onLoad(options) {
    const success = options.success === 'true'
    this.setData({
      success,
      title: success ? '支付成功' : '支付失败',
      desc: success ? '恭喜！您已解锁全部比赛预测' : '支付未完成，请稍后重试',
      icon: success ? '成功' : '失败'
    })
  },

  /**
   * 返回首页
   */
  onGoHome() {
    wx.switchTab({
      url: '/pages/schedule/schedule'
    })
  },

  /**
   * 重新支付（支付失败时）
   */
  onRetry() {
    wx.navigateBack()
  }
})
