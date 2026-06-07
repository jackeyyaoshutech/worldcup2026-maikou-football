# PRD：2026世界杯预测助手「麦扣足球」

**版本**：v2.0  
**作者**：许清楚（Xu）  
**日期**：2026-06-02  
**技术栈**：微信小程序 + 云开发（云数据库 + 云函数 + 微信支付）

---

## 一、产品概述

「麦扣足球」是2026美加墨世界杯AI预测助手小程序。覆盖48支球队、104场比赛，提供AI概率预测、实时比分同步、积分榜/射手榜/助攻榜、球队详情、排行榜竞猜和奖品激励。

### 核心能力

| 模块 | 功能 |
|------|------|
| 积分榜 | 12组实时排名，点击进入小组详情 |
| 赛程 | 分组筛选+搜索，实时比分，付费解锁预测 |
| 赛事信息 | 射手榜/助攻榜、48队全排名、小组领跑者、新闻列表 |
| 球队详情 | FIFA排名、小组战绩、主教练、进球球员、红黄牌、伤停、场均统计、核心阵容、赛程 |
| 我的 | 预测统计、付费解锁(¥6.90)、排行榜(付费·≥10场)、管理后台(隐藏入口) |
| 竞猜奖品 | 一等奖吉祥物套装、二等奖TRIONDA比赛用球、三等奖运动背包 |

---

## 二、页面架构

| 页面 | TabBar | 路由 | 说明 |
|------|:---:|------|------|
| 积分榜 | 首页 | `pages/groups/groups` | 12组排名卡片+轮播新闻 |
| 赛程 | 赛程 | `pages/schedule/schedule` | 分组筛选+搜索+比赛列表 |
| 赛事信息 | 赛事信息 | `pages/knockout/knockout` | 射手/助攻榜+48队排名+新闻 |
| 我的 | 我的 | `pages/my/my` | 预测统计+排行榜+支付+管理员入口 |
|  | - | `pages/group-detail/group-detail` | 小组详情(球队卡片+赛程) |
|  | - | `pages/team-detail/team-detail` | 球队详情(阵容/数据/赛程) |
|  | - | `pages/detail/detail` | 比赛详情(概率/赔率/预测) |
|  | - | `pages/news-detail/news-detail` | 新闻详情+奖品展示 |
|  | - | `pages/admin/admin` | 管理后台(5次点击隐藏入口) |

---

## 三、数据库集合

| 集合 | 数据来源 | 说明 |
|------|---------|------|
| `matches` | syncMatchData(api-football) → 客户端 `_patchFromCloud` | 比赛比分/状态 |
| `standings` | syncMatchData(api-football) | 小组排名 |
| `scorers` | syncMatchData(api-football) | 射手榜/助攻榜 |
| `teams` | syncTeamData + syncMatchData聚合 + syncTeamSquads | 球队数据(教练/阵容/射手/红黄牌/伤病) |
| `users` | login云函数 | 用户信息(openid/nickname/付费状态) |
| `user_predictions` | savePrediction云函数 | 用户预测记录 |
| `data_verification` | verifyData云函数 | 多源数据交叉验证记录 |

---

## 四、数据源架构

### 主源：api-football.com (FIFA授权)
- 密钥：`595cc7782cb72c7389e253b647b34f8a`
- 端点：`v3.football.api-sports.io`
- 限制：世界杯6/11开幕前无数据

### 备源：football-data.org
- 密钥：`8b9505f2018f45f2bdf7c3a7086fd12b`
- 端点：`api.football-data.org/v4`
- 当前可用：球队阵容、比赛数据(开幕后)

### 新闻源：腾讯新闻
- 轮播图 + 新闻列表来自腾讯新闻真实URL
- verifyData云函数交叉验证(腾讯+新浪+CCTV)

### Fallback链路
```
api-football → football-data.org → football-data.org v2
                                     ↓
                            verifyData (新闻媒体交叉验证)
```

---

## 五、云函数清单

| 函数 | 触发 | 频率 | 职责 |
|------|------|:---:|------|
| `syncMatchData` | 定时 | 45min | 同步比赛+排名+射手+聚合各队射手/红黄牌→teams |
| `syncTeamData` | 定时 | 2h | 从standings同步数据到teams(保留已有数据) |
| `syncTeamSquads` | 定时+手动 | 1h | 从football-data.org拉取48队完整球员名单 |
| `syncTeamStats` | 定时 | 2h | 从api-football获取各队红黄牌统计 |
| `calcPrediction` | 定时 | 45min | AI预测模型计算胜率+赔率 |
| `verifyData` | 定时 | 4h | 多源数据交叉验证(腾讯+新浪+CCTV) |
| `getLeaderboard` | 客户端 | - | 排行榜：付费用户×≥10场预测×准确率排序 |
| `getTeamDetail` | 客户端 | - | 实时获取球队阵容+射手(football-data.org) |
| `login` | 客户端 | - | 微信登录/openid获取 |
| `pay` / `payCallback` | 客户端 | - | 微信支付 ¥6.90 |
| `savePrediction` | 客户端 | - | 保存用户预测 |
| `getMatches` / `getMatchDetail` | 客户端 | - | 比赛数据查询 |
| `getAdminStats` / `getAdminDetails` | 客户端 | - | 管理后台数据面板 |
| `seedMatches` | 手动 | - | 导入种子比赛数据 |
| `fetchNewsContent` | 客户端 | - | 抓取腾讯新闻正文 |

---

## 六、设计规范

| 规范 | 说明 |
|------|------|
| 配色 | 蓝色深色主题(#0b1422底, #c8a55e金) |
| 字体 | 小字居中、纯文字 |
| 图标 | 禁用emoji，纯文字标签 |
| 交互 | GitHub频繁小提交、截图反馈UI |
| 管理后台 | 连续点击「预测仅供参考」5次进入 |

---

## 七、待解决问题

| # | 问题 | 状态 |
|---|------|:--:|
| 1 | api-football 2026世界杯数据暂无（6/11开幕） | ⚠️ football-data.org备源已配置 |
| 2 | 球员名单静态数据不准确 | ⚠️ syncTeamSquads超时，待开幕式后football-data.org数据完整 |
| 3 | 伤病数据无免费API源 | ⚠️ 手动更新或付费订阅 |
| 4 | 微信支付商户号待申请 | ❌ |
| 5 | GitHub仓库推送(token零权限) | ❌ 需重新生成带repo scope的token |

---

*PRD END — v2.0 | 2026-06-02*
