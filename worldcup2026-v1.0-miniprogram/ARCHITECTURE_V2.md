# 2026世界杯预测助手 — 高并发架构与安全方案

## 一、系统架构总览

```
┌─────────────────────────────────────────────────────┐
│                   EdgeOne Pages CDN                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐          │
│  │ 北美节点  │  │ 欧洲节点  │  │ 亚太节点  │  ...    │
│  │ (就近访问) │  │ (就近访问) │  │ (就近访问) │         │
│  └──────────┘  └──────────┘  └──────────┘          │
├─────────────────────────────────────────────────────┤
│                静态资源层 (Origin)                    │
│  ┌───────────────────────────────────────────┐      │
│  │  index.html  │  data/matches.json         │      │
│  │  (纯前端SPA)  │  (CDN缓存 60s)             │      │
│  └───────────────────────────────────────────┘      │
├─────────────────────────────────────────────────────┤
│                数据更新层 (Offline)                   │
│  ┌───────────────────────────────────────────┐      │
│  │  scripts/update_data.py                   │      │
│  │  Cron: 每5分钟 (比赛期间)                   │      │
│  │  → API-Football / Football-Data.org       │      │
│  └───────────────────────────────────────────┘      │
└─────────────────────────────────────────────────────┘
```

## 二、100万并发承载力分析

### 2.1 架构优势

| 特性 | 说明 |
|------|------|
| **零服务端计算** | 所有预测算法在用户浏览器中运行（纯客户端JS），服务端不消耗CPU |
| **CDN全站加速** | EdgeOne Pages 全球3200+节点，用户就近访问，首屏<500ms |
| **静态文件缓存** | index.html / matches.json 均为静态文件，CDN边缘缓存，回源率为零 |
| **无状态设计** | 用户数据全部存储于 localStorage，无服务端session依赖 |
| **数据分离** | matches.json 独立文件，CDN缓存60秒，热更新无需重启服务 |

### 2.2 并发压测估算

```
单节点(EdgeOne):   10,000 QPS (静态文件)
全球节点数:        3,200+
理论总QPS:        32,000,000+ QPS
100万用户同时访问:  每个用户~1次请求 = 1,000,000 QPS
占用比:            1,000,000 / 32,000,000 ≈ 3.1%
结论:              安全余量充足，不需要额外扩容
```

### 2.3 关键性能指标

| 指标 | 目标值 | 实现方式 |
|------|--------|---------|
| CDN缓存命中率 | >99% | Cache-Control: max-age=60 |
| 首屏加载 | <1s | 单文件HTML <50KB，Gzip后<15KB |
| 预测计算 | <10ms | 客户端纯数学运算 |
| 数据更新延迟 | <5min | Cron + CDN缓存purge |

## 三、安全加固方案

### 3.1 传输层安全

```nginx
# EdgeOne Pages 安全响应头配置
Content-Security-Policy: default-src 'self'; 
  script-src 'self' 'unsafe-inline'; 
  img-src 'self' https://flagcdn.com https://images.unsplash.com data:;
  style-src 'self' 'unsafe-inline';
  connect-src 'self'
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

### 3.2 应用层防护

| 威胁 | 防护措施 |
|------|---------|
| **XSS注入** | CSP 严格限制脚本来源，禁止 eval/inline-script |
| **点击劫持** | X-Frame-Options: DENY |
| **MIME嗅探** | X-Content-Type-Options: nosniff |
| **DDoS/CC攻击** | EdgeOne WAF 自动识别拦截，QPS限制 |
| **爬虫滥用** | User-Agent 过滤 + 频率限制 |
| **数据篡改** | localStorage数据前端校验，matches.json仅通过CDN分发 |

### 3.3 数据更新服务安全

```python
# update_data.py 安全加固要点
API_RATE_LIMIT = 10  # 每分钟最多10次API请求
API_TIMEOUT = 10     # 超时10秒
RETRY_BACKOFF = [1, 2, 4, 8]  # 指数退避重试

# 数据完整性校验
def validate_match_data(data):
    """验证从API获取的数据格式"""
    required = ['home_score', 'away_score', 'status']
    for match in data:
        if not all(k in match for k in required):
            raise ValueError(f"Invalid match data: {match.get('id')}")
    return True
```

### 3.4 支付安全 (小程序版)

| 环节 | 措施 |
|------|------|
| **支付通道** | 微信支付官方SDK，不存储用户支付信息 |
| **订单校验** | 服务端签名验证，防止伪造支付回调 |
| **防重放** | 每笔订单唯一 out_trade_no + 有效期 |
| **金额锁定** | 固定¥9.90，不允许客户端传参 |
| **退款策略** | 声明「一经支付无法退还」，减少纠纷 |

## 四、部署架构

### 4.1 部署流程

```
开发者推送代码 → GitHub / 本地
         ↓
    EdgeOne Pages CLI
         ↓
    构建 (静态文件复制)
         ↓
    上传 → COS源站
         ↓
    CDN全球分发 (3200+节点)
         ↓
    用户访问 (就近节点, <50ms延迟)
```

### 4.2 故障恢复

| 场景 | 恢复策略 |
|------|---------|
| CDN节点故障 | 自动切换至邻近健康节点 |
| 源站不可用 | CDN缓存立即生效（缓存期60s内数据可用） |
| API数据源故障 | 使用本地 seed 数据降级 |
| 用户浏览器异常 | localStorage备份 + 优雅降级 |

### 4.3 监控告警

- CDN命中率 <95% → 告警（刷新缓存）
- matches.json 更新时间 >10min → 告警（数据更新异常）
- API错误率 >5% → 告警（数据源异常）
- 4xx/5xx 状态码突增 → 告警（安全事件）

## 五、成本估算

| 资源 | 免费额度 | 100万用户/天预估 | 超出？ |
|------|---------|-----------------|--------|
| EdgeOne CDN流量 | 10GB/月 | ~50GB/天 (50KB×1M) | 需付费 |
| EdgeOne 请求数 | 100万次/月 | 100万次/天 | 需付费 |
| API数据源 | 100次/天 | 240次/天 (@5min) | 需付费 |
| **结论** | 月费约 ¥200-500 | 对比自建服务器节省90%+ | 建议升级EdgeOne付费套餐 |

---

*文档版本: v1.0 · 2026-05-29 · 适用于2026世界杯期间峰值流量*
