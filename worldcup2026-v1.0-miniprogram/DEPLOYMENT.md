# 2026世界杯预测助手 — 部署指南

> 版本：v1.0 | 日期：2026-05-28

---

## 一、前置条件

| 条件 | 说明 |
|------|------|
| 微信开发者账号 | 已注册的微信小程序开发者账号 |
| AppID | 在微信公众平台获取，替换 `project.config.json` 中的 `wx0000000000000000` |
| 云开发环境 | 在微信开发者工具中开通云开发，获取环境ID |
| 微信支付商户号 | 如需线上支付，需在微信支付平台申请商户号 |
| 微信开发者工具 | 下载最新稳定版 [开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html) |

---

## 二、项目结构说明

```
miniprogram/
├── app.js                     # 入口：初始化云开发 + 自动登录
├── app.json                   # 全局配置：路由、TabBar、云开发开关
├── app.wxss                   # 全局样式（深色主题）
├── project.config.json        # 开发工具配置
├── sitemap.json               # 索引配置
│
├── pages/                     # 页面
│   ├── index/                 # 赛程列表页（首页）
│   ├── detail/                # 比赛详情页（含概率、赔率、预测对比）
│   ├── my/                    # 我的页面（统计、付费状态）
│   └── pay-result/            # 支付结果页
│
├── components/                # 组件
│   ├── match-card/            # 赛程卡片组件
│   ├── prob-bar/              # 概率条组件
│   ├── team-flag/             # 球队旗帜组件
│   └── lock-mask/             # 付费锁定遮罩组件
│
├── utils/                     # 工具库
│   ├── constants.js           # 全局常量（状态、阶段、金额等）
│   ├── format.js              # 格式化（时间、阶段名、赔率）
│   ├── cloud.js               # 云函数调用封装
│   ├── auth.js                # 登录状态管理
│   └── payment.js             # 微信支付封装
│
└── cloudfunctions/            # 云函数
    ├── login/                 # 微信登录 → 获取openid + upsert用户
    ├── getMatches/            # 查询赛程列表（支持筛选）
    ├── getMatchDetail/        # 查询比赛详情（含权限校验）
    ├── pay/                   # 微信支付统一下单
    ├── payCallback/           # 支付回调 → 更新付费状态
    ├── syncMatchData/         # 定时同步赛程数据 + 种子数据
    └── calcPrediction/        # 批量计算预测正确率
```

---

## 三、部署步骤

### 步骤 1：创建云开发环境

1. 打开微信开发者工具 → 新建项目 → 输入 AppID
2. 点击「云开发」按钮 → 开通云开发
3. 创建环境，命名如 `worldcup2026-prod`
4. 记录环境ID（形如 `worldcup2026-prod-xxxxx`）

### 步骤 2：配置环境ID

打开 `app.js`，将 `YOUR_ENV_ID` 替换为实际的云开发环境ID：

```js
wx.cloud.init({
  env: 'worldcup2026-prod-xxxxx', // 替换为你的环境ID
  traceUser: true
})
```

### 步骤 3：创建数据库集合

在云开发控制台 → 数据库，创建以下3个集合：

| 集合名 | 权限设置 | 说明 |
|--------|---------|------|
| `matches` | 所有用户可读，仅创建者可写 | 比赛数据 |
| `users` | 所有用户可读，仅创建者可写 | 用户数据 |
| `predictions` | 所有用户可读，仅创建者可写 | 预测记录 |

> ⚠️ 权限建议：生产环境中 `matches` 应设为"仅管理端可写"，`users` 和 `predictions` 建议使用自定义安全规则。

### 步骤 4：初始化种子数据

1. 右键 `cloudfunctions/syncMatchData` → 上传并部署（云端安装依赖）
2. 部署完成后，在云开发控制台 → 云函数 → 手动调用 `syncMatchData`
3. 检查 `matches` 集合是否已写入64场比赛数据

### 步骤 5：部署全部云函数

依次右键每个云函数目录 → 「上传并部署：云端安装依赖」：

- [ ] `login`
- [ ] `getMatches`
- [ ] `getMatchDetail`
- [ ] `pay`
- [ ] `payCallback`
- [ ] `syncMatchData`
- [ ] `calcPrediction`

### 步骤 6：配置定时触发器

在云开发控制台 → 云函数 → `syncMatchData` → 定时触发器，配置：

```json
{
  "triggers": [
    {
      "name": "syncTimer",
      "type": "timer",
      "config": "0 */5 * * * * *"
    }
  ]
}
```

> 每5分钟同步一次比赛状态。世界杯期间建议保留，赛后可关闭。

### 步骤 7：替换 AppID

打开 `project.config.json`，替换 `appid`：

```json
{
  "appid": "你的AppID"
}
```

### 步骤 8：预览测试

1. 在开发者工具中点击「预览」
2. 扫码在手机端测试
3. 验证核心流程：
   - [ ] 赛程列表正常显示
   - [ ] 前3场可免费查看预测
   - [ ] 第4场起显示锁定遮罩
   - [ ] 点击解锁可发起支付（沙箱环境）
   - [ ] 支付成功后解锁全部预测
   - [ ] "我的"页面显示统计数据

---

## 四、微信支付接入步骤

### 4.1 前期准备

1. **申请微信支付商户号**
   - 前往 [微信支付商户平台](https://pay.weixin.qq.com/) 注册
   - 需要营业执照（企业或个体工商户）
   - 审核周期约1-3个工作日

2. **绑定小程序与商户号**
   - 在微信支付商户平台 → 产品中心 → AppID账号管理 → 关联AppID
   - 在微信公众平台 → 微信支付 → 绑定商户号

3. **获取支付密钥**
   - 商户平台 → 账户中心 → API安全 → 设置API密钥
   - 记录商户号（mchId）和API密钥

### 4.2 云支付配置

微信云开发内置了 `cloud.cloudPay.unifiedOrder`，可直接在云函数中调用，无需自建签名服务。

1. 在云开发控制台 → 设置 → 全局设置 → 关联微信支付商户号
2. 输入商户号并确认绑定
3. `pay` 云函数中的 `cloud.cloudPay.unifiedOrder` 会自动使用绑定的商户号

### 4.3 代码配置

在 `cloudfunctions/pay/index.js` 中确认以下参数：

```js
// 如果使用子商户模式，填写 subMchId
subMchId: '',  // 非子商户留空

// 支付回调函数名需与实际部署的云函数名一致
functionName: 'payCallback'
```

### 4.4 沙箱测试

1. 微信支付提供沙箱环境用于测试
2. 在开发者工具中测试支付流程
3. 确认 `payCallback` 云函数正确接收回调并更新 `users.is_paid`

---

## 五、数据库设计说明

### 5.1 matches 集合（比赛数据）

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `_id` | String | ✅ | 比赛唯一ID，如 `G-A-01` |
| `stage` | String | ✅ | 阶段：`group`/`round_of_16`/`quarter`/`semi`/`third_place`/`final` |
| `group` | String | ❌ | 小组名 A-H，淘汰赛为空 |
| `home_team` | String | ✅ | 主队名称 |
| `away_team` | String | ✅ | 客队名称 |
| `home_flag` | String | ❌ | 主队国旗（emoji或URL） |
| `away_flag` | String | ❌ | 客队国旗 |
| `kickoff_time` | String | ✅ | 开赛时间（ISO 8601 UTC） |
| `status` | String | ✅ | `upcoming`/`live`/`finished` |
| `home_score` | Number | ❌ | 主队得分（未开始为null） |
| `away_score` | Number | ❌ | 客队得分（未开始为null） |
| `home_win_prob` | Number | ✅ | 主胜概率（0-100整数） |
| `draw_prob` | Number | ✅ | 平局概率 |
| `away_win_prob` | Number | ✅ | 客胜概率 |
| `home_odds` | Number | ✅ | 主胜赔率（2位小数） |
| `draw_odds` | Number | ✅ | 平局赔率 |
| `away_odds` | Number | ✅ | 客胜赔率 |
| `recommendation` | String | ✅ | `home`/`draw`/`away` |
| `is_free` | Boolean | ✅ | 前3场为true |
| `venue` | String | ❌ | 比赛场馆 |

**索引建议**：
- `status`（查询进行中/已结束比赛）
- `stage`（按阶段筛选）
- `kickoff_time`（按时间排序）

### 5.2 users 集合（用户数据）

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `_id` | String | ✅ | openid（微信唯一标识） |
| `_openid` | String | ✅ | 云开发自动写入 |
| `nickname` | String | ❌ | 微信昵称 |
| `avatar_url` | String | ❌ | 头像URL |
| `is_paid` | Boolean | ✅ | 是否已付费，默认false |
| `paid_at` | Date | ❌ | 付费时间 |
| `transaction_id` | String | ❌ | 微信支付交易号 |
| `created_at` | Date | ✅ | 首次登录时间 |

**索引建议**：
- `_openid`（查询用户付费状态）

### 5.3 predictions 集合（预测记录）

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `_id` | String | ✅ | 自动生成 |
| `_openid` | String | ✅ | 云开发自动写入 |
| `openid` | String | ✅ | 用户openid |
| `match_id` | String | ✅ | 关联matches._id |
| `prediction` | String | ✅ | `home`/`draw`/`away` |
| `is_correct` | Boolean | ❌ | null=未结束，true/false=已判定 |
| `created_at` | Date | ✅ | 预测时间 |

**索引建议**：
- `openid + match_id`（复合索引，查询某用户的某场预测）
- `openid + is_correct`（统计正确率）

---

## 六、后续接入真实API指南

当前项目使用示例数据（seed-data.js），后续可替换为真实体育数据API。

### 6.1 推荐API

| API | 免费额度 | 说明 |
|-----|---------|------|
| [API-Football](https://www.api-football.com/) | 100次/天 | 最全面的足球数据 |
| [Football-Data.org](https://www.football-data.org/) | 10次/分钟 | 免费Tier覆盖主流联赛 |
| [TheSportsDB](https://www.thesportsdb.com/) | 有限免费 | 综合体育数据 |

### 6.2 修改步骤

1. 在 `cloudfunctions/syncMatchData/index.js` 中替换数据源：

```js
// 当前：使用种子数据
const { seedData } = require('./seed-data')

// 替换为：调用真实API
const axios = require('axios')
async function fetchRealData() {
  const res = await axios.get('https://api-football-v1.p.rapidapi.com/v3/fixtures', {
    params: { league: 1, season: 2026 },  // 世界杯=league 1
    headers: { 'X-RapidAPI-Key': 'YOUR_API_KEY' }
  })
  // 将API返回数据映射为matches集合格式
  return res.data.response.map(transformApiData)
}
```

2. 在 `package.json` 中添加 `axios` 依赖
3. 重新部署 `syncMatchData` 云函数
4. 在云开发控制台设置环境变量 `API_KEY`（避免硬编码密钥）

### 6.3 概率/赔率更新

如需实时更新赔率数据，可在 `syncMatchData` 中增加赔率接口调用：

```js
// 调用赔率API
const oddsRes = await axios.get('https://api-football-v1.p.rapidapi.com/v3/odds', {
  params: { fixture: matchId }
})
```

---

## 七、常见问题

### Q1：云函数调用报"errno -1"？
- 检查云函数是否已部署
- 检查 `app.js` 中的环境ID是否正确
- 确认云开发控制台中环境状态为"正常"

### Q2：支付失败？
- 确认商户号已绑定云开发环境
- 确认小程序已完成认证
- 沙箱测试使用测试号，正式上线需切换为真实商户号

### Q3：种子数据未写入？
- 手动调用 `syncMatchData` 云函数
- 检查云函数日志确认是否有错误
- 确认 `matches` 集合已创建

### Q4：TabBar图标不显示？
- 当前 `app.json` 中 iconPath 为空字符串
- 需要在 `assets/` 目录放置图标文件（建议 81x81px PNG）
- 更新 `app.json` 中 tabBar.list 的 iconPath 和 selectedIconPath

---

## 八、发布上线清单

- [ ] 替换 AppID
- [ ] 替换云开发环境ID
- [ ] 部署全部7个云函数
- [ ] 初始化64场比赛种子数据
- [ ] 绑定微信支付商户号
- [ ] 测试核心流程（赛程→详情→支付→我的）
- [ ] 添加 TabBar 图标
- [ ] 提交微信审核（需说明付费功能用途）

---

*部署指南 END*
