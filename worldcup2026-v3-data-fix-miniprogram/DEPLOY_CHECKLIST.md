# 上架前部署检查清单

## 🔑 数据源配置（必须完成）

### 1. 注册 api-football API Key
- 访问: https://dashboard.api-football.com/register
- 免费套餐: 100次/天 (够用)
- 获取 Key 后填入下方文件:

```
编辑: miniprogram/cloudfunctions/syncMatchData/constants.js
修改: 第12行 {{API_FOOTBALL_KEY}} → 你的真实 Key
```

### 2. 重新上传 syncMatchData
- 右键 `cloudfunctions/syncMatchData` → 上传并部署
- 部署后进入管理后台 → 点"即时同步"验证

### 3. 首次数据初始化
- 进入管理后台 → "导入种子数据" (兜底数据直到API接通)
- 配置 API Key 后 → "即时同步" (拉取官方实时数据)

---

## 📊 数据来源链（完整合规）

| 环节 | 数据源 | 合规性 |
|------|-------|:------:|
| 球队排名 | FIFA World Ranking (inside.fifa.com) | ✅ 官方 |
| 比赛对阵 | FIFA 官方抽签 (fifa.com) | ✅ 官方 |
| 实时比分 | api-football.com (FIFA授权) | ✅ 授权 |
| 射手榜 | api-football.com (FIFA授权) | ✅ 授权 |
| 小组排名 | api-football.com (FIFA授权) | ✅ 授权 |
| 比赛场馆 | FIFA 官方场地规划 | ✅ 官方 |
| 国旗图片 | flagcdn.com (国家代码映射) | ✅ 开源 |
| AI预测 | 自有Sigmoid模型 | ⚠️ 参考性质 |
| 轮播图 | unsplash.com (创意共享) | ✅ 免费 |

---

## 💰 微信支付配置

- [ ] mp.weixin.qq.com → 微信支付 → 开通
- [ ] 获取商户号 (mchId)
- [ ] 云开发 → 设置 → 微信支付 → 绑定商户号
- [ ] 云函数 pay / payCallback 已上传部署

---

## ☁️ 云开发设置

- [ ] 数据库权限: 所有集合 → "所有用户可读，仅创建者可写"
- [ ] 集合列表: matches / standings / scorers / users / user_predictions / predictions
- [ ] 定时触发器: syncMatchData 每45分钟 / calcPrediction 每45分钟
- [ ] 域名白名单: flagcdn.com / images.unsplash.com / v3.football.api-sports.io

---

## 🚀 提交审核

- [ ] Ctrl+S 编译无错误
- [ ] 4个Tab + 子页面全部可访问
- [ ] 微信登录正常
- [ ] 昵称设置正常
- [ ] 管理后台正常（连点5次进入）
- [ ] 种子数据已导入
- [ ] API Key 已配置并验证
- [ ] 微信支付商户号已绑定
- [ ] mp.weixin.qq.com → 开发管理 → 上传代码 → 提交审核
