// cloudfunctions/syncMatchData/constants.js
// 多数据源 + fallback 配置
// api-football.com (FIFA授权) 为主源，football-data.org 为备份
// 另备腾讯新闻/新浪体育/央视体育爬虫

const API_CONFIG = {
  primary: 'api-football',
  fallbackOrder: ['api-football', 'football-data', 'football-data-v2'],

  endpoints: {
    'api-football': {
      baseUrl: 'https://v3.football.api-sports.io',
      apiKey: process.env.API_FOOTBALL_KEY || '595cc7782cb72c7389e253b647b34f8a',
      worldCupId: 1,
      timeout: 15000,
      headers: (key) => ({
        'x-rapidapi-host': 'v3.football.api-sports.io',
        'x-rapidapi-key': key
      })
    },
    'football-data': {
      baseUrl: 'https://api.football-data.org/v4',
      apiKey: process.env.FOOTBALL_DATA_KEY || '8b9505f2018f45f2bdf7c3a7086fd12b',
      timeout: 15000,
      headers: (key) => ({ 'X-Auth-Token': key }),
      // 免费注册获取Key: https://www.football-data.org/client/register
      worldCupId: 2000  // football-data.org 2026WC competition ID
    },
    'football-data-v2': {
      baseUrl: 'https://api.football-data.org/v2',
      apiKey: process.env.FOOTBALL_DATA_KEY || '8b9505f2018f45f2bdf7c3a7086fd12b',
      timeout: 10000,
      headers: (key) => ({ 'X-Auth-Token': key })
    }
  }
};

// 新闻媒体爬虫配置（文本抓取备份）
const NEWS_SOURCES = {
  tencent: {
    name: '腾讯体育',
    endpoint: 'https://view.inews.qq.com',
    searchUrl: 'https://i.news.qq.com/trpc.qqnews_web.kv_srv.kv_srv_http_proxy/list',
    enabled: true,
    useForSquadCheck: true   // 用腾讯体育验证球员名单
  },
  sina: {
    name: '新浪体育',
    endpoint: 'https://sports.sina.com.cn',
    searchUrl: 'https://z.sina.com.cn/search',
    enabled: true,
    useForScoreCheck: true   // 用新浪体育交叉验证比分
  },
  cctv: {
    name: '央视体育',
    endpoint: 'https://sports.cctv.com',
    searchUrl: 'https://search.cctv.com/search.php',
    enabled: true,
    useForStandingCheck: true // 用央视体育验证积分榜
  }
};

// 数据交叉验证阈值
const VALIDATION = {
  enabled: true,
  toleranceMin: 2,          // 比分差距≤2球视为一致
  standingTolerance: 3,     // 积分差距≤3分视为一致
  retryOnMismatch: true,    // 不一致时用备份源重新获取
  maxRetries: 2
};

// 队名映射：TLA → 中文名
const TLA_TO_NAME = {
  MEX:'墨西哥', CZE:'捷克', RSA:'南非', KOR:'韩国', CAN:'加拿大', BIH:'波黑', QAT:'卡塔尔', SUI:'瑞士',
  BRA:'巴西', MAR:'摩洛哥', HAI:'海地', SCO:'苏格兰', USA:'美国', PAR:'巴拉圭', AUS:'澳大利亚', TUR:'土耳其',
  GER:'德国', CUW:'库拉索', CIV:'科特迪瓦', ECU:'厄瓜多尔', NED:'荷兰', JPN:'日本', SWE:'瑞典', TUN:'突尼斯',
  BEL:'比利时', EGY:'埃及', IRN:'伊朗', NZL:'新西兰', ESP:'西班牙', CPV:'佛得角', KSA:'沙特阿拉伯', URU:'乌拉圭',
  FRA:'法国', SEN:'塞内加尔', IRQ:'伊拉克', NOR:'挪威', ARG:'阿根廷', ALG:'阿尔及利亚', AUT:'奥地利', JOR:'约旦',
  POR:'葡萄牙', COD:'民主刚果', UZB:'乌兹别克斯坦', COL:'哥伦比亚', ENG:'英格兰', CRO:'克罗地亚', GHA:'加纳', PAN:'巴拿马',
  COL:'哥伦比亚', DEU:'德国', NGA:'尼日利亚', SRB:'塞尔维亚', UKR:'乌克兰', POL:'波兰', GRE:'希腊', ROU:'罗马尼亚',
  PER:'秘鲁', CHI:'智利'
};

// 中文队名 → 三字代码（用于 match_id 构建）
const NAME_TO_CODE = {
  '墨西哥':'MEX','捷克':'CZE','南非':'RSA','韩国':'KOR','加拿大':'CAN','波黑':'BIH','卡塔尔':'QAT','瑞士':'SUI',
  '巴西':'BRA','摩洛哥':'MAR','海地':'HAI','苏格兰':'SCO','美国':'USA','巴拉圭':'PAR','澳大利亚':'AUS','土耳其':'TUR',
  '德国':'GER','库拉索':'CUW','科特迪瓦':'CIV','厄瓜多尔':'ECU','荷兰':'NED','日本':'JPN','瑞典':'SWE','突尼斯':'TUN',
  '比利时':'BEL','埃及':'EGY','伊朗':'IRN','新西兰':'NZL','西班牙':'ESP','佛得角':'CPV','沙特阿拉伯':'KSA','乌拉圭':'URU',
  '法国':'FRA','塞内加尔':'SEN','伊拉克':'IRQ','挪威':'NOR','阿根廷':'ARG','阿尔及利亚':'ALG','奥地利':'AUT','约旦':'JOR',
  '葡萄牙':'POR','民主刚果':'COD','乌兹别克斯坦':'UZB','哥伦比亚':'COL','英格兰':'ENG','克罗地亚':'CRO','加纳':'GHA','巴拿马':'PAN',
};

module.exports = { API_CONFIG, NEWS_SOURCES, VALIDATION, TLA_TO_NAME, NAME_TO_CODE };
