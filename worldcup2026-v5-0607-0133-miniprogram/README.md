# 2026世界杯预测助手 · 微信小程序

## 项目概览

已从 H5 单页应用完整重构为微信小程序原生项目。

### 项目结构

```
miniprogram/
├── app.js / app.json / app.wxss     ← 全局配置
├── project.config.json / sitemap.json
├── gen_icons.py                      ← TabBar图标生成脚本
├── pages/
│   ├── groups/    积分榜（小组排名、轮播图）
│   ├── schedule/  赛程（筛选、预测按钮、淘汰赛对阵）
│   ├── knockout/  赛事信息（射手榜、杯赛排名）
│   ├── my/        个人中心（支付、统计、排行榜、主题）
│   ├── detail/    比赛详情
│   ├── index/     入口页
│   └── pay-result/ 支付结果
├── components/
│   ├── match-card/  比赛卡片组件
│   ├── prob-bar/    概率条组件
│   ├── team-flag/   国旗组件
│   └── lock-mask/   付费锁定组件
├── cloudfunctions/  云函数（登录/支付/数据同步）
└── utils/
    ├── data.js      球队/比赛/场馆数据
    ├── predict.js   AI预测引擎（Sigmoid排名模型）
    ├── auth.js      登录认证
    ├── payment.js   支付流程
    ├── cloud.js     云开发初始化
    ├── constants.js 常量定义
    └── format.js    格式化工具
```

### 核心功能

- 🔢 **48支球队 · 12个小组** — 积分榜实时排名
- 📅 **完整赛程** — 72场小组赛 + 淘汰赛对阵
- 🤖 **AI预测引擎** — 基于FIFA排名的Sigmoid模型
- 💰 **付费解锁** — ¥6.90 解锁全部预测和赔率
- 🎯 **个人预测** — 主胜/平局/客胜，完赛后验证正确率
- 🏅 **排行榜** — TOP100玩家正确率排名
- 🎨 **3套主题** — 荣耀球场/红色风暴/绿茵传奇

### 上线前必须操作

1. **生成TabBar图标**
   ```bash
   cd miniprogram/
   python gen_icons.py   # 生成8个占位图标
   ```
   > 正式上线前替换 images/ 下的 8 个 PNG 为设计稿

2. **注册小程序AppID**
   在 `project.config.json` 中将 `{{YOUR_APPID}}` 替换为你的微信小程序 AppID

3. **配置服务器域名**
   在微信公众平台 → 开发管理 → 服务器域名 中配置：
   - request合法域名：你的API域名
   - uploadFile/downloadFile：CDN域名（国旗图）

4. **替换模拟支付**
   在 `pages/my/my.js` 的 `startPay()` 方法中：
   - 先调用后端接口创建订单获取 prepay_id
   - 然后用 `wx.requestPayment()` 拉起真实支付
   - 支付结果通过云函数 `payCallback` 回调更新状态

5. **配置云开发环境**（如使用云开发）
   在 `utils/cloud.js` 中更新环境ID

6. **可选：数据自动更新**
   部署 `cloudfunctions/syncMatchData` 定时触发器，每5分钟拉取最新比赛数据
