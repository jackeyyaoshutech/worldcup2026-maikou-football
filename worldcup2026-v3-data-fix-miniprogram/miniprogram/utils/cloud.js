// cloud.js - 云函数调用封装

/**
 * 统一调用云函数的封装
 * @param {string} name - 云函数名称
 * @param {object} data - 传递给云函数的参数
 * @returns {Promise<any>} 云函数返回的data字段
 * @throws {Error} 当云函数返回code非0时抛出错误
 */
async function callCloudFunction(name, data = {}) {
  try {
    const res = await wx.cloud.callFunction({
      name,
      data
    })
    const result = res.result
    // 统一返回格式：{ code: 0, data: Any, message: "success" }
    if (result.code === 0) {
      return result.data
    } else {
      const errMsg = result.message || '请求失败，请稍后重试'
      throw new Error(errMsg)
    }
  } catch (err) {
    // 如果是我们抛出的业务错误，直接传递
    if (err.message && err.message !== 'request:fail') {
      throw err
    }
    // 网络或系统错误
    console.error(`云函数[${name}]调用失败:`, err)
    throw new Error('网络异常，请稍后重试')
  }
}

/**
 * 登录云函数
 * @returns {Promise<{openid: string, is_paid: boolean, is_new: boolean}>}
 */
async function login() {
  return await callCloudFunction('login')
}

/**
 * 获取赛程列表
 * @param {object} params - 查询参数
 * @param {string} [params.stage] - 比赛阶段过滤
 * @param {string} [params.date] - 日期过滤
 * @returns {Promise<Array>} 比赛列表
 */
async function getMatches(params = {}) {
  return await callCloudFunction('getMatches', params)
}

/**
 * 获取比赛详情
 * @param {string} matchId - 比赛ID
 * @returns {Promise<object>} 比赛详情（含is_locked字段）
 */
async function getMatchDetail(matchId) {
  return await callCloudFunction('getMatchDetail', { matchId })
}

/**
 * 发起支付
 * @returns {Promise<object>} 微信支付参数
 */
async function pay() {
  return await callCloudFunction('pay')
}

/**
 * 同步比赛数据（管理员用）
 * @returns {Promise<object>} 同步结果
 */
async function syncMatchData() {
  return await callCloudFunction('syncMatchData')
}

/**
 * 计算预测结果
 * @returns {Promise<object>} 计算结果
 */
async function calcPrediction() {
  return await callCloudFunction('calcPrediction')
}

/**
 * 获取排行榜
 * @returns {Promise<Array>} TOP 100 排行榜
 */
async function getLeaderboard() {
  return await callCloudFunction('getLeaderboard')
}

module.exports = {
  callCloudFunction,
  login,
  getMatches,
  getMatchDetail,
  pay,
  syncMatchData,
  calcPrediction,
  getLeaderboard
}
