// calcPrediction云函数 - 计算用户预测正确率
// 读取已结束比赛的实际结果，与 user_predictions 集合中的用户预测比对
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const matchesCollection = db.collection('matches')
const userPredsCollection = db.collection('user_predictions')

/**
 * 计算预测结果
 * 1. 查询所有已结束比赛
 * 2. 比对每场比赛的用户预测与实际结果
 * 3. 更新 user_predictions 的 is_correct 字段
 * 4. 返回预测统计数据
 */
exports.main = async (event, context) => {
  try {
    // 查询已结束的比赛
    const finishedMatches = await matchesCollection.where({
      status: 'finished'
    }).get()

    if (finishedMatches.data.length === 0) {
      return { code: 0, data: { total: 0, correct: 0, accuracy: 0 }, message: '暂无已结束比赛' }
    }

    // 构建 match_id → actualResult 映射
    const resultMap = {}
    finishedMatches.data.forEach(m => {
      if (!m.match_id) return
      let actual = 'draw'
      if (m.home_score > m.away_score) actual = 'home'
      else if (m.home_score < m.away_score) actual = 'away'
      resultMap[m.match_id] = actual
    })

    let totalPredictions = 0
    let correctPredictions = 0

    // 分批处理所有用户预测记录
    const batchSize = 100
    let skip = 0
    let hasMore = true

    while (hasMore) {
      const preds = await userPredsCollection.limit(batchSize).skip(skip).get()
      if (preds.data.length === 0) { hasMore = false; break }

      for (const pred of preds.data) {
        const actual = resultMap[pred.match_id]
        if (!actual) continue   // 该比赛尚未结束，跳过

        const isCorrect = pred.prediction === actual

        // 更新 is_correct 字段（未设置的才更新，避免重复覆盖）
        if (pred.is_correct === undefined) {
          await userPredsCollection.doc(pred._id).update({
            data: {
              actual_result: actual,
              is_correct: isCorrect,
              updated_at: db.serverDate()
            }
          }).catch(() => {})  // 单条失败不中断
        }

        totalPredictions++
        if (isCorrect) correctPredictions++
      }

      skip += preds.data.length
      if (preds.data.length < batchSize) hasMore = false
    }

    return {
      code: 0,
      data: {
        total: totalPredictions,
        correct: correctPredictions,
        accuracy: totalPredictions > 0
          ? Math.round((correctPredictions / totalPredictions) * 100)
          : 0
      },
      message: 'success'
    }
  } catch (err) {
    console.error('计算预测失败:', err)
    return {
      code: -1,
      data: null,
      message: '计算预测失败：' + err.message
    }
  }
}
