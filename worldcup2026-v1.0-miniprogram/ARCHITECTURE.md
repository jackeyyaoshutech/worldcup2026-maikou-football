# 2026世界杯预测助手 — 系统架构设计文档

> 版本：v1.0 | 作者：Architect Bob | 日期：2025-07

---

## Part A：系统设计

---

### 1. 实现方案（Implementation Approach）

#### 1.1 核心技术挑战

| 挑战 | 方案 |
|------|------|
| Freemium权限控制 | 前端判断 + 云函数服务端双重校验，防止绕过 |
| 微信支付集成 | 云开发云函数调用微信支付V3 API，payCallback处理异步回调 |
| 实时比赛状态 | 云函数定时触发器（cron）每5分钟同步，前端pull-to-refresh |
| 预测结果比对 | calcPrediction云函数批量扫描已结束比赛，更新predictions集合 |
| 付费状态持久化 | openid为主键写入users集合，小程序端每次启动校验 |

#### 1.2 技术栈选型

- **前端**：微信小程序原生（WXML / WXSS / JS），无第三方UI框架
- **后端**：微信云开发（CloudBase）—— 云函数 + 云数据库 + 云存储
- **数据库**：CloudBase 文档型数据库（MongoDB-like）
- **支付**：微信支付 V3（通过云函数服务端调用）
- **定时任务**：云函数触发器（cron表达式）
- **工具库**：miniprogram-api-promise（将wx API Promise化，轻量无需打包）

#### 1.3 架构模式

采用 **分层架构**：

```
┌─────────────────────────────────────────┐
│          Pages（页面层）                 │
│  index / detail / my / pay-result       │
├─────────────────────────────────────────┤
│          Components（组件层）            │
│  match-card / prob-bar / team-flag      │
├─────────────────────────────────────────┤
│          Utils / Services（服务层）      │
│  cloud.js / auth.js / payment.js        │
├─────────────────────────────────────────┤
│          Cloud Functions（云函数层）     │
│  getMatches / getMatchDetail / login    │
│  pay / payCallback / syncMatchData      │
│  calcPrediction                         │
├─────────────────────────────────────────┤
│          CloudBase DB（数据层）          │
│  matches / users / predictions          │
└─────────────────────────────────────────┘
```

---

### 2. 文件列表（File List）

```
worldcup2026/                          # 小程序根目录
├── app.js                             # 小程序入口，全局登录&状态初始化
├── app.json                           # 全局配置：页面路由、云开发环境ID
├── app.wxss                           # 全局样式变量（主题色、字体）
├── project.config.json                # 开发工具配置
├── sitemap.json                       # SEO配置
│
├── pages/
│   ├── index/                         # 赛程列表页 (F-01, F-03, F-09)
│   │   ├── index.js
│   │   ├── index.wxml
│   │   ├── index.wxss
│   │   └── index.json
│   ├── detail/                        # 比赛详情页 (F-02, F-07)
│   │   ├── detail.js
│   │   ├── detail.wxml
│   │   ├── detail.wxss
│   │   └── detail.json
│   ├── my/                            # 我的页面 (F-08)
│   │   ├── my.js
│   │   ├── my.wxml
│   │   ├── my.wxss
│   │   └── my.json
│   └── pay-result/                    # 支付结果页 (F-04, F-11)
│       ├── pay-result.js
│       ├── pay-result.wxml
│       ├── pay-result.wxss
│       └── pay-result.json
│
├── components/
│   ├── match-card/                    # 赛程卡片组件
│   │   ├── match-card.js
│   │   ├── match-card.wxml
│   │   ├── match-card.wxss
│   │   └── match-card.json
│   ├── prob-bar/                      # 概率条组件（胜/平/负）
│   │   ├── prob-bar.js
│   │   ├── prob-bar.wxml
│   │   ├── prob-bar.wxss
│   │   └── prob-bar.json
│   ├── team-flag/                     # 球队旗帜+名称组件
│   │   ├── team-flag.js
│   │   ├── team-flag.wxml
│   │   ├── team-flag.wxss
│   │   └── team-flag.json
│   └── lock-mask/                     # 付费锁定遮罩组件
│       ├── lock-mask.js
│       ├── lock-mask.wxml
│       ├── lock-mask.wxss
│       └── lock-mask.json
│
├── utils/
│   ├── cloud.js                       # 云函数调用封装（统一错误处理）
│   ├── auth.js                        # 登录状态管理（openid缓存、刷新）
│   ├── payment.js                     # 微信支付发起封装
│   ├── format.js                      # 时间格式化、状态文本映射
│   └── constants.js                   # 全局常量（状态码、赛事阶段枚举）
│
└── cloudfunctions/
    ├── getMatches/                    # 获取赛程列表
    │   ├── index.js
    │   └── package.json
    ├── getMatchDetail/                # 获取单场详情
    │   ├── index.js
    │   └── package.json
    ├── login/                         # 微信登录，返回openid
    │   ├── index.js
    │   └── package.json
    ├── pay/                           # 发起微信支付（统一下单）
    │   ├── index.js
    │   └── package.json
    ├── payCallback/                   # 支付回调处理（更新付费状态）
    │   ├── index.js
    │   └── package.json
    ├── syncMatchData/                 # 定时同步赛程数据
    │   ├── index.js
    │   ├── package.json
    │   └── config.json                # 触发器配置（cron: 0 */5 * * * *）
    └── calcPrediction/                # 批量计算预测结果
        ├── index.js
        └── package.json
```

---

### 3. 数据结构与接口（Data Structures and Interfaces）

```mermaid
classDiagram
    class Match {
        +String _id
        +String stage
        +String group
        +String home_team
        +String away_team
        +String home_flag
        +String away_flag
        +Date match_time
        +String status
        +Number home_score
        +Number away_score
        +Number home_win_prob
        +Number draw_prob
        +Number away_win_prob
        +Number home_odds
        +Number draw_odds
        +Number away_odds
        +String recommendation
        +Boolean is_free
    }

    class User {
        +String _id
        +String nickname
        +String avatar_url
        +Boolean is_paid
        +Date paid_at
        +String transaction_id
        +Date created_at
    }

    class Prediction {
        +String _id
        +String openid
        +String match_id
        +String prediction
        +Boolean is_correct
        +Date created_at
    }

    class CloudService {
        +callFunction(name, data) Promise
        +getDB() Database
        +getTempFileURL(fileID) Promise
    }

    class AuthService {
        +login() Promise~openid~
        +getOpenid() String
        +checkPaidStatus() Promise~Boolean~
        +cacheUser(userInfo) void
    }

    class PaymentService {
        +requestPayment(matchCount) Promise
        +handlePayResult(result) Promise
    }

    class MatchListPage {
        -Array matches
        -String filter_stage
        -String filter_date
        -Boolean loading
        +onLoad() void
        +loadMatches(filter) Promise
        +onFilterChange(e) void
        +onMatchTap(e) void
        +onPullDownRefresh() void
    }

    class MatchDetailPage {
        -Object match
        -Boolean isPaid
        -Boolean isLocked
        +onLoad(options) void
        +loadDetail(matchId) Promise
        +checkAccess() Boolean
        +onPayTap() void
    }

    class MyPage {
        -Object userInfo
        -Number correctCount
        -Number totalCount
        +onLoad() void
        +loadUserStats() Promise
    }

    MatchListPage --> CloudService : uses
    MatchListPage --> AuthService : uses
    MatchDetailPage --> CloudService : uses
    MatchDetailPage --> AuthService : uses
    MatchDetailPage --> PaymentService : uses
    MyPage --> CloudService : uses
    MyPage --> AuthService : uses
    PaymentService --> CloudService : uses
    AuthService --> CloudService : uses

    Match "1" --> "0..*" Prediction : referenced by
    User "1" --> "0..*" Prediction : owns
```

#### 3.1 云数据库集合详细设计

**matches 集合**

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | String | 如 `m001`，有规律命名 |
| stage | String | `group`/`round_of_16`/`quarter`/`semi`/`final` |
| group | String | 小组赛时为 `A-H`，淘汰赛为 null |
| home_team | String | 主队名称（中文） |
| away_team | String | 客队名称（中文） |
| home_flag | String | 国旗emoji或云存储fileID |
| away_flag | String | 同上 |
| match_time | Date | UTC时间 |
| status | String | `upcoming`/`live`/`finished` |
| home_score | Number | 未开始为null |
| away_score | Number | 未开始为null |
| home_win_prob | Number | 0-100整数 |
| draw_prob | Number | 0-100整数 |
| away_win_prob | Number | 0-100整数 |
| home_odds | Number | 欧赔，保留2位小数 |
| draw_odds | Number | 同上 |
| away_odds | Number | 同上 |
| recommendation | String | `home`/`draw`/`away` |
| is_free | Boolean | 前3场为true |

**users 集合**

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | String | openid（主键） |
| nickname | String | 微信昵称 |
| avatar_url | String | 头像URL |
| is_paid | Boolean | 是否已付费 |
| paid_at | Date | 付费时间 |
| transaction_id | String | 微信支付交易号 |
| created_at | Date | 首次登录时间 |

**predictions 集合**

| 字段 | 类型 | 说明 |
|------|------|------|
| _id | String | 自动生成 |
| openid | String | 用户openid |
| match_id | String | 关联matches._id |
| prediction | String | `home`/`draw`/`away` |
| is_correct | Boolean | null=未结束，true/false=已判定 |
| created_at | Date | 预测时间 |

#### 3.2 云函数接口设计

**getMatches**
```js
// 入参
{ stage?: String, date?: String }  // 可选筛选
// 出参
{ code: 0, data: Match[], message: "success" }
```

**getMatchDetail**
```js
// 入参
{ match_id: String, openid: String }
// 出参（付费锁定时隐藏概率字段）
{ code: 0, data: { ...Match, is_locked: Boolean }, message: "success" }
```

**login**
```js
// 入参（由云函数自动获取openid，无需传递）
{ nickName?: String, avatarUrl?: String }
// 出参
{ code: 0, data: { openid: String, is_paid: Boolean, is_new: Boolean }, message: "success" }
```

**pay**
```js
// 入参
{ openid: String }
// 出参（微信支付参数）
{ code: 0, data: { timeStamp, nonceStr, package, signType, paySign }, message: "success" }
```

**payCallback**
```js
// 入参（微信支付平台POST）
{ transaction_id: String, openid: String, result_code: String }
// 出参
{ code: 0, data: { is_paid: Boolean }, message: "success" }
```

**syncMatchData**（定时触发，无需入参）
```js
// 出参
{ code: 0, data: { updated: Number }, message: "success" }
```

**calcPrediction**（定时触发 / 手动触发）
```js
// 无入参，批量处理
{ code: 0, data: { processed: Number }, message: "success" }
```

---

### 4. 程序调用流程（Program Call Flow）

```mermaid
sequenceDiagram
    participant U as 用户
    participant App as app.js
    participant Auth as auth.js
    participant CF_login as 云函数:login
    participant CF_matches as 云函数:getMatches
    participant IndexPage as 赛程列表页
    participant DetailPage as 比赛详情页
    participant CF_detail as 云函数:getMatchDetail
    participant Pay as payment.js
    participant CF_pay as 云函数:pay
    participant WXPay as 微信支付
    participant CF_cb as 云函数:payCallback
    participant DB as 云数据库

    Note over U,DB: 启动&登录流程
    U->>App: 冷启动
    App->>Auth: login()
    Auth->>CF_login: wx.cloud.callFunction
    CF_login->>DB: upsert users集合
    CF_login-->>Auth: {openid, is_paid}
    Auth-->>App: 缓存至globalData

    Note over U,DB: 赛程列表流程
    App->>IndexPage: 路由跳转
    IndexPage->>CF_matches: getMatches({stage, date})
    CF_matches->>DB: 查询matches集合
    DB-->>CF_matches: Match[]
    CF_matches-->>IndexPage: {code:0, data:matches}
    IndexPage-->>U: 渲染赛程卡片列表

    Note over U,DB: 比赛详情&权限校验
    U->>IndexPage: 点击比赛卡片
    IndexPage->>DetailPage: navigateTo({matchId})
    DetailPage->>CF_detail: getMatchDetail({match_id, openid})
    CF_detail->>DB: 查询match + 校验用户付费状态
    CF_detail-->>DetailPage: {match, is_locked}
    alt is_locked = false
        DetailPage-->>U: 显示完整概率赔率
    else is_locked = true
        DetailPage-->>U: 显示锁定遮罩
    end

    Note over U,DB: 付费解锁流程
    U->>DetailPage: 点击"解锁全部预测 9.9元"
    DetailPage->>Pay: requestPayment()
    Pay->>CF_pay: 调用pay云函数
    CF_pay->>WXPay: 统一下单API
    WXPay-->>CF_pay: prepay_id
    CF_pay-->>Pay: 支付参数
    Pay->>WXPay: wx.requestPayment(params)
    WXPay-->>U: 调起支付界面
    U->>WXPay: 完成支付
    WXPay->>CF_cb: 异步回调payCallback
    CF_cb->>DB: 更新users.is_paid=true
    CF_cb-->>WXPay: 200 OK
    WXPay-->>Pay: success回调
    Pay-->>DetailPage: 刷新页面
    DetailPage-->>U: 显示完整预测数据

    Note over U,DB: 定时同步流程（后台）
    CF_matches->>CF_matches: cron触发 0 */5 * * * *
    CF_matches->>DB: 更新match状态/比分
    DB-->>CF_matches: updated count
    CF_matches->>DB: 触发calcPrediction
```

---

### 5. 待明确事项（Anything UNCLEAR）

| 序号 | 问题 | 假设/建议 |
|------|------|-----------|
| 1 | 真实概率/赔率数据来源（API） | 当前使用示例数据，预留`syncMatchData`接口，后续注入真实数据源 |
| 2 | "前3场"的定义 | 按`is_free=true`字段标记，由运营人员初始化数据时设置 |
| 3 | 支付金额是否可运营配置 | 当前硬编码9.9元，建议后续加入`config`集合 |
| 4 | 微信支付主体 | 需要已认证小程序 + 绑定微信商户号，本架构支持，证书需运营提供 |
| 5 | 球队旗帜资源 | 建议用emoji国旗（零成本），或运营上传至云存储 |

---

## Part B：任务分解

---

### 6. 依赖包清单（Required Packages）

> 微信小程序原生开发，**几乎无需npm包**。仅云函数侧有依赖：

```
# 云函数公共依赖（各云函数 package.json 中按需引入）
wx-server-sdk@latest          # 微信云开发服务端SDK（必选）

# pay / payCallback 云函数额外依赖
axios@^1.6.0                  # HTTP请求（调用微信支付V3 API）
```

前端小程序无需额外npm包，使用原生 `wx.*` API 即可。

---

### 7. 任务列表（Task List）

---

#### T01：项目基础设施

**描述**：初始化小程序工程配置、全局入口文件、工具函数库、常量定义。这是所有后续任务的基础。

**优先级**：P0

**需创建/修改的文件**：
- `app.js`
- `app.json`
- `app.wxss`
- `project.config.json`
- `sitemap.json`
- `utils/constants.js`
- `utils/format.js`
- `utils/cloud.js`
- `utils/auth.js`
- `utils/payment.js`

**依赖**：无

---

#### T02：云函数层（全部7个云函数）

**描述**：实现所有云函数，包含登录、赛程获取、详情获取、支付发起、支付回调、数据同步、预测计算。同时初始化云数据库示例数据（matches 64场种子数据）。

**优先级**：P0

**需创建/修改的文件**：
- `cloudfunctions/login/index.js` + `package.json`
- `cloudfunctions/getMatches/index.js` + `package.json`
- `cloudfunctions/getMatchDetail/index.js` + `package.json`
- `cloudfunctions/pay/index.js` + `package.json`
- `cloudfunctions/payCallback/index.js` + `package.json`
- `cloudfunctions/syncMatchData/index.js` + `package.json` + `config.json`
- `cloudfunctions/calcPrediction/index.js` + `package.json`

**依赖**：T01（需要constants.js中的状态枚举）

---

#### T03：核心页面（赛程列表 + 比赛详情）

**描述**：实现两个P0核心页面。赛程列表页展示64场赛程，支持阶段/日期筛选。比赛详情页展示概率、赔率、推荐，并实现付费锁定遮罩逻辑与已结束比赛的预测复盘。

**优先级**：P0

**需创建/修改的文件**：
- `pages/index/index.js` + `.wxml` + `.wxss` + `.json`
- `pages/detail/detail.js` + `.wxml` + `.wxss` + `.json`
- `components/match-card/` (4文件)
- `components/prob-bar/` (4文件)
- `components/team-flag/` (4文件)
- `components/lock-mask/` (4文件)

**依赖**：T01、T02

---

#### T04：支付流程 + 我的页面

**描述**：实现付费解锁完整流程（发起支付→回调→状态刷新），支付结果页，以及"我的"页面（用户信息、付费状态、预测正确率统计）。

**优先级**：P1

**需创建/修改的文件**：
- `pages/pay-result/pay-result.js` + `.wxml` + `.wxss` + `.json`
- `pages/my/my.js` + `.wxml` + `.wxss` + `.json`

**依赖**：T01、T02、T03

---

#### T05：集成调试 + 数据初始化

**描述**：端到端联调所有功能，初始化64场比赛的完整示例数据（含概率、赔率模拟值），验证Freemium权限流程、支付沙箱测试、定时任务触发测试，修复集成问题。

**优先级**：P0

**需创建/修改的文件**：
- `cloudfunctions/syncMatchData/seed-data.js`（种子数据脚本）
- 各页面JS文件（Bug修复）
- `app.json`（确认路由配置）

**依赖**：T01、T02、T03、T04

---

### 8. 共享约定（Shared Knowledge）

```js
// ===== constants.js 全局常量 =====

// 比赛状态
MATCH_STATUS = {
  UPCOMING: 'upcoming',   // 未开始
  LIVE: 'live',           // 进行中
  FINISHED: 'finished'    // 已结束
}

// 赛事阶段
MATCH_STAGE = {
  GROUP: 'group',
  ROUND_OF_16: 'round_of_16',
  QUARTER: 'quarter',
  SEMI: 'semi',
  FINAL: 'final'
}

// 预测选项
PREDICTION_TYPE = {
  HOME: 'home',
  DRAW: 'draw',
  AWAY: 'away'
}

// 付费金额（分为单位，微信支付要求）
PAY_AMOUNT = 990  // 9.9元 = 990分

// 免费场次数量
FREE_MATCH_COUNT = 3

// 云函数统一返回格式
// { code: 0, data: Any, message: "success" }
// { code: -1, data: null, message: "错误描述" }

// globalData结构（app.js）
globalData = {
  userInfo: null,     // { openid, nickname, avatar_url }
  isPaid: false,      // 是否已付费
  isLoggedIn: false   // 是否已登录
}
```

---

### 9. 任务依赖图（Task Dependency Graph）

```mermaid
graph TD
    T01[T01 项目基础设施<br/>app.js / utils/*] --> T02
    T01 --> T03
    T02[T02 云函数层<br/>7个云函数] --> T03
    T02 --> T04
    T03[T03 核心页面<br/>列表页+详情页+组件] --> T04
    T04[T04 支付流程+我的页面<br/>pay-result / my] --> T05
    T03 --> T05
    T02 --> T05
    T05[T05 集成调试+数据初始化<br/>端到端联调]

    style T01 fill:#ff9500,color:#fff
    style T02 fill:#007aff,color:#fff
    style T03 fill:#007aff,color:#fff
    style T04 fill:#34c759,color:#fff
    style T05 fill:#ff3b30,color:#fff
```

---

*文档结束*
