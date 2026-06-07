// lock-mask.js - 锁定遮罩组件

Component({
  /**
   * 组件属性
   */
  properties: {
    // 是否显示遮罩
    show: {
      type: Boolean,
      value: false
    },
    // 提示文字
    text: {
      type: String,
      value: '付费解锁查看完整预测'
    },
    // 是否显示解锁按钮
    showButton: {
      type: Boolean,
      value: true
    },
    // 按钮文字
    buttonText: {
      type: String,
      value: '立即解锁 ¥9.9'
    }
  },

  /**
   * 组件方法
   */
  methods: {
    /**
     * 点击解锁按钮
     */
    onTapUnlock() {
      this.triggerEvent('unlock')
    },

    /**
     * 点击遮罩区域（非按钮）
     */
    onTapMask() {
      this.triggerEvent('maskclick')
    }
  }
})
