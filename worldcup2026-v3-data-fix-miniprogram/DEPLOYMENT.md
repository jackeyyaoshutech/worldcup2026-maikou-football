# 麦扣足球 — 部署指南

> 版本：v2.0 | 日期：2026-06-02

---

## 一、前置条件

| 条件 | 说明 | 状态 |
|------|------|:--:|
| 微信开发者账号 | 已注册 | ✅ |
| AppID | `project.config.json` 中配置 | ✅ |
| 云开发环境 | 已开通 | ✅ |
| api-football密钥 | `595cc7782cb72c7389e253b647b34f8a` | ✅ |
| football-data.org密钥 | `8b9505f2018f45f2bdf7c3a7086fd12b` | ✅ |
| 微信支付商户号 | 待申请 | ❌ |
| GitHub仓库 | `jackeyyaoshutech/麦扣足球` | ⚠️ 需新Token |

---

## 二、云函数部署清单

全部16个云函数，部署顺序建议：

### 第一批：基础服务
- [ ] `login` — 微信登录
- [ ] `getMatches` — 赛程查询
- [ ] `getMatchDetail` — 比赛详情
- [ ] `pay` + `payCallback` — 微信支付

### 第二批：数据同步（核心）
- [ ] `syncMatchData` — 比赛+排名+射手+球队聚合（45min定时器）
- [ ] `syncTeamData` — 球队战绩同步（2h定时器）
- [ ] `syncTeamSquads` — 球员名单同步（1h定时器，超时设为120s）
- [ ] `syncTeamStats` — 红黄牌统计（2h定时器）
- [ ] `calcPrediction` — AI预测计算（45min定时器）
- [ ] `verifyData` — 多源交叉验证（4h定时器）

### 第三批：业务功能
- [ ] `getLeaderboard` — 排行榜
- [ ] `getTeamDetail` — 球队详情实时查询
- [ ] `savePrediction` — 保存预测
- [ ] `getAdminStats` + `getAdminDetails` — 管理后台
- [ ] `seedMatches` — 种子数据导入
- [ ] `fetchNewsContent` — 新闻抓取

### 超时设置
以下函数需要在云开发控制台手动设置超时：
- `syncTeamSquads`：**120秒**（48队API调用）
- `syncMatchData`：**60秒**（默认）

---

## 三、数据库集合

| 集合 | 权限 |
|------|------|
| `matches` | 所有用户可读 |
| `standings` | 所有用户可读 |
| `scorers` | 所有用户可读 |
| `teams` | 所有用户可读 |
| `users` | 仅创建者可写 |
| `user_predictions` | 仅创建者可写 |
| `data_verification` | 仅管理端 |

---

## 四、API密钥位置

| 密钥 | 文件 |
|------|------|
| api-football主钥 | `cloudfunctions/syncMatchData/constants.js` |
| football-data.org备钥 | `cloudfunctions/syncMatchData/constants.js` |
| 腾讯新闻 | 无需密钥(公开URL) |

---

## 五、验证清单

- [ ] 积分榜：12组正常显示
- [ ] 小组详情：球队卡片含教练/进球/红黄牌/伤停
- [ ] 球队详情：阵容/射手/统计正常
- [ ] 赛程页：搜索/筛选正常
- [ ] 赛事信息：射手榜/助攻榜/48队排名/新闻
- [ ] 我的页面：付费解锁/排行榜/免责声明
- [ ] 竞猜新闻：三张奖品图+规则
- [ ] 管理后台：5次点击进入+所有按钮可用

---

## 六、回滚

备份位置：`Claw/backups/worldcup2026-v1.0-miniprogram/`

Git命令（需在终端执行）：
```bash
cd "D:\软件\workbuddy工作空间\deliverables\worldcup2026"
git tag v1.0-stable
git checkout v1.0-stable  # 回滚
```

---

*部署指南 END*
