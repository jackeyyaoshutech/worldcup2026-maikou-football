// utils/data.js — 世界杯球队、比赛、场馆数据
// 数据来源:
//   - 国家队排名: FIFA World Ranking (2026年4月, inside.fifa.com)
//   - 小组抽签: FIFA官方抽签结果 (2025年12月, fifa.com)
//   - 比赛场馆: FIFA官方场地规划 (fifa.com)
//   - 国旗图片: flagcdn.com (基于国家代码)
//   - 预测引擎: Sigmoid排名模型 (独立算法, 仅供参考)
//   - 种子数据仅用于未开启API时的兜底展示
//   - 正式上线后由 syncMatchData 从 api-football.com 实时同步覆盖

const flagImg = code => `https://flagcdn.com/w80/${code.toLowerCase()}.png`;

// 场馆
const VENUES = {
  azteca: '墨西哥城·阿兹特克', akron: '瓜达拉哈拉·阿克伦',
  toronto: '多伦多·BMO球场', la: '洛杉矶·SoFi',
  boston: '波士顿·吉列球场', vancouver: '温哥华·BC Place',
  ny: '纽约·大都会人寿', sf: '旧金山·李维斯',
  philly: '费城·林肯金融', houston: '休斯顿·NRG',
  dallas: '达拉斯·AT&T', monterrey: '蒙特雷·BBVA',
  miami: '迈阿密·硬石', atlanta: '亚特兰大·梅赛德斯',
  seattle: '西雅图·流明', kc: '堪萨斯城·箭头'
};

// 48支球队
const TEAMS = {
MEX: { name: '墨西哥', flag: flagImg('mx'), rank: 15, conf: 'CONCACAF', host: true, scorers: '空', coach: '哈维尔·阿吉雷', squad_gk: '奥乔亚 兰格尔 阿切维多', squad_def: '蒙特斯 巴斯克斯 雷耶斯 桑切斯 加利亚多 查韦斯', squad_mid: '阿尔瓦雷斯 罗莫 菲达尔戈 查韦斯 皮内达 古铁雷斯 巴尔加斯 莫拉 里拉', squad_fwd: '劳尔·希门尼斯 圣地亚哥·希门尼斯 阿尔瓦拉多 韦尔塔 马丁内斯 维加 冈萨雷斯 奎尼奥内斯', yellows: 0, reds: 0, injuries: '' },
  CZE: { name: '捷克', flag: flagImg('cz'), rank: 41, conf: 'UEFA', host: false, scorers: '希克 索切克 赫洛泽克', coach: '伊万·哈谢克', squad_gk: '斯塔涅克', squad_def: '齐马 霍莱什 索切克 普罗沃德', squad_mid: '希克 赫洛泽克 林格尔', squad_fwd: '尤拉塞克 弗尔切克 克雷伊奇', yellows: 3, reds: 0, injuries: '尤拉塞克(恢复中)' },
  RSA: { name: '南非', flag: flagImg('za'), rank: 60, conf: 'CAF', host: false, scorers: '马科帕 塔乌 莫科纳', coach: '雨果·布罗斯', squad_gk: '威廉姆斯', squad_def: '莫科纳 锡索莱 穆道 塔乌', squad_mid: '马科帕 福斯特 兹瓦内', squad_fwd: '莫迪巴 姆瓦拉 迈耶', yellows: 1, reds: 0, injuries: '无重大伤情' },
  KOR: { name: '韩国', flag: flagImg('kr'), rank: 25, conf: 'AFC', host: false, scorers: '孙兴慜 黄喜灿 李刚仁', coach: '洪明甫', squad_gk: '金承奎', squad_def: '金玟哉 金英权 李刚仁 裴俊镐', squad_mid: '黄仁范 孙兴慜 黄喜灿', squad_fwd: '吴贤揆 曹圭成 薛英佑', yellows: 2, reds: 0, injuries: '无重大伤情' },
  CAN: { name: '加拿大', flag: flagImg('ca'), rank: 30, conf: 'CONCACAF', host: true, scorers: '戴维 戴维斯 布坎南', coach: '杰西·马什', squad_gk: '博尔扬', squad_def: '约翰斯顿 米勒 戴维斯 欧斯塔基奥', squad_mid: '戴维 布坎南 科内', squad_fwd: '拉林 艾哈迈德 乔尼埃', yellows: 1, reds: 0, injuries: '无重大伤情' },
  BIH: { name: '波黑', flag: flagImg('ba'), rank: 52, conf: 'UEFA', host: false, scorers: '哲科 戈亚克 塔希罗维奇', coach: '塞尔吉·巴巴雷茨', squad_gk: '谢希奇', squad_def: '戈伊科维奇 萨尼查宁 皮亚尼奇 塔希罗维奇', squad_mid: '戈亚克 哲科 克鲁尼奇', squad_fwd: '德米罗维奇 加齐贝戈维奇 穆亚基奇', yellows: 3, reds: 1, injuries: '皮亚尼奇(恢复中)' },
  QAT: { name: '卡塔尔', flag: flagImg('qa'), rank: 35, conf: 'AFC', host: false, scorers: '阿菲夫 阿里 海多斯', coach: '卡洛斯·奎罗斯', squad_gk: '巴尔沙姆', squad_def: '穆赫塔尔 胡奇 海多斯 阿菲夫', squad_mid: '阿里 阿卜杜里萨格 阿萨达拉', squad_fwd: '马迪波 瓦德 加贝尔', yellows: 2, reds: 0, injuries: '无重大伤情' },
  SUI: { name: '瑞士', flag: flagImg('ch'), rank: 14, conf: 'UEFA', host: false, scorers: '恩博洛 舍尔 阿姆杜尼', coach: '穆拉特·雅金', squad_gk: '索默', squad_def: '阿坎吉 舍尔 扎卡利亚 弗罗伊勒', squad_mid: '扎卡 恩博洛 阿姆杜尼', squad_fwd: '巴尔加斯 奥卡福尔 埃尔维迪', yellows: 2, reds: 0, injuries: '无重大伤情' },
  BRA: { name: '巴西', flag: flagImg('br'), rank: 6, conf: 'CONMEBOL', host: false, scorers: '维尼修斯 拉菲尼亚 恩德里克', coach: '安切洛蒂', squad_gk: '阿利松 埃德森 韦弗顿', squad_def: '马尔基尼奥斯 布雷默 加布里埃尔 伊巴涅斯 莱奥佩雷拉 亚历克斯桑德罗 达尼洛 道格拉斯桑托斯 韦斯利', squad_mid: '吉马良斯 卡塞米罗 帕克塔 法比尼奥 达尼洛桑托斯', squad_fwd: '维尼修斯 内马尔 拉菲尼亚 恩德里克 马丁内利 库尼亚 路易斯恩里克 拉扬 伊戈尔蒂亚戈', yellows: 2, reds: 0, injuries: '内马尔(恢复中) 米利唐(伤缺) 罗德里戈(伤缺) 埃斯特旺(伤缺)' },
  MAR: { name: '摩洛哥', flag: flagImg('ma'), rank: 8, conf: 'CAF', host: false, scorers: '恩内斯里 迪亚斯 齐耶赫', coach: '瓦赫比', squad_gk: '布努', squad_def: '阿格尔德 哈基米 阿姆拉巴特 欧纳希', squad_mid: '齐耶赫 迪亚斯 恩内斯里', squad_fwd: '阿布赫拉尔 阿里特 赛斯', yellows: 3, reds: 0, injuries: '无重大伤情' },
  HAI: { name: '海地', flag: flagImg('ht'), rank: 83, conf: 'CONCACAF', host: false, scorers: '皮埃罗 纳宗 让·雅克', coach: '塞巴斯蒂安·米涅', squad_gk: '普吕莫', squad_def: '阿尔塞纳 朗贝尔斯 皮埃罗 纳宗', squad_mid: '让·雅克 坎泰 路易斯', squad_fwd: '阿德 克里斯蒂安 约瑟夫', yellows: 1, reds: 0, injuries: '无重大伤情' },
  SCO: { name: '苏格兰', flag: flagImg('gb-sct'), rank: 47, conf: 'UEFA', host: false, scorers: '麦金 亚当斯 克里斯蒂', coach: '史蒂夫·克拉克', squad_gk: '戈登', squad_def: '蒂尔尼 罗伯逊 麦格雷戈 麦金', squad_mid: '麦克托米奈 亚当斯 克里斯蒂', squad_fwd: '吉尔摩 亨德利 多伊格', yellows: 2, reds: 0, injuries: '无重大伤情' },
  USA: { name: '美国', flag: flagImg('us'), rank: 16, conf: 'CONCACAF', host: true, scorers: '普利西奇 巴洛贡 麦肯尼', coach: '毛里西奥·波切蒂诺', squad_gk: '特纳', squad_def: '罗宾逊 理查兹 麦肯尼 亚当斯', squad_mid: '普利西奇 雷纳 巴洛贡', squad_fwd: '维阿 穆萨 德拉托雷', yellows: 2, reds: 0, injuries: '亚当斯(恢复中)' },
  PAR: { name: '巴拉圭', flag: flagImg('py'), rank: 64, conf: 'CONMEBOL', host: false, scorers: '阿尔米隆 恩西索 戈麦斯', coach: '古斯塔沃·阿尔法罗', squad_gk: '费尔南德斯', squad_def: '阿尔德雷特 戈麦斯 阿尔米隆 恩西索', squad_mid: '比利亚桑蒂 罗哈斯 巴雷罗', squad_fwd: '罗梅罗 卡瓦列罗 奥维耶多', yellows: 1, reds: 0, injuries: '无重大伤情' },
  AUS: { name: '澳大利亚', flag: flagImg('au'), rank: 24, conf: 'AFC', host: false, scorers: '古德温 杜克 麦格里', coach: '托尼·波波维奇', squad_gk: '瑞安', squad_def: '苏塔 伯吉斯 欧文 赫鲁斯蒂奇', squad_mid: '古德温 麦格里 杜克', squad_fwd: '博伊尔 巴克斯 奇尔卡蒂', yellows: 2, reds: 0, injuries: '无重大伤情' },
  TUR: { name: '土耳其', flag: flagImg('tr'), rank: 42, conf: 'UEFA', host: false, scorers: '伊尔马兹 阿克蒂尔科奥卢 居莱尔', coach: '文森佐·蒙特拉', squad_gk: '巴因迪尔', squad_def: '德米拉尔 瑟云聚 恰尔汗奥卢 居莱尔', squad_mid: '伊尔马兹 阿克蒂尔科奥卢 于纳尔', squad_fwd: '巴达克奇 柯克曲 卡迪奥卢', yellows: 2, reds: 0, injuries: '无重大伤情' },
  GER: { name: '德国', flag: flagImg('de'), rank: 10, conf: 'UEFA', host: false, scorers: '穆西亚拉 维尔茨 哈弗茨', coach: '尤利安·纳格尔斯曼', squad_gk: '特尔施特根', squad_def: '吕迪格 施洛特贝克 基米希 京多安', squad_mid: '穆西亚拉 维尔茨 哈弗茨', squad_fwd: '菲里希 昂达夫 亨里克斯', yellows: 1, reds: 0, injuries: '无重大伤情' },
  CUW: { name: '库拉索', flag: flagImg('cw'), rank: 81, conf: 'CONCACAF', host: false, scorers: '巴库纳 扬加 佐伊费尔', coach: '迪克·阿德福卡特', squad_gk: '罗姆', squad_def: '马蒂纳 范艾克 巴库纳 莱昂德罗', squad_mid: '扬加 佐伊费尔 安东尼', squad_fwd: '弗洛拉努斯 库瓦什 戈雷', yellows: 1, reds: 0, injuries: '无重大伤情' },
  CIV: { name: '科特迪瓦', flag: flagImg('ci'), rank: 33, conf: 'CAF', host: false, scorers: '阿莱 佩佩 福法纳', coach: '埃梅尔斯·法埃', squad_gk: '福法纳', squad_def: '迪奥曼德 科苏努 凯西 弗法纳', squad_mid: '佩佩 阿莱 阿丁格拉', squad_fwd: '桑加雷 博利 西索科', yellows: 2, reds: 0, injuries: '无重大伤情' },
  ECU: { name: '厄瓜多尔', flag: flagImg('ec'), rank: 28, conf: 'CONMEBOL', host: false, scorers: '凯塞多 埃斯特拉达 帕埃斯', coach: '塞巴斯蒂安·贝卡切斯', squad_gk: '多明格斯', squad_def: '因卡皮耶 托雷斯 凯塞多 帕埃斯', squad_mid: '埃斯特拉达 普拉塔 格鲁埃索', squad_fwd: '姆巴佩 桑切斯 帕乔', yellows: 3, reds: 1, injuries: '无重大伤情' },
  NED: { name: '荷兰', flag: flagImg('nl'), rank: 7, conf: 'UEFA', host: false, scorers: '加克波 德佩 西蒙斯', coach: '罗纳德·科曼', squad_gk: '维尔布鲁亨', squad_def: '范迪克 德里赫特 德容 赖金德斯', squad_mid: '西蒙斯 加克波 德佩', squad_fwd: '马伦 弗林蓬 阿克', yellows: 2, reds: 0, injuries: '无重大伤情' },
  JPN: { name: '日本', flag: flagImg('jp'), rank: 17, conf: 'AFC', host: false, scorers: '三笘薰 久保建英 上田绮世', coach: '森保一', squad_gk: '铃木彩艳', squad_def: '板仓滉 富安健洋 远藤航 守田英正', squad_mid: '三笘薰 久保建英 上田绮世', squad_fwd: '浅野拓磨 堂安律 田中碧', yellows: 1, reds: 0, injuries: '无重大伤情' },
  SWE: { name: '瑞典', flag: flagImg('se'), rank: 39, conf: 'UEFA', host: false, scorers: '伊萨克 哲凯赖什 库卢塞夫斯基', coach: '格雷厄姆·波特', squad_gk: '奥尔森', squad_def: '林德洛夫 赫兰德 福斯贝里 库卢塞夫斯基', squad_mid: '伊萨克 哲凯赖什 斯万贝里', squad_fwd: '埃尔兰加 卡尤斯特 霍尔姆', yellows: 2, reds: 0, injuries: '无重大伤情' },
  TUN: { name: '突尼斯', flag: flagImg('tn'), rank: 40, conf: 'CAF', host: false, scorers: '哈兹里 姆萨克尼 杰巴利', coach: '萨布里·拉穆奇', squad_gk: '本·赛义德', squad_def: '塔勒比 德里格尔 斯基里 莱杜尼', squad_mid: '姆萨克尼 哈兹里 杰巴利', squad_fwd: '本·鲁姆赞 阿卜迪 马卢勒', yellows: 2, reds: 0, injuries: '无重大伤情' },
  BEL: { name: '比利时', flag: flagImg('be'), rank: 9, conf: 'UEFA', host: false, scorers: '卢卡库 多库 德布劳内', coach: '鲁迪·加西亚', squad_gk: '卡斯特尔斯', squad_def: '法斯 德巴斯特 德布劳内 蒂勒曼斯', squad_mid: '多库 卢卡库 奥蓬达', squad_fwd: '巴卡约科 奥纳纳 卡拉斯科', yellows: 1, reds: 0, injuries: '无重大伤情' },
  EGY: { name: '埃及', flag: flagImg('eg'), rank: 31, conf: 'CAF', host: false, scorers: '萨拉赫 马尔穆什 特雷泽盖', coach: '鲁伊·维多利亚', squad_gk: '希纳维', squad_def: '赫加济 阿卜杜勒莫内姆 埃尔内尼 阿舒尔', squad_mid: '萨拉赫 马尔穆什 特雷泽盖', squad_fwd: '穆罕默德 齐佐 法蒂', yellows: 2, reds: 0, injuries: '无重大伤情' },
  IRN: { name: '伊朗', flag: flagImg('ir'), rank: 22, conf: 'AFC', host: false, scorers: '塔雷米 阿兹蒙 戈利扎德', coach: '阿米尔·加勒诺伊', squad_gk: '贝兰万德', squad_def: '卡纳尼 哈利勒扎德 埃扎托拉希 戈利扎德', squad_mid: '塔雷米 阿兹蒙 贾汉巴赫什', squad_fwd: '莫赫比 侯赛内贾德 穆罕默迪', yellows: 3, reds: 0, injuries: '无重大伤情' },
  NZL: { name: '新西兰', flag: flagImg('nz'), rank: 98, conf: 'OFC', host: false, scorers: '伍德 巴巴鲁塞斯 辛格', coach: '达伦·贝兹利', squad_gk: '赛尔', squad_def: '史密斯 皮纳克 贝尔 辛格', squad_mid: '伍德 巴巴鲁塞斯 贾斯特', squad_fwd: '麦考瓦特 斯塔门奇 博克斯尔', yellows: 1, reds: 0, injuries: '无重大伤情' },
  ESP: { name: '西班牙', flag: flagImg('es'), rank: 3, conf: 'UEFA', host: false, scorers: '奥尔莫 亚马尔 莫拉塔', coach: '路易斯·德拉富恩特', squad_gk: '西蒙', squad_def: '勒诺尔芒 库巴西 罗德里 佩德里', squad_mid: '亚马尔 奥尔莫 莫拉塔', squad_fwd: '尼科·威廉姆斯 法比安 格里马尔多', yellows: 1, reds: 0, injuries: '无重大伤情' },
  CPV: { name: '佛得角', flag: flagImg('cv'), rank: 72, conf: 'CAF', host: false, scorers: '卡布拉尔 门德斯 塔瓦雷斯', coach: '布比斯塔', squad_gk: '沃齐尼亚', squad_def: '洛佩斯 皮科 安德拉德 门德斯', squad_mid: '卡布拉尔 塔瓦雷斯 蒙泰罗', squad_fwd: '罗德里格斯 富塔多 科斯塔', yellows: 2, reds: 0, injuries: '无重大伤情' },
  KSA: { name: '沙特', flag: flagImg('sa'), rank: 53, conf: 'AFC', host: false, scorers: '阿尔-多萨里 谢赫里 阿尔-布赖坎', coach: '罗伯托·勒纳尔', squad_gk: '阿尔-奥韦斯', squad_def: '阿尔-布莱希 阿卜杜勒哈米德 内维斯 阿尔-多萨里', squad_mid: '谢赫里 阿尔-布赖坎 哈姆丹', squad_fwd: '阿尔-马尔基 坦巴蒂 卡努', yellows: 2, reds: 0, injuries: '无重大伤情' },
  URU: { name: '乌拉圭', flag: flagImg('uy'), rank: 13, conf: 'CONMEBOL', host: false, scorers: '苏亚雷斯 努涅斯 巴尔韦德', coach: '马塞洛·贝尔萨', squad_gk: '罗切特', squad_def: '阿劳霍 卡塞雷斯 巴尔韦德 乌加尔特', squad_mid: '德拉克鲁斯 佩利斯特里 努涅斯', squad_fwd: '苏亚雷斯 托雷斯 希门尼斯', yellows: 2, reds: 0, injuries: '无重大伤情' },
  FRA: { name: '法国', flag: flagImg('fr'), rank: 1, conf: 'UEFA', host: false, scorers: '姆巴佩 格列兹曼 吉鲁', coach: '迪迪埃·德尚', squad_gk: '迈尼昂', squad_def: '萨利巴 于帕梅卡诺 楚阿梅尼 卡马文加', squad_mid: '格列兹曼 姆巴佩 登贝莱', squad_fwd: '吉鲁 巴尔科拉 科纳特', yellows: 1, reds: 0, injuries: '无重大伤情' },
  SEN: { name: '塞内加尔', flag: flagImg('sn'), rank: 20, conf: 'CAF', host: false, scorers: '马内 萨尔 杰克逊', coach: '阿里乌·西塞', squad_gk: '门迪', squad_def: '库里巴利 尼亚卡特 盖耶 卡马拉', squad_mid: '马内 萨尔 杰克逊', squad_fwd: '迪亚洛 迪亚 西马', yellows: 2, reds: 0, injuries: '无重大伤情' },
  IRQ: { name: '伊拉克', flag: flagImg('iq'), rank: 61, conf: 'AFC', host: false, scorers: '阿里 侯赛因 阿姆贾德', coach: '赫苏斯·卡萨斯', squad_gk: '哈桑', squad_def: '纳迪克 阿德南 拉桑 贾西姆', squad_mid: '阿里 侯赛因 阿姆贾德', squad_fwd: '巴耶什 阿特万 苏拉卡', yellows: 3, reds: 1, injuries: '无重大伤情' },
  NOR: { name: '挪威', flag: flagImg('no'), rank: 44, conf: 'UEFA', host: false, scorers: '哈兰德 厄德高 瑟洛特', coach: '施塔尔·索尔巴肯', squad_gk: '尼兰德', squad_def: '厄斯蒂高 阿热尔 厄德高 贝尔格', squad_mid: '努萨 哈兰德 瑟洛特', squad_fwd: '博布 托斯比 瑞尔森', yellows: 1, reds: 0, injuries: '无重大伤情' },
  ARG: { name: '阿根廷', flag: flagImg('ar'), rank: 2, conf: 'CONMEBOL', host: false, scorers: '梅西 劳塔罗 阿尔瓦雷斯', coach: '莱昂内尔·斯卡洛尼', squad_gk: '马丁内斯 穆索 鲁利', squad_def: '罗梅罗 奥塔门迪 马丁内斯L 巴列尔迪 蒙铁尔 莫利纳 塔利亚菲科 梅迪纳', squad_mid: '德保罗 恩佐 麦卡利斯特 帕雷德斯 洛塞尔索 帕拉西奥斯 巴尔科', squad_fwd: '梅西 劳塔罗 阿尔瓦雷斯 冈萨雷斯 阿尔马达 西蒙尼 洛佩斯', yellows: 2, reds: 0, injuries: '无重大伤情' },
  ALG: { name: '阿尔及利亚', flag: flagImg('dz'), rank: 34, conf: 'CAF', host: false, scorers: '马赫雷斯 本塞拜尼 古伊里', coach: '弗拉基米尔·佩特科维奇', squad_gk: '曼德雷亚', squad_def: '本塞拜尼 贝纳伊萨 本纳赛尔 莫里巴', squad_mid: '古伊里 本拉赫马 马赫雷斯', squad_fwd: '阿莫拉 阿乌达尔 泽鲁基', yellows: 2, reds: 0, injuries: '无重大伤情' },
  AUT: { name: '奥地利', flag: flagImg('at'), rank: 26, conf: 'UEFA', host: false, scorers: '鲍姆加特纳 阿瑙托维奇 萨比策', coach: '拉尔夫·朗尼克', squad_gk: '林德纳', squad_def: '波施 林哈特 萨比策 鲍姆加特纳', squad_mid: '塞瓦尔德 阿瑙托维奇 格里里奇', squad_fwd: '莱默尔 维默尔 丹索', yellows: 1, reds: 0, injuries: '无重大伤情' },
  JOR: { name: '约旦', flag: flagImg('jo'), rank: 65, conf: 'AFC', host: false, scorers: '塔马里 奥尔万 纳伊马特', coach: '侯赛因·阿穆塔', squad_gk: '阿布·莱拉', squad_def: '阿拉伯 巴尼·亚辛 马尔迪 塔马里', squad_mid: '纳伊马特 奥尔万 阿贾林', squad_fwd: '哈达德 拉瓦什德 奥尔万', yellows: 1, reds: 0, injuries: '无重大伤情' },
  POR: { name: '葡萄牙', flag: flagImg('pt'), rank: 5, conf: 'UEFA', host: false, scorers: 'C罗 费利克斯 B席', coach: '罗伯托·马丁内斯', squad_gk: '科斯塔', squad_def: '迪亚斯 佩雷拉 B席 维蒂尼亚', squad_mid: '费利克斯 莱奥 C罗', squad_fwd: '内维斯 帕利尼亚 努诺·门德斯', yellows: 1, reds: 0, injuries: '无重大伤情' },
  COD: { name: '民主刚果', flag: flagImg('cd'), rank: 58, conf: 'CAF', host: false, scorers: '巴坎布 维萨 姆布库', coach: '塞巴斯蒂安·德萨布雷', squad_gk: '姆帕西', squad_def: '姆本巴 巴卡 皮克尔 卡延贝', squad_mid: '维萨 巴坎布 姆布库', squad_fwd: '埃利亚 姆武姆巴 卡卢卢', yellows: 2, reds: 0, injuries: '无重大伤情' },
  UZB: { name: '乌兹别克', flag: flagImg('uz'), rank: 55, conf: 'AFC', host: false, scorers: '舒库罗夫 马沙里波夫 谢尔盖耶夫', coach: '斯雷奇科·卡塔内茨', squad_gk: '尤苏波夫', squad_def: '阿里若诺夫 阿舒尔马托夫 舒库罗夫 乌鲁诺夫', squad_mid: '马沙里波夫 谢尔盖耶夫 费祖拉耶夫', squad_fwd: '哈姆罗别科夫 叶尔金诺夫 纳斯鲁拉耶夫', yellows: 2, reds: 0, injuries: '无重大伤情' },
  COL: { name: '哥伦比亚', flag: flagImg('co'), rank: 11, conf: 'CONMEBOL', host: false, scorers: '迪亚斯 哈梅斯 杜兰', coach: '内斯特·洛伦索', squad_gk: '巴尔加斯', squad_def: '桑切斯 卢库米 哈梅斯 乌里韦', squad_mid: '迪亚斯 杜兰 阿斯普里拉', squad_fwd: '里奥斯 莫希卡 米纳', yellows: 2, reds: 0, injuries: '无重大伤情' },
  ENG: { name: '英格兰', flag: flagImg('gb-eng'), rank: 4, conf: 'UEFA', host: false, scorers: '凯恩 萨卡 福登', coach: '托马斯·图赫尔', squad_gk: '皮克福德', squad_def: '斯通斯 格伊 赖斯 贝林厄姆', squad_mid: '帕尔默 萨卡 凯恩', squad_fwd: '福登 戈登 刘易斯', yellows: 1, reds: 0, injuries: '无重大伤情' },
  CRO: { name: '克罗地亚', flag: flagImg('hr'), rank: 12, conf: 'UEFA', host: false, scorers: '克拉马里奇 佩里西奇 格瓦迪奥尔', coach: '兹拉特科·达利奇', squad_gk: '利瓦科维奇', squad_def: '格瓦迪奥尔 舒塔洛 莫德里奇 科瓦契奇', squad_mid: '佩里西奇 克拉马里奇 布迪米尔', squad_fwd: '帕萨利奇 苏契奇 索萨', yellows: 2, reds: 0, injuries: '无重大伤情' },
  GHA: { name: '加纳', flag: flagImg('gh'), rank: 63, conf: 'CAF', host: false, scorers: '库杜斯 阿尤 威廉姆斯', coach: '奥托·阿多', squad_gk: '阿蒂齐吉', squad_def: '萨利苏 门萨 帕蒂 库杜斯', squad_mid: '威廉姆斯 阿尤 塞梅约', squad_fwd: '拉姆普泰 阿希梅鲁 吉安', yellows: 2, reds: 0, injuries: '无重大伤情' },
  PAN: { name: '巴拿马', flag: flagImg('pa'), rank: 67, conf: 'CONCACAF', host: false, scorers: '迪亚斯 法哈多 沃克', coach: '托马斯·克里斯蒂安森', squad_gk: '梅希亚', squad_def: '安德拉德 米勒 卡拉斯基利亚 巴塞纳斯', squad_mid: '迪亚斯 法哈多 沃克', squad_fwd: '贡多拉 戈多伊 穆里略', yellows: 1, reds: 0, injuries: '无重大伤情' },
};

// 小组分组
const GROUPS = {
  A: ['MEX', 'CZE', 'RSA', 'KOR'],
  B: ['CAN', 'BIH', 'QAT', 'SUI'],
  C: ['BRA', 'MAR', 'HAI', 'SCO'],
  D: ['USA', 'PAR', 'AUS', 'TUR'],
  E: ['GER', 'CUW', 'CIV', 'ECU'],
  F: ['NED', 'JPN', 'SWE', 'TUN'],
  G: ['BEL', 'EGY', 'IRN', 'NZL'],
  H: ['ESP', 'CPV', 'KSA', 'URU'],
  I: ['FRA', 'SEN', 'IRQ', 'NOR'],
  J: ['ARG', 'ALG', 'AUT', 'JOR'],
  K: ['POR', 'COD', 'UZB', 'COL'],
  L: ['ENG', 'CRO', 'GHA', 'PAN']
};

// 联合会中文映射
const confName = c => ({UEFA:'欧洲',CONMEBOL:'南美',CAF:'非洲',AFC:'亚洲',CONCACAF:'中北美',OFC:'大洋洲'}[c]||c);

const WD = '日一二三四五六';

// 比赛数据
function M(d, h, a, g, v, fr) {
  const p = require('./predict.js').predict(h, a);
  return {
    home: h, away: a, group: g, venue: v,
    date: '2026-' + d,
    home_score: null, away_score: null,
    status: 'upcoming',
    is_free: fr || false,
    prediction: p
  };
}

const MATCHES = [
  // 小组赛第一轮
  M('06-11', 'MEX', 'RSA', 'A', 'azteca', true),
  M('06-11', 'KOR', 'CZE', 'A', 'akron', true),
  M('06-12', 'CAN', 'BIH', 'B', 'toronto', true),
  M('06-12', 'USA', 'PAR', 'D', 'la'),
  M('06-13', 'QAT', 'SUI', 'B', 'sf'),
  M('06-13', 'BRA', 'MAR', 'C', 'ny'),
  M('06-13', 'HAI', 'SCO', 'C', 'boston'),
  M('06-14', 'AUS', 'TUR', 'D', 'vancouver'),
  M('06-14', 'GER', 'CUW', 'E', 'houston'),
  M('06-14', 'NED', 'JPN', 'F', 'dallas'),
  M('06-14', 'CIV', 'ECU', 'E', 'philly'),
  M('06-14', 'SWE', 'TUN', 'F', 'monterrey'),
  M('06-15', 'ESP', 'CPV', 'H', 'atlanta'),
  M('06-15', 'BEL', 'EGY', 'G', 'seattle'),
  M('06-15', 'KSA', 'URU', 'H', 'miami'),
  M('06-15', 'IRN', 'NZL', 'G', 'la'),
  M('06-16', 'FRA', 'SEN', 'I', 'ny'),
  M('06-16', 'IRQ', 'NOR', 'I', 'boston'),
  M('06-16', 'ARG', 'ALG', 'J', 'kc'),
  M('06-17', 'AUT', 'JOR', 'J', 'sf'),
  M('06-17', 'POR', 'COD', 'K', 'houston'),
  M('06-17', 'ENG', 'CRO', 'L', 'dallas'),
  M('06-17', 'GHA', 'PAN', 'L', 'toronto'),
  M('06-17', 'UZB', 'COL', 'K', 'azteca'),
  // 小组赛第二轮
  M('06-18', 'CZE', 'RSA', 'A', 'atlanta'),
  M('06-18', 'SUI', 'BIH', 'B', 'la'),
  M('06-18', 'CAN', 'QAT', 'B', 'vancouver'),
  M('06-18', 'MEX', 'KOR', 'A', 'akron'),
  M('06-19', 'USA', 'AUS', 'D', 'seattle'),
  M('06-19', 'SCO', 'MAR', 'C', 'boston'),
  M('06-19', 'BRA', 'HAI', 'C', 'philly'),
  M('06-19', 'TUR', 'PAR', 'D', 'sf'),
  M('06-20', 'NED', 'SWE', 'F', 'houston'),
  M('06-20', 'GER', 'CIV', 'E', 'toronto'),
  M('06-20', 'ECU', 'CUW', 'E', 'kc'),
  M('06-21', 'TUN', 'JPN', 'F', 'monterrey'),
  M('06-21', 'ESP', 'KSA', 'H', 'atlanta'),
  M('06-21', 'BEL', 'IRN', 'G', 'la'),
  M('06-21', 'URU', 'CPV', 'H', 'miami'),
  M('06-21', 'NZL', 'EGY', 'G', 'vancouver'),
  M('06-22', 'ARG', 'AUT', 'J', 'dallas'),
  M('06-22', 'FRA', 'IRQ', 'I', 'philly'),
  M('06-22', 'NOR', 'SEN', 'I', 'ny'),
  M('06-22', 'JOR', 'ALG', 'J', 'sf'),
  M('06-23', 'POR', 'UZB', 'K', 'houston'),
  M('06-23', 'ENG', 'GHA', 'L', 'boston'),
  M('06-23', 'PAN', 'CRO', 'L', 'toronto'),
  M('06-23', 'COL', 'COD', 'K', 'akron'),
  // 小组赛第三轮
  M('06-24', 'SUI', 'CAN', 'B', 'vancouver'),
  M('06-24', 'BIH', 'QAT', 'B', 'seattle'),
  M('06-24', 'SCO', 'BRA', 'C', 'miami'),
  M('06-24', 'MAR', 'HAI', 'C', 'atlanta'),
  M('06-24', 'CZE', 'MEX', 'A', 'azteca'),
  M('06-24', 'RSA', 'KOR', 'A', 'monterrey'),
  M('06-25', 'CUW', 'CIV', 'E', 'philly'),
  M('06-25', 'ECU', 'GER', 'E', 'ny'),
  M('06-25', 'JPN', 'SWE', 'F', 'dallas'),
  M('06-25', 'TUN', 'NED', 'F', 'kc'),
  M('06-25', 'TUR', 'USA', 'D', 'la'),
  M('06-25', 'PAR', 'AUS', 'D', 'sf'),
  M('06-26', 'NOR', 'FRA', 'I', 'boston'),
  M('06-26', 'SEN', 'IRQ', 'I', 'toronto'),
  M('06-26', 'CPV', 'KSA', 'H', 'houston'),
  M('06-26', 'URU', 'ESP', 'H', 'akron'),
  M('06-26', 'EGY', 'IRN', 'G', 'seattle'),
  M('06-26', 'NZL', 'BEL', 'G', 'vancouver'),
  M('06-27', 'PAN', 'ENG', 'L', 'ny'),
  M('06-27', 'CRO', 'GHA', 'L', 'philly'),
  M('06-27', 'COL', 'POR', 'K', 'miami'),
  M('06-27', 'COD', 'UZB', 'K', 'atlanta'),
  M('06-27', 'ALG', 'AUT', 'J', 'kc'),
  M('06-27', 'JOR', 'ARG', 'J', 'dallas')
];

// 开球时间（美东时间）
const ET_KICKOFF = {};
(function () {
  const K = '0611=15:00;22:00|0612=15:00;21:00|0613=15:00;18:00;21:00|0614=00:00;13:00;16:00;19:00;22:00|0615=12:00;15:00;18:00;21:00|0616=15:00;18:00;21:00|0617=00:00;13:00;16:00;19:00;22:00|0618=12:00;15:00;18:00;21:00|0619=15:00;18:00;20:30;23:00|0620=13:00;16:00;20:00|0621=00:00;12:00;15:00;18:00;21:00|0622=13:00;17:00;20:00;23:00|0623=13:00;16:00;19:00;22:00|0624=15:00;15:00;18:00;18:00;21:00;21:00|0625=16:00;16:00;19:00;19:00;22:00;22:00|0626=15:00;15:00;20:00;20:00;23:00;23:00|0627=17:00;17:00;19:30;19:30;22:00;22:00'.split('|');
  K.forEach(x => {
    const d = x.substring(0, 4);
    const ts = x.substring(5).split(';');
    ET_KICKOFF[d] = ts;
  });
})();

// 获取北京时间的比赛日期
function bjDate(m) {
  const dk = m.date.replace(/-/g, '').substring(4);
  const ets = ET_KICKOFF[dk] || ['15:00'];
  let idx = 0;
  const dms = [];
  MATCHES.forEach(x => { if (x.date === m.date) dms.push(x); });
  idx = dms.findIndex(x => x === m || (x.home === m.home && x.away === m.away && x.date === m.date));
  const et = ets[Math.min(idx < 0 ? 0 : idx, ets.length - 1)];
  const eh = parseInt(et.split(':')[0]);
  const bj = eh + 12;
  const nd = bj >= 24 ? 1 : 0;
  const p = m.date.split('-');
  const d = new Date(Date.UTC(2026, parseInt(p[1]) - 1, parseInt(p[2])));
  d.setUTCDate(d.getUTCDate() + nd);
  return '2026年' + (d.getUTCMonth() + 1) + '月' + d.getUTCDate() + '日 周' + WD[d.getUTCDay()];
}

// 获取比赛北京时间
function fmtH(m) {
  const dk = m.date.replace(/-/g, '').substring(4);
  const ets = ET_KICKOFF[dk] || ['15:00'];
  let idx = 0;
  const dms = [];
  MATCHES.forEach(x => { if (x.date === m.date) dms.push(x); });
  idx = dms.findIndex(x => x === m || (x.home === m.home && x.away === m.away && x.date === m.date));
  const et = ets[Math.min(idx < 0 ? 0 : idx, ets.length - 1)];
  const [lh, lm] = et.split(':').map(Number);
  const bj = lh + 12;
  const bj2 = bj >= 24 ? bj - 24 : bj;
  return String(bj2).padStart(2, '0') + ':' + String(lm).padStart(2, '0');
}

// 通过索引查找比赛（给每个 match 加上 idx）
MATCHES.forEach((m, i) => { m.idx = i; });

// 辅助函数
function name(t) { return (TEAMS[t] || {}).name || t; }
function flg(t)  { return (TEAMS[t] || {}).flag || ''; }
function rank(t) { return (TEAMS[t] || {}).rank || 0; }

function stageL(g) { return (g >= 'A' && g <= 'L') ? g + '组' : '淘汰赛'; }
function scls(s) { return s === 'live' ? 'sl' : s === 'finished' ? 'sf' : 'su'; }
function stxt(s) { return s === 'live' ? '进行中' : s === 'finished' ? '已结束' : '未开始'; }
function recL(r) { return r === 'home' ? '主胜' : r === 'draw' ? '平局' : '客胜'; }
function recColor(r) { return r === 'home' ? 'var(--g1)' : r === 'draw' ? 'var(--g2)' : 'var(--g3)'; }

function lk(i) { return !MATCHES[i].is_free && !getApp().globalData.isPaid && i > 2; }
function predLk(i) { return !getApp().globalData.isPaid && i > 2; }

// 计算小组积分
function calcStandings(g) {
  const teams = {};
  GROUPS[g].forEach(t => {
    teams[t] = { code: t, rank: TEAMS[t].rank, pts: 0, gf: 0, ga: 0, gp: 0, w: 0, d: 0, l: 0 };
  });
  MATCHES.filter(m => m.group === g && m.status === 'finished' && m.home_score != null).forEach(m => {
    const h = teams[m.home], a = teams[m.away];
    h.gp++; a.gp++;
    h.gf += m.home_score; h.ga += m.away_score;
    a.gf += m.away_score; a.ga += m.home_score;
    if (m.home_score > m.away_score) { h.pts += 3; h.w++; a.l++; }
    else if (m.away_score > m.home_score) { a.pts += 3; a.w++; h.l++; }
    else { h.pts += 1; a.pts += 1; h.d++; a.d++; }
  });
  return Object.values(teams).sort((a, b) =>
    b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf
  );
}

// ===== 排行榜数据由 getLeaderboard 云函数从 user_predictions + matches 集合实时计算 =====
// 不再使用本地模拟数据

// 中文队名 → 三字代码映射
function codeByName(cnName) {
  for (const [code, info] of Object.entries(TEAMS)) {
    if (info.name === cnName) return code;
  }
  return '';
}

// 轮播图数据 — newsId 对应 NEWS_LIST 中的 id，点击跳转新闻详情
const CAROUSEL_DATA = [
  { newsId: 'n1', img: 'https://inews.gtimg.com/om_ls/ODQMUgCaL3iN1_F16OrY80LTMDYNp4C-6E0Nc49CdtgXYAA_640330/0', t: '韩国概率70%西班牙大热', d: '超级计算机预测洪明甫率队晋级前景' },
  { newsId: 'n2', img: 'https://inews.gtimg.com/om_ls/OBkBXpPCVLasEbctEdU556FclY8nWMZqo3HBHFN7geyjoAA_640330/0', t: '世界杯成足坛诸神黄昏', d: '梅西C罗迎来最后一舞，传奇终章即将上演' },
  { newsId: 'n3', img: 'https://inews.gtimg.com/om_ls/Ot2nTp_eo75nI1hWbtBgDUBEhkQzeEhXhveOOFkSB6ulYAA_640330/0', t: 'A组巡礼：四洲混战组', d: '墨西哥揭幕战迎南非，韩国捷克谁突围' },
  { newsId: 'n4', img: 'https://inews.gtimg.com/om_ls/OqXlWoyBpKE6sYPiqwzwA_JbepEawM8EfiQQfkJt2m0nAAA_200200/0', t: '2026世界杯赛制全解读', d: '第三名有晋级资格，同分先看净胜球' },
  { newsId: 'n5', img: '/images/prizes/prize-promo.jpg', t: '参与2026世界杯预测竞猜，精美礼品等你来拿', d: '一等奖吉祥物套装 · 二等奖比赛用球 · 三等奖运动背包' }
];

// 新闻列表 — 赛事信息页的新闻呈现，首页轮播也跳转这里
const NEWS_LIST = [
  { id: 'n1', title: '韩国概率70%西班牙夺冠大热', date: '2026-06-03', source: '体育峰云', summary: '超级计算机预测韩国队晋级32强概率70.35%，洪明甫军团在小组赛前景乐观。西班牙男足夺冠概率最高，成为本届头号热门球队。', img: 'https://inews.gtimg.com/om_ls/ODQMUgCaL3iN1_F16OrY80LTMDYNp4C-6E0Nc49CdtgXYAA_640330/0', url: 'https://view.inews.qq.com/a/20260603A06HID00?scene=news-skill' },
  { id: 'n2', title: '世界杯成足坛诸神黄昏', date: '2026-06-03', source: '足球推文', summary: '梅西、C罗等传奇球星或迎世界杯最后一舞。1248名球员中357人有过往参赛经历，891人将迎来首秀。足坛新老交替时刻即将到来，一代巨星即将谢幕。', img: 'https://inews.gtimg.com/om_ls/OBkBXpPCVLasEbctEdU556FclY8nWMZqo3HBHFN7geyjoAA_640330/0', url: 'https://view.inews.qq.com/a/20260603A068LN00?scene=news-skill' },
  { id: 'n3', title: 'A组巡礼：四洲混战谁能突围', date: '2026-06-03', source: '新华社新闻', summary: '揭幕战由墨西哥迎战南非，A组集齐四大洲力量没有绝对碾压。韩国与捷克争夺出线资格，南非伺机搅局，四洲混战悬念拉满，晋级之路没有轻松选项。', img: 'https://inews.gtimg.com/om_ls/Ot2nTp_eo75nI1hWbtBgDUBEhkQzeEhXhveOOFkSB6ulYAA_640330/0', url: 'https://view.inews.qq.com/a/20260603A06AEA00?scene=news-skill' },
  { id: 'n4', title: '2026世界杯赛制全解读', date: '2026-06-03', source: '懂球帝', summary: '48支球队分12组每组4队，前2名直接晋级。8个最佳小组第三名同样出线，凑齐32强。同分先看净胜球再看进球数。全新赛制让每场比赛都充满悬念。', img: 'https://inews.gtimg.com/om_ls/OqXlWoyBpKE6sYPiqwzwA_JbepEawM8EfiQQfkJt2m0nAAA_200200/0', url: 'https://view.inews.qq.com/a/20260603A06NNR00?scene=news-skill' },
  { id: 'n5', title: '参与2026世界杯预测竞猜，精美礼品等你来拿！', date: '2026-05-25', source: '本平台', summary: '参与2026世界杯预测竞猜，精美礼品等你来拿。\n\n一等奖：世界杯吉祥物公仔套装 25cm\n二等奖：世界杯官方比赛用球 TRIONDA（复刻版）\n三等奖：世界杯主题运动背包\n\n每奖仅1人；同分随机抽选。完善个人信息即可参与，兑奖请联系客服。', img: '/images/prizes/prize-1st.jpg', imgs: ['/images/prizes/prize-2nd.jpg', '/images/prizes/prize-3rd.jpg'] },
  { id: 'n6', title: '收藏！世界杯观赛指南', date: '2026-06-03', source: '人民日报', summary: '首次三国联办的世界杯即将开幕，48队新赛制让每场更具悬念。小组前两名直接晋级，8个最佳第三名出线，淘汰赛阶段赛程密集精彩不断。', img: 'https://inews.gtimg.com/om_ls/OxjmC5lOIf5hNf2mdU27zNr4zOGzV-Z9ruxvqP5lgma5oAA_640330/0', url: 'https://view.inews.qq.com/a/20260603A05XOX00?scene=news-skill' },
  { id: 'n7', title: '世界杯大名单创全新纪录', date: '2026-06-03', source: '体育峰云', summary: '国际足联正式公布全部参赛队伍注册名单，48队总计1248名球员完成报名创单届纪录。梅西、C罗双双达成六届参赛里程碑，892名球员将迎来世界杯首秀。', img: 'https://inews.gtimg.com/om_ls/OkXvw_8CzvmI8ZUHYccmAtaYwqWYyfMhOmEn3emGx06r4AA_640330/0', url: 'https://view.inews.qq.com/a/20260603A051E700?scene=news-skill' },
  { id: 'n8', title: '世界杯在即墨西哥城蝾螈化引争议', date: '2026-06-03', source: '新华社新闻', summary: '墨西哥城以当地特有蝾螈形象装点全城迎接揭幕战。"城市蝾螈化"引发当地民众热议：为重大赛事进行的城市改造究竟应走向何方。', img: '', url: 'https://view.inews.qq.com/a/20260603A069EW00?scene=news-skill' },
  { id: 'n9', title: '世界杯中国制造率先上场', date: '2026-06-03', source: '中国新闻网', summary: '世界杯尚未开幕，义乌制造已提前火爆。足球、球衣、旗帜、玩具"尖叫鸡"等周边产品畅销全球，赛事经济折射中国制造抓住机遇转型升级。', img: 'https://inews.gtimg.com/om_ls/OvMjz6zuIAwQT1AcNhIPf5tUaGLlFmz71zI7rejTy0dUkAA_640330/0', url: 'https://view.inews.qq.com/a/20260603A05LL700?scene=news-skill' },
  { id: 'n10', title: '小组赛球衣：葡萄牙全主场作战', date: '2026-06-03', source: '雷速体育', summary: '国际足联公布小组赛球衣安排：葡萄牙、荷兰、日本全穿主场球衣。阿根廷、西班牙等队一场穿客场。巴西和法国各有三套搭配方案亮相。', img: 'https://inews.gtimg.com/om_ls/OV1dkbasna3l3juPczRQr1yvReEPKCv8pUbFZEmXTXUKYAA_640330/0', url: 'https://view.inews.qq.com/a/20260603A04LNV00?scene=news-skill' },
  { id: 'n11', title: '世界杯确定阵容观赛指南来了', date: '2026-06-03', source: '观察者网', summary: '国际足联发布最终参赛名单，48队1248名球员创纪录。赛事横跨39天104场比赛，从揭幕战到决赛天天有硬仗。891名球员将迎个人世界杯首秀。', img: 'https://inews.gtimg.com/om_ls/OXa1lW8wOejBD365CJbyqZPuNJnQ1FEqczLwTVutYu3oIAA_640330/0', url: 'https://view.inews.qq.com/a/20260603A056QH00?scene=news-skill' },
  { id: 'n12', title: '印度拿下世界杯本土转播权', date: '2026-06-03', source: '大圣撩球', summary: '齐伊娱乐集团与国际足联达成协议，拿下2026世界杯在印度地区的独家转播权益。历经数月拉锯谈判后双方敲定合作，在板球版权市场受挫后意义重大。', img: 'https://inews.gtimg.com/om_ls/OVn7lOBzbN4DLZU85kNJSM6_ZGWkQW3oTBQ_raGvuF2goAA_640330/0', url: 'https://view.inews.qq.com/a/20260603A05JG300?scene=news-skill' },
  { id: 'n13', title: '非洲雄狮 · 摩洛哥卷土重来', date: '2026-05-30', source: 'FIFA官方', summary: '布努、哈基米、齐耶赫组成的豪华阵容，摩洛哥誓言超越上届四强成绩。' },
  { id: 'n14', title: '预测功能升级 · 实况同步上线', date: '2026-05-31', source: '本平台', summary: '赛事期间每45分钟同步一次实况数据，射手榜/助攻榜/排名实时更新。付费9.9解锁全部预测。' },
  { id: 'n15', title: '2026世界杯小组赛分组全解析', date: '2026-06-01', source: 'FIFA官方', summary: '12个小组48支球队全面分析，A组墨西哥主场优势，G组法国阿根廷强强对话，K组巴西实力碾压。' }
];

module.exports = {
  TEAMS, GROUPS, MATCHES, VENUES, CAROUSEL_DATA, NEWS_LIST,
  name, flg, rank, stageL, scls, stxt, recL, recColor, lk, predLk,
  calcStandings, bjDate, fmtH, confName, codeByName
};
