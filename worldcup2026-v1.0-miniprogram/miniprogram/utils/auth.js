// auth.js - 用户认证与授权工具

/**
 * 检查用户是否已登录
 * @returns {boolean} 是否已登录
 */
function isLoggedIn() {
  const app = getApp()
  return app.globalData.isLoggedIn === true
}

/**
 * 检查用户是否已付费
 * @returns {boolean} 是否已付费
 */
function isPaid() {
  const app = getApp()
  return app.globalData.isPaid === true
}

/**
 * 检查用户是否可以查看某场比赛详情
 * @param {object} match - 比赛对象
 * @returns {boolean} 是否有权限查看
 */
function canViewMatch(match) {
  // 免费比赛，所有人可看
  if (match.is_free) return true
  // 付费用户可看所有比赛
  if (isPaid()) return true
  // 未付费且非免费比赛，不可查看
  return false
}

/**
 * 获取用户信息（头像、昵称）
 * 如果本地没有缓存，则从微信获取
 * @returns {Promise<object|null>} 用户信息对象
 */
async function getUserInfo() {
  const app = getApp()
  // 已有缓存直接返回
  if (app.globalData.userInfo) {
    return app.globalData.userInfo
  }

  try {
    const res = await wx.getUserProfile({
      desc: '用于展示用户资料'
    })
    const userInfo = res.userInfo
    app.globalData.userInfo = userInfo
    return userInfo
  } catch (err) {
    console.error('获取用户信息失败:', err)
    return null
  }
}

/**
 * 重新登录刷新用户状态
 * @returns {Promise<boolean>} 是否登录成功
 */
async function refreshLogin() {
  const app = getApp()
  try {
    const res = await wx.cloud.callFunction({ name: 'login' })
    const result = res.result
    if (result.code === 0) {
      app.globalData.openid = result.data.openid
      app.globalData.isPaid = result.data.is_paid
      app.globalData.isLoggedIn = true
      return true
    }
    return false
  } catch (err) {
    console.error('刷新登录失败:', err)
    return false
  }
}

module.exports = {
  isLoggedIn,
  isPaid,
  canViewMatch,
  getUserInfo,
  refreshLogin
}
