# 麦扣足球 — 系统架构

> 版本：v2.0 | 日期：2026-06-02

---

## 数据流

```
┌──────────────────────────────────────────────────────────┐
│                      数据源层                              │
│  api-football.com (主)  football-data.org (备)  腾讯新闻   │
│       │                       │                    │      │
│       └─────── fallback ──────┘                    │      │
│               │                                    │      │
└───────────────┼────────────────────────────────────┼──────┘
                ▼                                    ▼
┌───────────────────────────┐           ┌──────────────────┐
│    syncMatchData (45min)   │           │   verifyData      │
│    ✓ 比赛比分              │           │   (每4h交叉验证)   │
│    ✓ 小组排名              │           └──────────────────┘
│    ✓ 射手榜/助攻榜          │
│    ✓ 聚合进球球员→teams    │
│    ✓ 聚合红黄牌→teams      │
├───────────────────────────┤
│    syncTeamSquads (1h)     │
│    ✓ 48队完整阵容          │
├───────────────────────────┤
│    syncTeamData (2h)       │
│    ✓ standings→teams同步   │
├───────────────────────────┤
│    calcPrediction (45min)  │
│    ✓ AI胜率/赔率计算       │
└───────────┬───────────────┘
            ▼
┌───────────────────────────────────────┐
│          云数据库 (7集合)               │
│  matches │ standings │ scorers │      │
│  teams   │ users     │ user_predictions │
│  data_verification                    │
└───────────┬───────────────────────────┘
            ▼
┌───────────────────────────────────────┐
│          客户端 (11页面)               │
│  积分榜 ←→ 小组详情 ←→ 球队详情        │
│  赛程   ←→ 比赛详情                    │
│  赛事信息(射手+排名+新闻)              │
│  我的(预测+排行榜+支付+管理)           │
└───────────────────────────────────────┘
```

## 页面数据依赖

| 页面 | 静态数据 | 云端数据 | patch |
|------|:---:|:---:|:---:|
| groups | calcStandings(MATCHES) | standings集合 | - |
| group-detail | calcStandings + TEAMS | teams集合(loadTeamExtras) | - |
| team-detail | TEAMS(阵容/教练) | teams集合 + getTeamDetail | - |
| schedule | MATCHES | - | - |
| detail | MATCHES + predict.js | matches集合(_patchFromCloud) | ✅ |
| knockout | - | scorers + standings集合 | - |
| my | preds local | getLeaderboard云函数 | - |

## API Fallback

```
syncMatchData
  → api-football (v3.football.api-sports.io)
    → 失败 → football-data.org (api.football-data.org/v4)
      → 失败 → football-data.org v2
        → 全部失败 → 返回 null (不影响现有数据)
```

## 关键技术决策

| 决策 | 理由 |
|------|------|
| TEAMS静态种子兜底 | 云函数未部署/超时时页面不空白 |
| _patchFromCloud覆盖比分 | 静态比分null→云端真实数据覆盖 |
| emoji全面禁用 | 用户偏好极简纯文字设计 |
| 多源API + fallback | 避免单点故障 |
| football-data.org作为当前主源 | api-football 2026数据6/11才上线 |

---

*架构文档 v2.0 END*
