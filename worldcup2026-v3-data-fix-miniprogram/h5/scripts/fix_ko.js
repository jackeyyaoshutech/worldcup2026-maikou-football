const fs=require('fs');
let h=fs.readFileSync('D:/软件/workbuddy工作空间/deliverables/worldcup2026/h5/index.html','utf8');

// 1. Add kickoff time to group match schedule  
h=h.replace(
  '<span style="color:var(--t3);font-size:10px;min-width:55px">${fmtD(m.date)}</span>',
  '<span style="color:var(--t3);font-size:10px;min-width:70px;white-space:nowrap">${fmtD(m.date)} ${fmt(m.date)}</span>'
);

// 2. Move scorer country/goals left (22px+12px from 36+18)
h=h.replace('min-width:36px;text-align:left','min-width:22px;text-align:left');
h=h.replace('min-width:18px;text-align:left;font-weight:800','min-width:12px;text-align:left;font-weight:800');

// 3. Fix renderGroups to use name() function for team names
h=h.replace(
  '<td class="gt gtn"><img src="${flg(s.code)}" alt="" loading="lazy" onerror="this.style.display=\'none\'">${s.name}</td>',
  '<td class="gt gtn"><img src="${flg(s.code)}" alt="" loading="lazy" onerror="this.style.display=\'none\'">${name(s.code)}</td>'
);

// 4. Replace theme picker with dynamic version
const oldTheme = '<div class="theme-c theme-c--a" onclick="setTheme(\'blue\')"><div class="th-dot th-d--b">🏆</div><div>荣耀球场</div></div><div class="theme-c" onclick="setTheme(\'red\')"><div class="th-dot th-d--r">🔥</div><div>红色风暴</div></div><div class="theme-c" onclick="setTheme(\'green\')"><div class="th-dot th-d--g">⚽</div><div>绿茵传奇</div></div>';
const newTheme = '<div style="display:flex;gap:8px" id="theme-pick"></div>';
h=h.replace(
  '<div style="display:flex;gap:8px">'+oldTheme+'</div>',
  newTheme
);

// 5. Update theme functions
h=h.replace(
  'function setTheme(t){curTheme=t;localStorage.setItem(\'wc2026_theme\',t);document.body.className=t===\'red\'?\'th-red\':t===\'green\'?\'th-green\':\'\';document.querySelectorAll(\'.theme-c\').forEach((c,j)=>{c.classList.toggle(\'theme-c--a\',(j===0&&t===\'blue\')||(j===1&&t===\'red\')||(j===2&&t===\'green\'));});}',
  'function setTheme(t){curTheme=t;localStorage.setItem(\'wc2026_theme\',t);document.body.className=t===\'red\'?\'th-red\':t===\'green\'?\'th-green\':\'\';renderTheme();}function renderTheme(){var el=document.getElementById(\'theme-pick\');if(!el)return;el.innerHTML=[{k:\'blue\',n:\'荣耀球场\',i:\'🏆\'},{k:\'red\',n:\'红色风暴\',i:\'🔥\'},{k:\'green\',n:\'绿茵传奇\',i:\'⚽\'}].map(function(t){return\'<div style="flex:1;padding:12px 6px 10px;border-radius:10px;border:2px solid \'+(curTheme===t.k?\'var(--gold)\':\'var(--border)\')+\';cursor:pointer;text-align:center;font-size:11px;font-weight:600;color:\'+(curTheme===t.k?\'var(--gold)\':\'var(--t2)\')+\';background:var(--card)" onclick="setTheme(\\\'\'+t.k+\'\\\')\"><div style="font-size:20px;margin-bottom:4px">\'+t.i+\'</div><div>\'+t.n+\'</div></div>\'}).join(\'\')};'
);

// 6. Add renderTheme call after setTheme
h=h.replace(
  'setTheme(curTheme);',
  'setTheme(curTheme);renderTheme();'
);

try{new Function(h.match(/<script>([\s\S]*?)<\/script>/)[1]);console.log('JS OK')}catch(e){console.log('Error:',e.message)}
let d=0;for(let i=0;i<h.length;i++){if(h.substring(i,i+4)==='<div')d++;else if(h.substring(i,i+6)==='</div>')d--;}
console.log('Div balance:',d);
fs.writeFileSync('D:/软件/workbuddy工作空间/deliverables/worldcup2026/h5/index.html',h);
console.log('Done');
