const fs=require('fs');
let h=fs.readFileSync('D:/软件/workbuddy工作空间/deliverables/worldcup2026/h5/index.html','utf8');

// ===== FIX 1: 赛程卡片显示开球时间 =====
h=h.replace('<span class="mc_time">${fmt(m.date)}</span>',
  '<span class="mc_time">${fmtT(m)}</span>');

// ===== FIX 2: 用字符串切片替换 fmtT =====
const fmtTStart=h.indexOf('function fmtT(m)');
const fmtDEnd=h.indexOf('function fmtD(d)', fmtTStart);
const newFmtT=`function fmtT(m){const VEN_TZ={azteca:-6,akron:-6,toronto:-4,la:-7,boston:-4,vancouver:-7,ny:-4,sf:-7,philly:-4,houston:-5,dallas:-5,monterrey:-6,miami:-4,atlanta:-4,seattle:-7,kc:-5};const ET_S={1:['15:00'],2:['15:00','22:00'],3:['15:00','18:00','21:00'],4:['12:00','15:00','18:00','21:00'],5:['00:00','13:00','16:00','19:00','22:00'],6:['15:00','15:00','18:00','18:00','21:00','21:00']};const dms=[];matches.forEach(x=>{if(x.date===m.date)dms.push(x)});const idx=dms.findIndex(x=>x===m||(x.home===m.home&&x.away===m.away&&x.date===m.date));const n=Math.min(dms.length,6);const slots=ET_S[n]||ET_S[4];const et=slots[Math.min(idx<0?0:idx,n-1)];const[lh,lm]=et.split(':').map(Number);const utcoff=VEN_TZ[m.venue]||-4;const bj=lh+(8-utcoff);const bj2=bj>=24?bj-24:bj<0?bj+24:bj;return String(bj2).padStart(2,'0')+':'+String(lm).padStart(2,'0')+' 北京时间';}
`;
h=h.substring(0,fmtTStart)+newFmtT+h.substring(fmtDEnd);

// ===== FIX 3: 组内赛程时间换行 =====
h=h.replace('${fmtD(m.date)} ${fmtT(m)}',
  '${fmtD(m.date)}<br>${fmtT(m)}');

// ===== FIX 4: 详情时间换行 =====
h=h.replace('<div class="ii"><span class="ii__l">时间</span>${fmtD(m.date)}<br>${fmtT(m)}',
  '<div class="ii"><span class="ii__l">时间</span>${fmtD(m.date)}<br>${fmtT(m)}');

// ===== ARCH NOTES =====
const archNote=`
<!-- ARCH: 1. cron每5分钟拉API更新 2. wx.requestPayment替换simPay 3. 排行榜等模拟数据换服务端API -->
`;
h=h.replace('</body>', archNote+'\n</body>');

// Verify JS
try{
  new Function(h.match(/<script>([\s\S]*?)<\/script>/)[1]);
  console.log('JS OK');
}catch(e){
  console.log('JS ERROR:', e.message.substring(0,100));
  process.exit(1);
}
let d=0;for(let i=0;i<h.length;i++){if(h.substring(i,i+4)==='<div')d++;else if(h.substring(i,i+6)==='</div>')d--;}
console.log('Div:', d);
fs.writeFileSync('D:/软件/workbuddy工作空间/deliverables/worldcup2026/h5/index.html',h);
console.log('Done', h.length);
