// constants.js - 全局常量定义

/** 比赛状态枚举 */
const MATCH_STATUS = {
  UPCOMING: 'upcoming',   // 未开始
  LIVE: 'live',           // 进行中
  FINISHED: 'finished'    // 已结束
}

/** 比赛阶段枚举 */
const MATCH_STAGE = {
  GROUP: 'group',                 // 小组赛
  ROUND_OF_16: 'round_of_16',    // 16强
  QUARTER: 'quarter',             // 8强
  SEMI: 'semi',                   // 半决赛
  THIRD_PLACE: 'third_place',    // 季军赛
  FINAL: 'final'                  // 决赛
}

/** 预测类型枚举 */
const PREDICTION_TYPE = {
  HOME: 'home',   // 主队胜
  DRAW: 'draw',   // 平局
  AWAY: 'away'    // 客队胜
}

/** 支付金额（单位：分）9.9元 = 990分 */
const PAY_AMOUNT = 990

/** 免费查看比赛数量 */
const FREE_MATCH_COUNT = 3

/** 阶段中文映射 */
const STAGE_LABELS = {
  [MATCH_STAGE.GROUP]: '小组赛',
  [MATCH_STAGE.ROUND_OF_16]: '1/8决赛',
  [MATCH_STAGE.QUARTER]: '1/4决赛',
  [MATCH_STAGE.SEMI]: '半决赛',
  [MATCH_STAGE.THIRD_PLACE]: '季军赛',
  [MATCH_STAGE.FINAL]: '决赛'
}

/** 状态中文映射 */
const STATUS_LABELS = {
  [MATCH_STATUS.UPCOMING]: '未开始',
  [MATCH_STATUS.LIVE]: '进行中',
  [MATCH_STATUS.FINISHED]: '已结束'
}

/** 小组赛分组标签 */
const GROUP_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

module.exports = {
  MATCH_STATUS,
  MATCH_STAGE,
  PREDICTION_TYPE,
  PAY_AMOUNT,
  FREE_MATCH_COUNT,
  STAGE_LABELS,
  STATUS_LABELS,
  GROUP_LABELS
}
