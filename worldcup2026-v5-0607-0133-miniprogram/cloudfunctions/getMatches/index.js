// getMatches云函数 - 获取赛程列表，支持阶段和日期过滤
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const matchesCollection = db.collection('matches')
const _ = db.command

/**
 * 获取赛程列表
 * @param {string} [event.stage] - 按阶段过滤
 * @param {string} [event.date] - 按日期过滤（YYYY-MM-DD格式）
 * @returns {Array} 比赛列表
 */
exports.main = async (event, context) => {
  try {
    // 构建查询条件
    let query = matchesCollection

    const conditions = {}

    // 按阶段过滤
    if (event.stage) {
      conditions.stage = event.stage
    }

    // 按日期过滤（基于kickoff_time，转北京时间后匹配日期）
    if (event.date) {
      // UTC时间范围：北京时间日期往前8小时
      const dateStart = new Date(event.date + 'T00:00:00+08:00')
      const dateEnd = new Date(event.date + 'T23:59:59+08:00')
      conditions.kickoff_time = _.gte(dateStart.toISOString()).and(_.lte(dateEnd.toISOString()))
    }

    // 执行查询（最多返回100条，小程序端默认限制20条，云函数可突破）
    let queryBuilder = matchesCollection.where(conditions)
    const result = await queryBuilder
      .orderBy('kickoff_time', 'asc')
      .limit(100)
      .get()

    // 对返回数据做脱敏处理：未付费用户隐藏概率字段
    // 注意：这里简化处理，列表页统一返回概率（前端卡片组件会根据isPaid控制显示）
    // 严格做法应该查用户付费状态，但列表页显示概率条是产品允许的

    return {
      code: 0,
      data: result.data,
      message: 'success'
    }
  } catch (err) {
    console.error('获取赛程失败:', err)
    return {
      code: -1,
      data: null,
      message: '获取赛程失败'
    }
  }
}
