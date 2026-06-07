// 2026世界杯球队数据初始化脚本
// 运行方法：在微信云开发控制台中，进入"数据库" -> "teams"集合 -> "添加记录"
// 或者使用云函数批量导入

const teams = [
  // 东道主（自动晋级）
  { team_id: 1, name: 'USA', flag: 'https://media.api-sports.io/flags/us.svg', group: 'A', fifa_code: 'USA' },
  { team_id: 2, name: 'Mexico', flag: 'https://media.api-sports.io/flags/mx.svg', group: 'A', fifa_code: 'MEX' },
  { team_id: 3, name: 'Canada', flag: 'https://media.api-sports.io/flags/ca.svg', group: 'B', fifa_code: 'CAN' },

  // 欧洲区（UEFA）- 16支球队
  { team_id: 10, name: 'Germany', flag: 'https://media.api-sports.io/flags/de.svg', group: 'A', fifa_code: 'GER' },
  { team_id: 11, name: 'France', flag: 'https://media.api-sports.io/flags/fr.svg', group: 'D', fifa_code: 'FRA' },
  { team_id: 12, name: 'Spain', flag: 'https://media.api-sports.io/flags/es.svg', group: 'E', fifa_code: 'ESP' },
  { team_id: 13, name: 'England', flag: 'https://media.api-sports.io/flags/gb-eng.svg', group: 'B', fifa_code: 'ENG' },
  { team_id: 14, name: 'Portugal', flag: 'https://media.api-sports.io/flags/pt.svg', group: 'F', fifa_code: 'POR' },
  { team_id: 15, name: 'Netherlands', flag: 'https://media.api-sports.io/flags/nl.svg', group: 'C', fifa_code: 'NED' },
  { team_id: 16, name: 'Italy', flag: 'https://media.api-sports.io/flags/it.svg', group: 'E', fifa_code: 'ITA' },
  { team_id: 17, name: 'Croatia', flag: 'https://media.api-sports.io/flags/hr.svg', group: 'F', fifa_code: 'CRO' },
  { team_id: 18, name: 'Belgium', flag: 'https://media.api-sports.io/flags/be.svg', group: 'D', fifa_code: 'BEL' },
  { team_id: 19, name: 'Switzerland', flag: 'https://media.api-sports.io/flags/ch.svg', group: 'C', fifa_code: 'SUI' },
  { team_id: 20, name: 'Denmark', flag: 'https://media.api-sports.io/flags/dk.svg', group: 'G', fifa_code: 'DEN' },
  { team_id: 21, name: 'Poland', flag: 'https://media.api-sports.io/flags/pl.svg', group: 'G', fifa_code: 'POL' },
  { team_id: 22, name: 'Serbia', flag: 'https://media.api-sports.io/flags/rs.svg', group: 'H', fifa_code: 'SRB' },
  { team_id: 23, name: 'Ukraine', flag: 'https://media.api-sports.io/flags/ua.svg', group: 'H', fifa_code: 'UKR' },
  { team_id: 24, name: 'Turkey', flag: 'https://media.api-sports.io/flags/tr.svg', group: 'B', fifa_code: 'TUR' },
  { team_id: 25, name: 'Austria', flag: 'https://media.api-sports.io/flags/at.svg', group: 'F', fifa_code: 'AUT' },

  // 南美区（CONMEBOL）- 6支球队
  { team_id: 30, name: 'Brazil', flag: 'https://media.api-sports.io/flags/br.svg', group: 'G', fifa_code: 'BRA' },
  { team_id: 31, name: 'Argentina', flag: 'https://media.api-sports.io/flags/ar.svg', group: 'C', fifa_code: 'ARG' },
  { team_id: 32, name: 'Uruguay', flag: 'https://media.api-sports.io/flags/uy.svg', group: 'E', fifa_code: 'URU' },
  { team_id: 33, name: 'Colombia', flag: 'https://media.api-sports.io/flags/co.svg', group: 'H', fifa_code: 'COL' },
  { team_id: 34, name: 'Ecuador', flag: 'https://media.api-sports.io/flags/ec.svg', group: 'A', fifa_code: 'ECU' },
  { team_id: 35, name: 'Paraguay', flag: 'https://media.api-sports.io/flags/py.svg', group: 'D', fifa_code: 'PAR' },

  // 非洲区（CAF）- 9支球队
  { team_id: 40, name: 'Senegal', flag: 'https://media.api-sports.io/flags/sn.svg', group: 'A', fifa_code: 'SEN' },
  { team_id: 41, name: 'Morocco', flag: 'https://media.api-sports.io/flags/ma.svg', group: 'C', fifa_code: 'MAR' },
  { team_id: 42, name: 'Tunisia', flag: 'https://media.api-sports.io/flags/tn.svg', group: 'E', fifa_code: 'TUN' },
  { team_id: 43, name: 'Nigeria', flag: 'https://media.api-sports.io/flags/ng.svg', group: 'B', fifa_code: 'NGA' },
  { team_id: 44, name: 'Cameroon', flag: 'https://media.api-sports.io/flags/cm.svg', group: 'F', fifa_code: 'CMR' },
  { team_id: 45, name: 'Egypt', flag: 'https://media.api-sports.io/flags/eg.svg', group: 'G', fifa_code: 'EGY' },
  { team_id: 46, name: 'Ghana', flag: 'https://media.api-sports.io/flags/gh.svg', group: 'D', fifa_code: 'GHA' },
  { team_id: 47, name: 'Ivory Coast', flag: 'https://media.api-sports.io/flags/ci.svg', group: 'H', fifa_code: 'CIV' },
  { team_id: 48, name: 'South Africa', flag: 'https://media.api-sports.io/flags/za.svg', group: 'B', fifa_code: 'RSA' },

  // 亚洲区（AFC）- 8支球队
  { team_id: 50, name: 'Japan', flag: 'https://media.api-sports.io/flags/jp.svg', group: 'E', fifa_code: 'JPN' },
  { team_id: 51, name: 'South Korea', flag: 'https://media.api-sports.io/flags/kr.svg', group: 'H', fifa_code: 'KOR' },
  { team_id: 52, name: 'Iran', flag: 'https://media.api-sports.io/flags/ir.svg', group: 'C', fifa_code: 'IRN' },
  { team_id: 53, name: 'Saudi Arabia', flag: 'https://media.api-sports.io/flags/sa.svg', group: 'F', fifa_code: 'KSA' },
  { team_id: 54, name: 'Australia', flag: 'https://media.api-sports.io/flags/au.svg', group: 'G', fifa_code: 'AUS' },
  { team_id: 55, name: 'Qatar', flag: 'https://media.api-sports.io/flags/qa.svg', group: 'A', fifa_code: 'QAT' },
  { team_id: 56, name: 'Uzbekistan', flag: 'https://media.api-sports.io/flags/uz.svg', group: 'D', fifa_code: 'UZB' },
  { team_id: 57, name: 'Jordan', flag: 'https://media.api-sports.io/flags/jo.svg', group: 'F', fifa_code: 'JOR' },

  // 中北美及加勒比海区（CONCACAF）- 6支球队（含东道主）
  // USA、Mexico、Canada 已在上面列出
  { team_id: 60, name: 'Costa Rica', flag: 'https://media.api-sports.io/flags/cr.svg', group: 'E', fifa_code: 'CRC' },
  { team_id: 61, name: 'Jamaica', flag: 'https://media.api-sports.io/flags/jm.svg', group: 'B', fifa_code: 'JAM' },
  { team_id: 62, name: 'Panama', flag: 'https://media.api-sports.io/flags/pa.svg', group: 'C', fifa_code: 'PAN' },

  // 大洋洲区（OFC）- 1支球队
  { team_id: 70, name: 'New Zealand', flag: 'https://media.api-sports.io/flags/nz.svg', group: 'G', fifa_code: 'NZL' },

  // 附加赛胜者（略）
];

// 导出数据（用于云函数批量导入）
module.exports = { teams };

// 云函数批量导入代码（示例）：
/*
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const { teams } = require('./teams-data.js');
  
  for (const team of teams) {
    await db.collection('teams').add({
      data: {
        ...team,
        created_at: db.serverDate()
      }
    });
  }
  
  return { code: 0, message: `成功导入 ${teams.length} 支球队` };
};
*/
