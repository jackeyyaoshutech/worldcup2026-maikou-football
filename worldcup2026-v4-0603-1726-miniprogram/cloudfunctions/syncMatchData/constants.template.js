// cloudfunctions/syncMatchData/constants.template.js
// 使用: 复制此文件为 constants.js，并将 YOUR_API_KEY 替换为真实 Key
// 获取: https://dashboard.api-football.com/register
// 此文件不含敏感信息，可安全提交到 git

const API_CONFIG = {
  primary: 'api-football',
  endpoints: {
    'api-football': {
      baseUrl: 'https://v3.football.api-sports.io',
      apiKey: process.env.API_FOOTBALL_KEY || 'YOUR_API_KEY',
      worldCupId: 1,
      headers: (key) => ({
        'x-rapidapi-host': 'v3.football.api-sports.io',
        'x-rapidapi-key': key
      })
    },
    'football-data': {
      baseUrl: 'https://api.football-data.org/v4',
      apiKey: process.env.FOOTBALL_DATA_KEY || 'YOUR_API_KEY',
      headers: (key) => ({ 'X-Auth-Token': key })
    }
  }
};

module.exports = { API_CONFIG };
