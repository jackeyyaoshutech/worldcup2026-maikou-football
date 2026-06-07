// cloudfunctions/syncMatchData/constants.js
// API 配置 — 可按需切换数据源

const API_CONFIG = {
  // 推荐: api-football.com (免费 100次/天, 需注册获取 key)
  // 免费替代: 无需注册即可用于 2026世界杯
  primary: 'api-football',
  endpoints: {
    'api-football': {
      baseUrl: 'https://v3.football.api-sports.io',
      apiKey: process.env.API_FOOTBALL_KEY || '{{API_FOOTBALL_KEY}}',
      // 2026世界杯 league_id (待赛事确认后更新)
      worldCupId: 1,
      headers: (key) => ({
        'x-rapidapi-host': 'v3.football.api-sports.io',
        'x-rapidapi-key': key
      }),
      // 重试配置
      retry: {
        maxRetries: 3,
        retryDelay: 1000, // 初始延迟1秒
        retryMultiplier: 2 // 指数退避倍数
      },
      // 请求限制（免费版）
      rateLimit: {
        requestsPerDay: 100,
        requestsPerMinute: 10
      }
    },
    'football-data': {
      baseUrl: 'https://api.football-data.org/v4',
      apiKey: process.env.FOOTBALL_DATA_KEY || '{{FOOTBALL_DATA_KEY}}',
      headers: (key) => ({ 'X-Auth-Token': key }),
      retry: {
        maxRetries: 3,
        retryDelay: 1000,
        retryMultiplier: 2
      },
      rateLimit: {
        requestsPerDay: 10,
        requestsPerMinute: 10
      }
    }
  }
};

// API Key 校验函数
function validateApiKey(config) {
  const key = config.apiKey;
  if (!key || key === '{{API_FOOTBALL_KEY}}' || key === '{{FOOTBALL_DATA_KEY}}') {
    throw new Error(`API Key 未配置或无效，请在云函数环境变量中设置正确的 API Key`);
  }
  return true;
}

// 测试并确认 2026 世界杯 League ID
async function testWorldCupLeagueId(apiConfig) {
  try {
    const axios = require('axios');
    const http = axios.create({
      baseURL: apiConfig.baseUrl,
      timeout: 15000,
      headers: apiConfig.headers(apiConfig.apiKey)
    });
    
    console.log('[sync] 测试 2026 世界杯 League ID...');
    const { data } = await http.get('/leagues', {
      params: { name: 'World Cup', season: '2026' }
    });
    
    if (data.response && data.response.length > 0) {
      const league = data.response[0];
      console.log(`[sync] ✅ 找到 2026 世界杯: ID=${league.league.id}, Name=${league.league.name}`);
      return league.league.id;
    } else {
      console.warn('[sync] ⚠️ 未找到 2026 世界杯，使用默认 ID=1');
      return 1;
    }
  } catch (err) {
    console.error('[sync] ❌ 测试 League ID 失败:', err.message);
    return 1; // 返回默认值
  }
}

module.exports = { API_CONFIG, validateApiKey, testWorldCupLeagueId };
