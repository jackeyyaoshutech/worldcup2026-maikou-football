// calcPrediction云函数 - 计算预测结果，对比推荐与实际结果
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const matchesCollection = db.collection('matches')
const predictionsCollection = db.collection('predictions')
const _ = db.command

/**
 * 计算预测结果
 * 1. 查询所有已结束比赛
 * 2. 对比recommendation和实际结果
 * 3. 更新predictions集合的is_correct字段
 * 4. 返回预测统计数据
 */
exports.main = async (event, context) => {
  try {
    // 查询已结束的比赛
    const finishedMatches = await matchesCollection.where({
      status: 'finished'
    }).get()

    let totalPredictions = 0
    let correctPredictions = 0

    for (const match of finishedMatches.data) {
      // 判断实际结果
      let actualResult = 'draw'
      if (match.home_score > match.away_score) {
        actualResult = 'home'
      } else if (match.home_score < match.away_score) {
        actualResult = 'away'
      }

      // 对比推荐结果
      const isCorrect = match.recommendation === actualResult

      // 更新或创建预测记录
      const existPred = await predictionsCollection.where({
        match_id: match.match_id
      }).get()

      if (existPred.data.length > 0) {
        await predictionsCollection.doc(existPred.data[0]._id).update({
          data: {
            actual_result: actualResult,
            is_correct: isCorrect,
            updated_at: db.serverDate()
          }
        })
      } else {
        await predictionsCollection.add({
          data: {
            match_id: match.match_id,
            home_team: match.home_team,
            away_team: match.away_team,
            recommendation: match.recommendation,
            actual_result: actualResult,
            is_correct: isCorrect,
            created_at: db.serverDate(),
            updated_at: db.serverDate()
          }
        })
      }

      totalPredictions++
      if (isCorrect) correctPredictions++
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
      message: '计算预测失败'
    }
  }
}
