# 麦扣足球 · 设计规范 v2.1

## 设计原则
- 极简 UI：无图标优先、纯文字、小字居中
- 深色主题：默认蓝色深色底（#0b1422），可选红/绿切换
- 统一排版：28rpx 正文、22-24rpx 辅助、圆角卡片

## 主题配色
| 主题 | 底色 | 强调色 | 文字 |
|------|------|--------|------|
| 荣耀球场(蓝) | #0b1422 | #c8a55e | #e2e8f4 |
| 红色风暴 | #faf5f0 | #c0392b | #1a0a08 |
| 绿茵传奇 | #f2f7f2 | #1e8449 | #0a1a0a |

## 页面架构
| 页面 | 路径 | 功能 |
|------|------|------|
| 积分榜 | pages/groups/groups | 12小组积分榜 + 轮播新闻 |
| 赛程 | pages/schedule/schedule | 完整赛程 + 筛选 + 预测 |
| 赛事信息 | pages/knockout/knockout | 射手榜 + 助攻榜 + 排名 + 新闻 |
| 我的 | pages/my/my | 用户信息 + 付费 + 排行榜 + 主题 |
| 详情 | pages/detail/detail | 比赛详情 + AI预测 + 赔率 |
| 球队 | pages/team-detail/team-detail | 球队阵容 + 数据 |
| 新闻 | pages/news-detail/news-detail | 新闻详情阅读 |
| 新闻原文 | pages/news-reader/news-reader | 云函数代理阅读原文 |
| 管理 | pages/admin/admin | 数据同步 + 用户管理 |

## 云函数列表
- login: 微信登录
- pay: 微信支付
- savePrediction: 保存预测
- getLeaderboard: 排行榜（付费≥10预测）
- calcPrediction: 计算预测结果
- syncMatchData: 同步比赛数据
- syncTeamData: 同步球队数据
- syncTeamStats: 同步纪律数据
- syncTeamSquads: 同步球员名单
- fetchNewsContent: 新闻内容代理

## 排行榜规则
- 仅付费用户上榜
- 至少 10 次预测
- 准确率排序
- 1/2/3 等奖各 1 人
- 同分随机抽选
