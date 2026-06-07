// syncTeamData — 从 standings 集合同步球队战绩到 teams 集合
// 同时初始化纪律/伤病/阵容/射手字段（赛前为 0/空，比赛开始后由 syncMatchData 更新）
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

// 静态教练数据（赛事开始后可由 API 补充）
const COACH_DATA = {
  '墨西哥':'哈维尔·阿吉雷','捷克':'伊万·哈谢克','南非':'雨果·布罗斯','韩国':'洪明甫',
  '加拿大':'杰西·马什','波黑':'塞尔吉·巴巴雷茨','卡塔尔':'卡洛斯·奎罗斯','瑞士':'穆拉特·雅金',
  '巴西':'多里瓦尔','摩洛哥':'瓦利德·雷格拉吉','海地':'塞巴斯蒂安·米涅','苏格兰':'史蒂夫·克拉克',
  '美国':'毛里西奥·波切蒂诺','巴拉圭':'古斯塔沃·阿尔法罗','澳大利亚':'托尼·波波维奇','土耳其':'文森佐·蒙特拉',
  '德国':'尤利安·纳格尔斯曼','库拉索':'迪克·阿德福卡特','科特迪瓦':'埃梅尔斯·法埃','厄瓜多尔':'塞巴斯蒂安·贝卡切斯',
  '荷兰':'罗纳德·科曼','日本':'森保一','瑞典':'容·达尔·托马森','突尼斯':'法鲁兹·本·苏莱曼',
  '比利时':'多梅尼科·特德斯科','埃及':'鲁伊·维多利亚','伊朗':'阿米尔·加勒诺伊','新西兰':'达伦·贝兹利',
  '西班牙':'路易斯·德拉富恩特','佛得角':'布比斯塔','沙特':'罗伯托·曼奇尼','乌拉圭':'迭戈·阿隆索',
  '法国':'迪迪埃·德尚','塞内加尔':'阿里乌·西塞','伊拉克':'赫苏斯·卡萨斯','挪威':'施塔尔·索尔巴肯',
  '阿根廷':'莱昂内尔·斯卡洛尼','阿尔及利亚':'弗拉基米尔·佩特科维奇','奥地利':'拉尔夫·朗尼克','约旦':'侯赛因·阿穆塔',
  '葡萄牙':'罗伯托·马丁内斯','民主刚果':'塞巴斯蒂安·德萨布雷','乌兹别克':'斯雷奇科·卡塔内茨','哥伦比亚':'内斯特·洛伦索',
  '英格兰':'李·卡斯利','克罗地亚':'兹拉特科·达利奇','加纳':'奥托·阿多','巴拿马':'托马斯·克里斯蒂安森',
};

exports.main = async () => {
  try {
    const teamsColl = db.collection('teams');
    const standingsColl = db.collection('standings');

    const standings = await standingsColl.get();
    console.log('[syncTeam] 读取到 ' + standings.data.length + ' 条排名');

    let upserted = 0;
    const seen = new Set();

    for (const s of standings.data) {
      const teamName = s.team;
      if (!teamName || seen.has(teamName)) continue;
      seen.add(teamName);

      const data = {
        name: teamName,
        flag: s.flag || '',
        group: s.group || '',
        gp: s.gp || 0, w: s.w || 0, d: s.d || 0, l: s.l || 0,
        gf: s.gf || 0, ga: s.ga || 0, gd: s.gd || 0, pts: s.pts || 0,
        form: s.form || '',
        coach: COACH_DATA[teamName] || '待更新',
        // 纪律/伤病/射手/阵容 — 赛前初始化为 0/空
        // 比赛开始后由 syncMatchData 从 api-football fixtures/statistics 同步更新
        yellows: 0,
        reds: 0,
        injuries: '',
        scorers: '',
        squad: '',
        updated_at: db.serverDate()
      };

      const exist = await teamsColl.where({ name: teamName }).get();
      if (exist.data.length > 0) {
        // update 时不覆盖已有的 yellows/reds/injuries/scorers/squad（保留已同步的真实数据）
        const existing = exist.data[0];
        const updateData = {
          gp: data.gp, w: data.w, d: data.d, l: data.l,
          gf: data.gf, ga: data.ga, gd: data.gd, pts: data.pts,
          form: data.form,
          coach: existing.coach || data.coach,
          yellows: existing.yellows != null ? existing.yellows : 0,
          reds: existing.reds != null ? existing.reds : 0,
          injuries: existing.injuries || '',
          scorers: existing.scorers || '',
          squad: existing.squad || '',
          updated_at: db.serverDate()
        };
        await teamsColl.doc(existing._id).update({ data: updateData });
      } else {
        await teamsColl.add({ data: { ...data, created_at: db.serverDate() } });
      }
      upserted++;
    }

    return {
      code: 0,
      data: { upserted, syncedAt: new Date().toISOString() },
      message: '球队数据同步完成：' + upserted + ' 支球队'
    };
  } catch (err) {
    console.error('[syncTeam]', err);
    return { code: -1, message: err.message };
  }
};
