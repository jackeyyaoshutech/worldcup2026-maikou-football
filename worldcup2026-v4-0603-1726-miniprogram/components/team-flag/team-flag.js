// team-flag.js - 队旗/队名图标组件

Component({
  /**
   * 组件属性
   */
  properties: {
    // 队伍名称
    teamName: {
      type: String,
      value: ''
    },
    // 尺寸：small / medium / large
    size: {
      type: String,
      value: 'medium'
    },
    // 是否显示队名文字
    showName: {
      type: Boolean,
      value: true
    }
  },

  /**
   * 组件数据
   */
  data: {
    // 队伍缩写（取前2个字）
    teamAbbr: '',
    // 尺寸样式映射
    sizeClass: 'team-flag--medium'
  },

  /**
   * 数据监听器
   */
  observers: {
    'teamName': function (name) {
      if (!name) {
        this.setData({ teamAbbr: '' })
        return
      }
      // 中文取前2个字，英文取前3个字母
      let abbr = ''
      if (/[\u4e00-\u9fa5]/.test(name)) {
        abbr = name.substring(0, 2)
      } else {
        abbr = name.substring(0, 3).toUpperCase()
      }
      this.setData({ teamAbbr: abbr })
    },
    'size': function (size) {
      const sizeMap = {
        small: 'team-flag--small',
        medium: 'team-flag--medium',
        large: 'team-flag--large'
      }
      this.setData({ sizeClass: sizeMap[size] || 'team-flag--medium' })
    }
  },

  /**
   * 组件方法
   */
  methods: {}
})
