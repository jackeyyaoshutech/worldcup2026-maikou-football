# 2026世界杯预测助手「麦扣足球」· 微信小程序

## 项目概览

48队×104场比赛的AI预测小程序。积分榜、赛程、球队详情、排行榜、竞猜奖品。

### TabBar导航

| Tab | 页面 | 功能 |
|-----|------|------|
| 积分榜 | `pages/groups/groups` | 12组排名+轮播新闻(腾讯真实新闻) |
| 赛程 | `pages/schedule/schedule` | 分组筛选+搜索+比赛列表 |
| 赛事信息 | `pages/knockout/knockout` | 射手榜/助攻榜/48队排名/新闻 |
| 我的 | `pages/my/my` | 预测统计+排行榜+付费+管理员 |

### 子页面

| 页面 | 入口 | 功能 |
|------|------|------|
| `group-detail` | 积分榜→点击小组 | 组内排名+球队卡片+赛程 |
| `team-detail` | 球队名→点击 | FIFA排名+阵容+进球+红黄牌+伤停+赛程 |
| `detail` | 比赛→点击 | 胜率/赔率/预测推荐 |
| `news-detail` | 新闻→点击 | 新闻全文+奖品展示 |
| `admin` | 我的→点5次footer | 管理后台(数据面板+手动同步) |

### 项目结构

```
miniprogram/
├── app.js / app.json / app.wxss
├── pages/          # 11个页面
├── utils/          # data.js(球队/赛程) predict.js(AI模型) constants.js
├── cloudfunctions/ # 16个云函数
└── images/prizes/  # 奖品图片
```

### 数据流

```
api-football(football-data.org备源) → syncMatchData(45min) → cloud DB
    ↓                                                    ↓
  matches/standings/scorers/teams              客户端 _patchFromCloud
```

### 设计原则

- 蓝色深色主题(#0b1422)，金色点缀(#c8a55e)
- 纯文字、小字居中，无图标无emoji
- 所有数据来自网络API，无模拟数据
- 管理后台隐藏入口(连续点击5次footer文字)

---

*麦扣足球 · v2.0 · 2026-06-02*
