// getMatchDetail云函数 - 获取比赛详情，校验付费状态
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const matchesCollection = db.collection('matches')
const usersCollection = db.collection('users')

/**
 * 获取比赛详情
 * 1. 查询比赛数据（通过 match_id 字段匹配）
 * 2. 查询用户付费状态
 * 3. 未付费且非免费比赛，隐藏概率和赔率字段
 * @param {string} event.matchId - 比赛ID（match_id 字段值）
 * @returns {object} 比赛详情（含is_locked字段）
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  const matchId = event.matchId

  if (!matchId) {
    return {
      code: -1,
      data: null,
      message: '缺少比赛ID参数'
    }
  }

  try {
    // 查询比赛数据 —— 通过 match_id 字段匹配，不是 MongoDB _id
    const matchRes = await matchesCollection.where({ match_id: matchId }).limit(1).get()
    if (matchRes.data.length === 0) {
      return {
        code: -1,
        data: null,
        message: '比赛不存在'
      }
    }
    const match = matchRes.data[0]

    // 查询用户付费状态
    let isPaid = false
    try {
      const userRes = await usersCollection.where({ _openid: openid }).get()
      if (userRes.data.length > 0) {
        isPaid = userRes.data[0].is_paid || false
      }
    } catch (err) {
      console.error('查询用户状态失败:', err)
    }

    // 判断是否锁定
    const isLocked = !match.is_free && !isPaid

    // 如果锁定，隐藏概率和赔率字段
    if (isLocked) {
      match.home_win_prob = null
      match.draw_prob = null
      match.away_win_prob = null
      match.home_odds = null
      match.draw_odds = null
      match.away_odds = null
      match.recommendation = null
    }

    // 添加is_locked标记
    match.is_locked = isLocked

    return {
      code: 0,
      data: match,
      message: 'success'
    }
  } catch (err) {
    console.error('获取比赛详情失败:', err)
    return {
      code: -1,
      data: null,
      message: '获取比赛详情失败'
    }
  }
}
