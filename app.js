"use strict";
(function(){
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const noemo=s=>String(s||"").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F2FF}\uFE0F]/gu,"").trim();

function iconSVG(kind){
  const common='xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#3FD8A0" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  const paths={
    director:'<circle cx="12" cy="8" r="3.2"/><path d="M5 19c1.5-3.2 4-4.8 7-4.8s5.5 1.6 7 4.8"/><path d="M12 2.5v1.2"/>',
    council:'<rect x="3.5" y="5" width="17" height="11" rx="1.5"/><path d="M8 19h8M12 16v3"/>',
    trade:'<path d="M4 16l4-4 3 3 6-7"/><path d="M15 8h4v4"/>',
    dev:'<path d="M8 8l-4 4 4 4"/><path d="M16 8l4 4-4 4"/><path d="M13 6l-2 12"/>',
    art:'<path d="M12 3.5l1.8 5.4H19l-4.4 3.2 1.7 5.4L12 14.8 7.7 17.5l1.7-5.4L5 8.9h5.2z"/>',
    num:'<path d="M5 6h6M5 12h6M5 18h6M15 6v12M15 6l4 3.5M15 18l4-3.5"/>',
    qa:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="M15 15l4.5 4.5"/>',
    eng:'<path d="M14.7 6.3l2 2-1.4 1.4 2.1 2.1 1.4-1.4 2 2-6.4 6.4-2-2 1.4-1.4-2.1-2.1-1.4 1.4-2-2z"/><circle cx="8" cy="16" r="1.2"/>',
    lobby:'<path d="M4 20V9.5L12 4l8 5.5V20"/><path d="M10 20v-6h4v6"/>',
    mz:'<rect x="4" y="8" width="7" height="10" rx="1"/><rect x="13" y="8" width="7" height="10" rx="1"/><path d="M11 10h2M11 13h2M11 16h2"/>',
    schedule:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3.5v3M16 3.5v3M4 10h16"/>',
    roadmap:'<circle cx="6" cy="7" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="18" cy="17" r="2"/><path d="M8 8l2.5 2.5M14 13.5l2.5 2.5"/>',
    skills:'<path d="M5 4.5h9.5A1.5 1.5 0 0 1 16 6v13.5H6.5A1.5 1.5 0 0 1 5 18V4.5z"/><path d="M16 6h3v13.5H16"/><path d="M7.5 8h6M7.5 11h6"/>'
  };
  const p=paths[kind]||paths.lobby;
  return `<svg class="ic" ${common}>${p}</svg>`;
}

/* 成員／樓層唯一來源：data/roster.json → build_site 產生 roster.js（window.QF_ROSTER）。勿在此硬編碼名單。 */
const ROSTER=(typeof window!=="undefined"&&window.QF_ROSTER)||{members:[],floors:[],staleHours:48};
const RM={};ROSTER.members.forEach(m=>{RM[m.id]=m;});
const FLOORS=ROSTER.floors.map(f=>Object.assign({},f));
/* tower.webp 900×1800 樓層 y 帶（manifest）；百分比相對整張圖 */
/* LED 實測對齊：頂兩薄層併為 9F，其餘一層一帶；lobby 自 1439 */
const BANDS={f9_top:[202,349],f8:[349,490],f7:[490,629],f6:[629,769],f5:[769,906],f4:[906,1042],f3:[1042,1178],f2:[1178,1360],mz:[1360,1455],lobby:[1455,1799]};
const TOWER_H=1800;
/* 座位：room2 floor_y/520；view back=背對螢幕 */
/* 座位（roster spot）：room2 floor_y/520；7F 坐近側圓桌椅；夾層站桌前地板；公關卡住可坐懶骨頭；5F 音樂角在右側 */
const SPOT={};ROSTER.members.forEach(m=>{SPOT[m.id]=Object.assign({f:m.floor},m.spot);});
/* 半寫實比例：一般樓層＝房間高度比；等角 7F／夾層＝房間寬度比（站姿≈2.2×桌高＝242/源圖寬） */
const ROOM_SCALE={director:.44,council:.42,trade:242/1761,mz:242/1630,lobby:.42,dev:.42,art:.41,num:.41,qa:.41,eng:.38};
const ISO_SIT_RATIO=179/242; /* 坐姿／站姿（源圖 179px／242px） */
/* 錨點＝不透明像素：站／走／present 用腳底中心；坐姿用椅墊接觸列（seatFrac）水平中心 */
const ISO_ANCHOR={
  trade:{walk:{fx:.301,fy:.998},wave:{fx:.663,fy:.998},idle:{sx:.628,sf:.50}},
  pr:{walk:{fx:.137,fy:.998},wave:{fx:.615,fy:.998},idle:{sx:.578,sf:.52}},
  fin:{walk:{fx:.313,fy:.998},wave:{fx:.655,fy:.998},idle:{sx:.576,sf:.52}}
};
function isoAnchor(id, pose){
  const a=ISO_ANCHOR[id]; if(!a) return null;
  if(pose==="sit"||pose==="type"||pose==="idle") return a.idle;
  if(pose==="walk") return a.walk;
  return a.wave; /* present／stand → wave 立繪 */
}
const ISO_SCALE_BY_WIDTH={trade:1,mz:1}; /* 等角用寬度當基準 */
const SEAT={};ROSTER.members.forEach(m=>{if(m.seat!=null)SEAT[m.id]=m.seat;}); const TABLE_TOP=.62;
const NAMES={council:"全員會議"};ROSTER.members.forEach(m=>{NAMES[m.id]=m.name;});
const SHORT={};ROSTER.members.forEach(m=>{SHORT[m.id]=m.short;});
const ROLES={};ROSTER.members.forEach(m=>{ROLES[m.id]=m.role||"";});
const HASCHAR=id=>!!(RM[id]&&RM[id].char);
const CAT={work:"工作中",meet:"開會中",done:"完成",wait:"待命",you:"等你",paused:"暫停"};
const LIVEMAP={"工作中":"work","開會中":"meet","完成":"done","待命":"wait","等你":"you"};
let D=null, floorsEl={}, chars={}, thinking=null, view="city", activeFloor="lobby";

const OFFICE_SPRITES=false;
function tpNow(){return new Date(Date.now()+8*3600e3);}
function hm(d){return String(d.getUTCHours()).padStart(2,"0")+":"+String(d.getUTCMinutes()).padStart(2,"0");}
function nowMin(){const d=tpNow();return d.getUTCHours()*60+d.getUTCMinutes()+d.getUTCSeconds()/60;}
function todayStr(){return tpNow().toISOString().slice(0,10);}
function parseTP(s){const m=/^(\d+)-(\d+)-(\d+)[ T](\d+):(\d+)/.exec(s||"");return m?Date.UTC(+m[1],m[2]-1,+m[3],+m[4]-8,+m[5]):NaN;}
function parseTPSec(s){const m=/^(\d+)-(\d+)-(\d+)[ T](\d+):(\d+)(?::(\d+))?/.exec(s||"");return m?Date.UTC(+m[1],m[2]-1,+m[3],+m[4]-8,+m[5],+(m[6]||0)):NaN;}
function agoText(s){const t=parseTP(s);if(isNaN(t))return"";const m=Math.max(0,Math.round((Date.now()-t)/60000));return m<1?"剛剛更新":m<60?m+" 分鐘前更新":m<1440?Math.floor(m/60)+" 小時前更新":Math.floor(m/1440)+" 天前更新";}
function mm(s){const p=s.split(":");return +p[0]*60+ +p[1];}
function fmtAt(s){if(!s)return"";return s.slice(0,10)===todayStr()?s.slice(11,16):s.slice(5,16).replace("-","/");}

// ---- 狀態 ----
function meetingNow(){
  const lv=D&&D.live&&D.live.zhiya;
  if(lv&&lv.status&&lv.updatedAt&&lv.updatedAt.slice(0,10)===todayStr()){const age=(Date.now()-parseTP(lv.updatedAt))/60000;
    if(age>=0&&age<180)return lv.status==="開會中"?{since:parseTP(lv.updatedAt)}:null;}
  const c=(D&&D.schedule||[]).find(x=>x.who==="council");if(!c)return null;const min=nowMin();
  if(min>=mm(c.from)&&min<mm(c.to)){const d=tpNow();return{since:Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),0,0)-8*3600e3+mm(c.from)*60000};}
  return null;}
function meeters(){return ROSTER.members.filter(m=>m.meets).map(m=>m.id).concat(D&&D.weixiangJoins?["weixiang"]:[]);}
function staleOf(id){return (D&&D.stale&&D.stale[id])||null;}
function staleText(st){return st?("停更 "+(st.days>=1?st.days+" 天":st.hours+" 小時")+"（"+String(st.updatedAt).slice(5,16).replace("-","/")+" 後沒更新）"):"";}
function pausedOf(id){return (D&&D.pausedMembers&&D.pausedMembers[id])||null;}
function memberState(id){
  /* #281：整個部門暫停（data/paused_routines.json members）→ 一律「暫停」，不顯示完成／待命 */
  {const pz=pausedOf(id);if(pz)return{cat:"paused",text:(pz.why||"已暫停"),full:(pz.why||"已暫停")+(pz.since?"（"+String(pz.since).slice(5).replace("-","/")+" 起）":""),where:"desk",live:false,paused:true};}
  if(RM[id]&&RM[id].routine){
    /* 有 routine 的部門（公關／財會／音樂）：即時狀態 → 今日排程 → routine＋STATE 一行；沒有就「無狀態」 */
    const role=(RM[id].role||"");
    const lv=D&&D.live&&D.live[id];
    if(lv&&lv.status&&LIVEMAP[lv.status]){
      const age=(Date.now()-parseTP(lv.updatedAt))/60000;
      if(age>=0&&age<180) return{cat:LIVEMAP[lv.status],text:lv.task||lv.status,full:lv.task||role,where:"desk",live:true,updatedAt:lv.updatedAt,since:parseTP(lv.updatedAt)};
    }
    const min=nowMin(),sc=(D&&D.schedule||[]).filter(x=>x.who===id);
    const cur=sc.find(x=>min>=mm(x.from)&&min<mm(x.to));
    if(cur) return{cat:"work",text:cur.what,full:cur.what+"（"+cur.from+"–"+cur.to+"）",where:"desk",live:false};
    const ds=D&&D.deptState&&D.deptState[id];
    const stLine=ds&&ds.line?("STATE "+String(ds.at||"").slice(5).replace("-","/")+"："+ds.line):"";
    return{cat:"wait",text:"待命 · "+RM[id].routine,full:role+"。例行："+RM[id].routine+(stLine?"。"+stLine:"；目前無狀態"),where:"desk",live:false};
  }
  if(id==="trade"){
    const tr=D&&D.trade||{}; const perf=tr.perf||{};
    const focus=perf.focusTw||perf.todayFocus||perf.status||"紙上模擬交易";
    if(perf.waitingFirstFill) return{cat:"work",text:perf.status||"等待首筆模擬單成交",full:focus,where:"desk",live:false};
    const nPend=(perf.trades||[]).filter(t=>t&&t.planned).length || perf.pendingOrderCount || 0;
    if(nPend) return{cat:"work",text:"預計掛單 "+nPend+" 筆",full:focus,where:"desk",live:false};
    return{cat:"work",text:perf.status||"模擬營運中",full:focus,where:"desk",live:false};
  }
  {const mt=meetingNow();if(mt&&meeters().includes(id))return{cat:"meet",text:id==="zhiya"?"主持全員會議":"全員會議中",full:"全員會議：智雅主持，美術、數值、監管、工程帶提案，ChatGPT、Claude、Gemini 一起辯論"+(D&&D.weixiangJoins?"；偉翔今天也給了意見":"")+"。",where:"meeting",live:true,since:mt.since};}
  const lv=D&&D.live&&D.live[id];
  if(lv&&lv.status&&LIVEMAP[lv.status]){const age=(Date.now()-parseTP(lv.updatedAt))/60000;
    if(age>=0&&age<180)return{cat:LIVEMAP[lv.status],text:lv.task||lv.status,full:lv.task,live:true,updatedAt:lv.updatedAt,where:LIVEMAP[lv.status]==="meet"?"meeting":"desk",since:parseTP(lv.updatedAt)};}
  const o=D&&D.office, m=o&&o.members[id];
  if(!m||typeof oStateAt!=="function"){const min=nowMin(),sc=(D&&D.schedule||[]).filter(x=>x.who===id);
    const cur=sc.find(x=>min>=mm(x.from)&&min<mm(x.to));if(cur)return{cat:"work",text:cur.what,full:cur.what+"（"+cur.from+"–"+cur.to+"）",where:"desk"};
    const nx=sc.find(x=>min<mm(x.from));return{cat:"wait",text:nx?nx.from+" 開工":"無狀態",full:nx?"":"目前沒有即時狀態與排程（無狀態）",where:"desk",nostatus:!nx};}
  const min=nowMin(); const r=oStateAt(o,m,min); const st=r.st||{};
  let cat=st.tone||"wait";
  let text=st.short||CAT[cat],full=st.full;
  if(id==="weixiang"&&D){const n=(D.director&&D.director.needYou||[]).length;if(n&&cat!=="work")cat="you";text=n?(n+" 件等你決定"):"目前沒有等你決定的事";full=n?("布告欄有 "+n+" 件等你本人決定（細節在總裁辦公室）。"):"布告欄目前沒有等你決定的事。";}
  let since=NaN; if(r.where==="meeting"){const d=tpNow();since=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),0,0)-8*3600e3+mm(o.meeting.from)*60000;}
  return{cat,text,full,where:r.where,live:false,since};
}
function bubbleTextWithoutLabel(label, text){
  text=String(text==null?"":text).trim();
  label=String(label==null?"":label).trim();
  if(!label) return text;
  if(text.startsWith(label)) text=text.slice(label.length).replace(/^\s*[·•.\-—]\s*/,"").trim();
  if(text.endsWith(label)) text=text.slice(0,-label.length).replace(/[·•.\-—\s]+$/,"").trim();
  return text;
}
function floorState(f){
  const s=(function(f){
  if(!D) return{cat:"wait",label:"載入中",text:"資料讀取中"};
  if(f.id==="trade"){
    const tr=D&&D.trade||{}; const perf=tr.perf||{};
    if(perf.waitingFirstFill) return{cat:"work",label:"模擬營運中",text:perf.status||"等待首筆模擬單成交"};
    const eq=perf.equityReturnPct, bh=perf.benchmark0050ReturnPct;
    if(eq!=null && bh!=null){
      const sign=eq>=0?"+":"";
      const per=perf.benchmarkPeriodLabel||""; return{cat:"work",label:"模擬營運中",text:`報酬 ${sign}${Number(eq).toFixed(1)}% · 0050 ${bh>=0?"+":""}${Number(bh).toFixed(1)}%${per?"（"+per+"）":""}`};
    }
    const sm=tr.summary||{};
    const ok=sm.ok||0, total=sm.total||0;
    return{cat:"work",label:"模擬營運中",text:total?(`行情已連線 ${ok}/${total}`):"模擬交易 · 非投資建議"};
  }
  if(f.id==="mz"){
    const pr=memberState("pr"), fin=memberState("fin");
    if(pr.cat==="you"||fin.cat==="you") return{cat:"you",label:"等你",text:pr.cat==="you"?pr.text:fin.text};
    if(pr.cat==="work"||fin.cat==="work") return{cat:"work",label:"處理中",text:pr.cat==="work"?pr.text:fin.text};
    return{cat:"wait",label:"待命",text:"財會平日 18:00 核對；"+(pr.cat==="paused"?"公關暫停":"公關週一競品")};
  }
  if(f.id==="director"){const a=typeof usageAlert==="function"?usageAlert():{level:""};
    if(a.level==="red")return{cat:"you",label:"額度警示",text:a.short||"可能額度用完或例行失敗"};
    if(a.level==="yellow")return{cat:"you",label:"用量偏高",text:a.short||"今日估算超預算"};
    if(a.level==="gray")return{cat:"idle",label:"資料停更",text:a.short||"網站資料待更新"};}
  if(f.member){const s=memberState(f.member);return{cat:s.cat,label:CAT[s.cat],text:s.text};}
  if(f.id==="council"){const ids=meeters().filter(i=>memberState(i).where==="meeting");
    const o=D.office;const min=nowMin();
    if(ids.length)return{cat:"meet",label:"開會中",text:ids.length+" 人在會議室"};
    if(o&&min>=mm(o.meeting.to))return{cat:"done",label:"完成",text:D.council?("裁決 "+D.council.verdicts.length+" 項"):"今日會議結束"};
    return{cat:"wait",label:"待命",text:"約 09:47 全員開會"};}
  return{cat:"done",label:"營業中",text:D.game.version+" 可玩"};
  })(f);
  const label=s.label||CAT[s.cat]||"";
  return Object.assign({},s,{label,text:bubbleTextWithoutLabel(label,s.text)});
}
function nextStep(id){
  if(!D) return "";
  const o=D.office,m=o&&o.members[id],min=nowMin();
  if(m){if(m.joinsMeeting&&min<mm(o.meeting.from))return o.meeting.from+" 開會："+(o.meeting.status.short||"");
    for(const s of m.slots)if(min<mm(s.from))return s.from+" "+(s.during.short||"");}
  if(!m){const sc=(D.schedule||[]).find(x=>x.who===id&&min<mm(x.from));if(sc)return sc.from+" "+sc.what;}
  return (D.cards[id]||{}).next||"";
}

// ---- 視圖導覽：城市 → 大樓剖面 → 樓層房間 ----
function setView(v, floorId){
  view=v;
  if(floorId) activeFloor=floorId;
  const city=$("#view-city"), tow=$("#view-tower"), room=$("#view-room");
  if(city) city.hidden=v!=="city";
  if(tow) tow.hidden=v!=="tower";
  if(room) room.hidden=v!=="room";
  const sub=$("#view-sub");
  if(sub){
      if(v==="city") sub.textContent="城市地圖 · 點大樓進入";
      else if(v==="tower") sub.textContent="大樓剖面 · 點樓層進入";
      else if(v==="room"&&activeFloor==="trade") sub.textContent="交易室 · 東京主機各市場狀態";
      else sub.textContent="樓層現場 · 點卡片看細節";
    }
  if(v==="room"){
    for(const k in floorsEl){
      const on=k===activeFloor;
      floorsEl[k].el.hidden=!on;
      floorsEl[k].visible=on;
    }
    const f=FLOORS.find(x=>x.id===activeFloor);
    const rt=$("#room-title");
    if(rt&&f) rt.innerHTML=`<span class="no">${f.no}</span>${esc(f.name)}`;
    resize();
    renderFloors();
    renderRoomDash();
  } else if(v==="tower"){
    for(const k in floorsEl) floorsEl[k].visible=false;
    renderBands();
  }
  if(typeof renderBoard==="function" && D) renderBoard();
  try{history.replaceState(null,"",v==="city"?"#":v==="tower"?"#tower":"#room="+activeFloor);}catch(e){}
}
function renderBands(){
  const box=$("#bands"); if(!box) return;
  box.innerHTML="";
  for(const f of FLOORS){
    const yr=BANDS[f.band]; if(!yr) continue;
    const top=(yr[0]/TOWER_H*100), h=((yr[1]-yr[0])/TOWER_H*100);
    const b=document.createElement("button");
    b.type="button"; b.className="band"+(f.prep?" prep":""); b.setAttribute("role","listitem");
    b.style.top=top.toFixed(2)+"%"; b.style.height=h.toFixed(2)+"%";
    b.setAttribute("aria-label",f.no+" "+f.name+(f.prep?"（籌備中）":""));
    let tag=f.prep?'<span class="tag prep">籌備中</span>':(f.unit==="trade"?'<span class="tag trade">模擬</span>':(f.unit==="ops"?'<span class="tag ops">夾層</span>':(f.unit==="game"?'<span class="tag">遊戲</span>':(f.unit==="exec"?'<span class="tag">總裁</span>':""))));
    const decN=((typeof decisionsByFloor==="function"?decisionsByFloor():{})[f.id]||[]).length;
    if(decN) tag+=`<span class="tag dec">${decN} 決定</span>`;
    b.innerHTML=`<span class="blabel"><b>${f.no}</b>${esc(f.name)}${tag}</span>`;
    b.addEventListener("click",()=>setView("room",f.id));
    box.appendChild(b);
  }
}

// ---- 建樓 ----
function buildTower(){
  const t=$("#tower");t.innerHTML="";
  for(const f of FLOORS){
    const el=document.createElement("div");el.className="floor";el.tabIndex=0;el.hidden=true;el.setAttribute("role","button");el.setAttribute("aria-label",f.no+" "+f.name+"，打開細節");
    if(f.id==="trade"){
      el.classList.add("floor-tokyo");
      el.innerHTML=`<div class="tokyo-panel" id="tokyo-panel" data-floor="trade" role="region" aria-label="東京主機各市場狀態"></div>`;
      el.addEventListener("click",e=>{if(e.target.closest(".btn,button,a"))return;});
      t.appendChild(el);
      floorsEl[f.id]={el,cv:null,hits:null,room:el.querySelector(".tokyo-panel"),f,visible:false,noScene:true};
      continue;
    }
    el.innerHTML=`<div class="room${f.id==="mz"?" room-iso room-iso-mz":""}" data-floor="${f.id}" style="background-image:url(assets/${f.room}.webp)"><canvas></canvas><div class="hits"></div>
      <div class="floor-chrome"><div class="plate"><span class="no">${f.no}</span>${iconSVG(f.id)}<span class="plate-txt"><span class="nm">${f.name}</span><span class="who">${esc(f.who)}</span></span></div>
      <div class="bubble"><span class="dot"></span><b></b><span class="t"></span></div></div>
      <div class="fviz" aria-hidden="true"></div>
      ${f.id==="lobby"?'<div class="lobby-sign"><a class="btn play-link" target="_blank" rel="noopener" href="https://cccute866.github.io/ro-survivors-github-page/">玩 RO Survivors</a></div>':""}
      </div>`;
    el.addEventListener("click",e=>{if(e.target.closest(".hit,.btn"))return;openFloor(f.id);});
    el.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target===el)openFloor(f.id);});
    t.appendChild(el);
    floorsEl[f.id]={el,cv:el.querySelector("canvas"),hits:el.querySelector(".hits"),room:el.querySelector(".room"),f,visible:false};
  }
  // #279 偉翔 11/14：辦公室（9F 等）不再放 2D 動畫小人；成員狀態看樓層卡片與名單
  if(OFFICE_SPRITES) for(const id of Object.keys(SPOT)){
    const b=document.createElement("button");b.className="hit";b.setAttribute("aria-label",NAMES[id]+"：看他在做什麼");b.innerHTML=`<span class="tag">${SHORT[id]}</span><span class="stale-tag" hidden>停更</span>`;
    b.addEventListener("click",e=>{e.stopPropagation();react(id);openMember(id);});
    chars[id]={id,btn:b,x:SPOT[id].x,y:SPOT[id].y,floor:SPOT[id].f,pose:"type",view:"back",bounce:0,wave:0,stroll:null,lastStroll:performance.now()+Math.random()*8000};
  }
  if(OFFICE_SPRITES) preloadSprites();
  renderBands();
  const et=$("#enter-tower"); if(et) et.onclick=()=>setView("tower");
  const bc=$("#back-city"); if(bc) bc.onclick=()=>setView("city");
  const bt=$("#back-tower"); if(bt) bt.onclick=()=>setView("tower");
  const od=$("#open-detail"); if(od) od.onclick=()=>openFloor(activeFloor);
  // deep link
  const h=location.hash||"";
  if(h.startsWith("#room=")) setView("room", h.slice(6)||"lobby");
  else if(h==="#tower") setView("tower");
  else setView("city");
  resize();
}
function resize(){const dpr=Math.min(window.devicePixelRatio||1,2.5);for(const k in floorsEl){const c=floorsEl[k].cv,r=floorsEl[k].room;if(!c||!r)continue;c.width=Math.round(r.clientWidth*dpr);c.height=Math.round(r.clientHeight*dpr);
    if(k==="mz"&&r){const w=r.clientWidth;const url=w<=480?"assets/room_mz_sm.webp":(w<=720?"assets/room_mz_md.webp":"assets/room_mz.webp");if(r.dataset.bg!==url){r.style.backgroundImage=`url(${url})`;r.dataset.bg=url;}}
  }}
window.addEventListener("resize",resize);

// ---- 角色位置 ----
function isoForceFromUrl(){
  if(typeof IsoStates==="undefined") return "";
  try{return IsoStates.parseForce(location.search||"");}catch(e){return "";}
}
function isoBehFor(id,s){
  if(typeof IsoStates==="undefined"||!IsoStates.ISO_IDS[id]) return null;
  const force=isoForceFromUrl();
  const lv=D&&D.live&&D.live[id];
  const reduce=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion:reduce)").matches;
  return IsoStates.pickIsoBehavior({
    id, baseCat:s.cat, baseText:s.text, baseFull:s.full,
    live:lv||null,
    decisions:typeof decisionsList==="function"?decisionsList():((D&&D.council&&D.council.decisions)||[]),
    driIds:typeof driIds==="function"?driIds:function(){return[];},
    today:todayStr(), nowMs:Date.now(), force,
    tradePerf:(D&&D.trade&&D.trade.perf)||null,
    reducedMotion:reduce,
    parseTP:parseTP,
    plainDecision:typeof plainDecisionSentence==="function"?plainDecisionSentence:function(d){return (d&&d.item)||"";}
  });
}
function syncIsoFlag(c,beh){
  if(!c||!c.btn) return;
  let flag=c.btn.querySelector(".iso-flag");
  const tag=beh&&beh.tag||"";
  if(!tag){ if(flag) flag.remove(); c.btn.classList.remove("need-you","stuck"); return; }
  if(!flag){ flag=document.createElement("span"); flag.className="iso-flag"; c.btn.appendChild(flag); }
  flag.textContent=tag;
  flag.className="iso-flag "+(beh.mode||"");
  c.btn.classList.toggle("need-you", beh.mode==="needYou");
  c.btn.classList.toggle("stuck", beh.mode==="stuck");
}
function placeIsoWander(c,now,beh){
  const sp=SPOT[c.id];
  const spots=(typeof IsoStates!=="undefined"&&IsoStates.ISO_WANDER[c.id])||[];
  const reduce=!!(beh&&beh.reducedMotion);
  c.bobNeed=false;
  if(reduce||!spots.length){
    const p=spots[0]||{x:sp.x,y:sp.floor};
    c.x=p.x; c.y=p.y; c.pose="stand"; c.view="front"; c.stroll=null; return;
  }
  if(!c.stroll&&now-(c.lastStroll||0)>5000){
    const idx=(c.wanderIdx||0)%spots.length;
    const next=spots[idx];
    c.wanderIdx=idx+1;
    const fromX=c.x, fromY=c.y;
    const dist=Math.hypot(next.x-fromX, next.y-fromY)||0.2;
    c.stroll={t0:now,fromX,fromY,toX:next.x,toY:next.y,dur:Math.max(2800,dist*14000),pause:2600};
  }
  if(c.stroll){
    const e=now-c.stroll.t0, tot=c.stroll.dur+c.stroll.pause;
    if(e>tot){ c.x=c.stroll.toX; c.y=c.stroll.toY; c.stroll=null; c.lastStroll=now; c.pose="stand"; c.view="front"; return; }
    if(e<c.stroll.dur){
      const k=e/c.stroll.dur;
      c.x=c.stroll.fromX+(c.stroll.toX-c.stroll.fromX)*k;
      c.y=c.stroll.fromY+(c.stroll.toY-c.stroll.fromY)*k;
      c.pose="walk"; c.view="front";
      c.dir=c.stroll.toX>=c.stroll.fromX?1:-1;
      return;
    }
    c.x=c.stroll.toX; c.y=c.stroll.toY; c.pose="stand"; c.view="front"; return;
  }
  /* 停在上一個閒晃點（或尚未出發時的 floor 站位），不要每幀彈回桌邊 */
  if(c.x==null||c.y==null){ c.x=sp.x; c.y=sp.floor; }
  c.pose="stand"; c.view="front";
}
function placeChar(c,now){
  const s=memberState(c.id),sp=SPOT[c.id];c.state=s;
  c.clip=null;
  if(s.where==="meeting"){
    const el=(isNaN(s.since)?1e9:(Date.now()-s.since)/1000)-meeters().indexOf(c.id)*6; // 秒，錯開出發
    if(el<0){c.floor=sp.f;c.x=sp.x;c.y=sp.floor;c.pose="stand";c.view="front";c.stroll=null;c.beh=null;syncIsoFlag(c,null);return;}
    if(el<70){c.floor=sp.f;const k=el/70;c.x=sp.x+(1.08-sp.x)*k;c.y=sp.floor;c.pose="walk";c.view="front";c.flip=1;}
    else if(el<120){c.floor="council";const k=(el-70)/50;c.x=1.06+(SEAT[c.id]-1.06)*k;c.y=.9;c.pose="walk";c.view="front";}
    else{c.floor="council";c.x=SEAT[c.id];c.y=TABLE_TOP+.08;c.pose="sit";c.view="front";c.clip=TABLE_TOP;}
    c.stroll=null;c.beh=null;syncIsoFlag(c,null);return;}
  c.floor=sp.f;
  // 7F／夾層等角：需要你 > 卡住了 > 工作中 > 閒晃
  const beh=isoBehFor(c.id,s);
  if(beh){
    c.beh=beh;
    // 需要你時對外狀態改為「等你」，方便氣泡／明細
    if(beh.mode==="needYou"){ c.state={...s,cat:"you",text:beh.bubble,full:beh.detail}; }
    else if(beh.mode==="stuck"){ c.state={...s,cat:"work",text:beh.bubble,full:beh.detail}; }
    syncIsoFlag(c,beh);
    if(beh.mode==="needYou"){
      c.x=sp.x; c.y=sp.floor; c.pose="present"; c.view="front"; c.stroll=null; c.bobNeed=true; return;
    }
    if(beh.mode==="stuck"||beh.mode==="work"){
      // 7F：坐圓桌椅（坐姿圖不含椅子）。夾層無辦公椅：站／present 在桌邊；公關可改坐懶骨頭
      if(c.id==="trade"){
        c.x=sp.x; c.y=sp.y; c.pose="sit"; c.view="front"; c.stroll=null; c.bobNeed=false; return;
      }
      if(c.id==="pr"&&beh.mode==="stuck"&&sp.sitX!=null){
        c.x=sp.sitX; c.y=sp.sitY; c.pose="sit"; c.view="front"; c.stroll=null; c.bobNeed=false; return;
      }
      c.x=sp.x; c.y=sp.floor!=null?sp.floor:sp.y; c.pose="present"; c.view="front"; c.stroll=null; c.bobNeed=false; return;
    }
    // wander
    placeIsoWander(c,now,beh); return;
  }
  c.beh=null; syncIsoFlag(c,null);
  if(s.cat==="work"){c.x=sp.x;c.y=sp.y;c.pose="type";c.view="back";c.stroll=null;return;}
  // 其他樓層閒置：偶爾散步（尊重減少動態）
  const reduce=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion:reduce)").matches;
  if(!reduce&&!c.stroll&&now-c.lastStroll>9000+Math.random()*9000){const tx=.15+Math.random()*.7;c.stroll={t0:now,from:sp.x,to:tx,dur:Math.abs(tx-sp.x)*9000+600};}
  if(c.stroll){const e=(now-c.stroll.t0);const tot=c.stroll.dur*2+2500;
    if(e>tot){c.stroll=null;c.lastStroll=now;}
    else{let x;if(e<c.stroll.dur)x=c.stroll.from+(c.stroll.to-c.stroll.from)*e/c.stroll.dur;else if(e<c.stroll.dur+2500)x=c.stroll.to;else x=c.stroll.to+(c.stroll.from-c.stroll.to)*(e-c.stroll.dur-2500)/c.stroll.dur;
      c.x=x;c.y=sp.floor;c.pose=(e<c.stroll.dur||e>c.stroll.dur+2500)?"walk":"stand";c.view="front";return;}}
  c.x=sp.x;c.y=s.cat==="you"?sp.floor:sp.y;c.pose=s.cat==="you"?"stand":"sit";c.view=s.cat==="you"?"front":"back";
}
// ---- 半寫實立繪（assets/chars/<id>_<idle|walk|wave>.webp，128×160，腳底 y=152）＋棚拍頭像 ----
const SPR={};
function sprite(id,pose){const k=id+"_"+pose;let im=SPR[k];if(!im){im=new Image();im.decoding="async";im.src="assets/chars/"+k+".webp";SPR[k]=im;}return im;}
function preloadSprites(){for(const id of Object.keys(SPOT)){if(!HASCHAR(id)){avImg(id);continue;}for(const p of ["idle","walk","wave"])sprite(id,p);}}
const AVI={};function avImg(id){let im=AVI[id];if(!im){im=new Image();im.decoding="async";im.src=avatarURL(id,true);AVI[id]=im;}return im;}
function avatarURL(id,lg){return lg?`assets/avatars/avatar_${id}_lg.webp`:`assets/avatars/avatar_${id}.webp`;}
function spritePose(c,now){
  const iso=typeof IsoStates!=="undefined"&&IsoStates.ISO_IDS[c.id];
  if(c.pose==="present"||c.wave>now)return"wave"; // present 立繪
  if(c.pose==="stand")return iso?"wave":"idle"; // 等角站姿用 present
  if(c.pose==="walk"){
    // 等角 idle＝坐下，走路時不要切回 sit
    if(iso) return"walk";
    return Math.floor(now/220)%2?"walk":"idle";
  }
  // sit/type → idle（等角 idle＝sit）
  return"idle";
}
let last=0;
function loop(now){
  requestAnimationFrame(loop);
  if(!D||now-last<66)return;last=now;
  const frame=Math.floor(now/250);
  const by={};for(const id in chars){placeChar(chars[id],now);(by[chars[id].floor]=by[chars[id].floor]||[]).push(chars[id]);}
  for(const k in floorsEl){const F=floorsEl[k];const list=by[k]||[];
    if(F.noScene||!F.hits||!F.cv) continue;
    for(const c of list)if(c.btn.parentNode!==F.hits)F.hits.appendChild(c.btn);
    if(!F.visible)continue;const cv=F.cv,ctx=cv.getContext("2d");ctx.clearRect(0,0,cv.width,cv.height);
    const u=Math.max(2,cv.width*.0068);
    list.sort((a,b)=>a.y-b.y);
    for(const c of list){const x=c.x*cv.width,y=c.y*cv.height;let b=0;
      if(c.bounce>now){const p=1-(c.bounce-now)/700;b=-Math.abs(Math.sin(p*Math.PI*2))*5*u;}
      else if(c.pose==="present"&&c.bobNeed){const reduce=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion:reduce)").matches;if(!reduce)b=-Math.abs(Math.sin(now/700*Math.PI))*2.4*u;}
      else if(c.pose==="walk")b=-Math.abs(Math.sin(now/220*Math.PI))*1.2*u;
      else if(c.pose==="type")b=-(frame%2)*.6*u;
      if(c.px!=null&&Math.abs(c.x-c.px)>1e-4)c.dir=c.x<c.px?-1:1;c.px=c.x;
      ctx.save();if(c.clip){ctx.beginPath();ctx.rect(0,0,cv.width,c.clip*cv.height);ctx.clip();}
      if(c.x<1.02&&c.x>-.02){ctx.fillStyle="rgba(0,0,0,.35)";if(!c.clip){ctx.beginPath();ctx.ellipse(x,y+u*.3,5*u,1.4*u,0,0,7);ctx.fill();}
        if(!HASCHAR(c.id)){const av=avImg(c.id);if(av.complete&&av.naturalWidth){const r=Math.max(18,cv.height*.11);ctx.save();ctx.beginPath();ctx.arc(x,y-r,r,0,7);ctx.closePath();ctx.clip();ctx.drawImage(av,x-r,y-2*r,2*r,2*r);ctx.restore();ctx.strokeStyle="#3FD8A0";ctx.lineWidth=Math.max(2,u*.5);ctx.beginPath();ctx.arc(x,y-r,r,0,7);ctx.stroke();}ctx.restore();const px=c.x*100;c.btn.style.left=Math.min(96,Math.max(4,px))+"%";c.btn.style.top=(c.y*100)+"%";c.btn.style.display="";continue;}
        const im=sprite(c.id,spritePose(c,now));
        if(im.complete&&im.naturalWidth){const sc=ROOM_SCALE[k]||.42,iso=!!ISO_SCALE_BY_WIDTH[k],base=iso?sc*cv.width:sc*cv.height,sitMul=iso?ISO_SIT_RATIO:.78,dh=(c.pose==="sit"||c.pose==="type"?base*sitMul:base),dw=dh*(im.naturalWidth/im.naturalHeight);
          /* 等角：腳底／椅墊錨；其餘樓層維持圖框中心略上 */
          let ax=.5, ay=.95;
          if(iso){const spA=SPOT[c.id]||{};const anc=isoAnchor(c.id, spritePose(c,now));
            if(c.pose==="sit"||c.pose==="type"){ay=(spA.seatFrac!=null?spA.seatFrac:(anc&&anc.sf)||.55);ax=(anc&&anc.sx!=null)?anc.sx:.5;}
            else if(anc){ax=anc.fx;ay=anc.fy;}}
          const top=y+b-dh*ay;
          ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
          if(c.dir===-1&&c.pose==="walk"){ctx.translate(x,0);ctx.scale(-1,1);ctx.drawImage(im,-ax*dw,top,dw,dh);}
          else ctx.drawImage(im,x-ax*dw,top,dw,dh);}}
      ctx.restore();
      const px=c.x*100,py=(c.clip?c.clip:c.y)*100;c.btn.style.left=Math.min(96,Math.max(4,px))+"%";c.btn.style.top=py+"%";c.btn.style.display=(c.x>1.02||c.x<-.02)?"none":"";
    }
  }
  if(thinking){const c=chars[thinking.id];const F=floorsEl[c.floor];
    if(!F||F.noScene||!F.room){thinking.el.remove();thinking=null;}
    else{if(thinking.el.parentNode!==F.room)F.room.appendChild(thinking.el);
    thinking.el.style.left=Math.min(80,Math.max(20,c.x*100))+"%";thinking.el.style.top=((c.clip?c.clip:c.y)*100-30)+"%";
    if(now>thinking.until){thinking.el.remove();thinking=null;}}}
}
function thoughtOf(id){
  const c=chars[id];
  if(c&&c.beh){
    if(c.beh.mode==="needYou") return noemo(c.beh.detail)||"有件事等你拍板。";
    if(c.beh.mode==="stuck") return noemo(c.beh.detail)||"好像卡住了，很久沒進度。";
    if(c.beh.mode==="wander") return"現在沒事，到處走走。";
  }
  const lv=D.live&&D.live[id];const s=memberState(id);if(s.live&&lv&&lv.thought)return lv.thought;return noemo((D.cards[id]||{}).thought)||"先把手上的事做好。";
}
function showThought(id,ms){if(thinking)thinking.el.remove();const el=document.createElement("div");el.className="think";el.textContent=thoughtOf(id);thinking={id,el,until:performance.now()+(ms||4500)};}
function react(id){const c=chars[id];const now=performance.now();if(c.view==="front"&&Math.random()<.6)c.wave=now+1400;else c.bounce=now+700;showThought(id,4000);}
setInterval(()=>{if(!D||document.hidden||!$("#sheet").hidden)return;const ids=Object.keys(chars).filter(i=>{const c=chars[i];const F=floorsEl[c.floor];return c.x<1&&c.x>0&&F&&F.visible&&!F.noScene;});if(ids.length)showThought(ids[Math.floor(Math.random()*ids.length)]);},9000);


// ---- 用量室（真實 token + 估算活動；額度警示純前端） ----
function fmtN(n){n=+n||0;return n>=1e6?(n/1e6).toFixed(2)+"M":n>=1e3?(n/1e3).toFixed(1)+"k":String(n);}
function usageToday(){const u=D&&D.usage;if(!u||!u.days)return null;const t=todayStr();return u.days.find(d=>d.date===t)||u.days.slice(-1)[0]||null;}
function usageAlert(){
  const u=D&&D.usage; if(!u) return {level:"",short:"",html:""};
  const grace=+(u.graceMin||60);
  const min=nowMin(), tod=todayStr();
  const dataAt=(D.updatedAt||D.builtAt||"").trim();
  const dataHM=(()=>{const m=/ (\d{2}:\d{2})/.exec(dataAt); return m?m[1]:"";})();
  const live=D.live||{};
  const dayU=usageToday()||{};
  const evAt=Object.assign({}, dayU.evidenceAt||{});
  // live 心跳併入證據時間
  for(const [id,lv] of Object.entries(live)){
    const upd=lv&&lv.updatedAt||"";
    if(upd.slice(0,10)===tod && upd>(evAt[id]||"")) evAt[id]=upd;
  }
  // last seen = 全部門證據（含心跳）最大值
  let lastSeen=dayU.lastSeen||"";
  for(const v of Object.values(evAt)) if(v&&v>lastSeen) lastSeen=v;
  const whoKey=w=>w==="council"?"council":w;
  const misses=[];
  let staleSlots=0;
  for(const s of (D.schedule||[])){
    if(s.soft) continue;
    const end=mm(s.to);
    if(min < end + grace) continue;          // 時段結束 + 寬限尚未到
    if(min > 22*60) continue;
    const since=tod+" "+s.from;
    // 時段開始晚於 data.updatedAt → 不判紅燈（發布額度用完時）
    if(dataAt && since > dataAt){ staleSlots++; continue; }
    const key=whoKey(s.who);
    const alt=s.who==="council"?"zhiya":s.who; // 會議時智雅也算主持證據
    const et= [evAt[key], evAt[alt], evAt[s.who]].filter(Boolean).sort().slice(-1)[0]||"";
    // 需有「時段開始之後」的產出／心跳
    if(!et || et < since){
      misses.push({chip:s.chip||s.who, from:s.from, to:s.to, last:et||"—"});
    }
  }
  if(misses.length){
    const short = "可能額度用完或例行失敗（缺 "+misses.length+" 時段）";
    const html = `<div class="ub-row"><span><b>可能額度用完或例行失敗</b> · 已過時段仍無心跳／產出：`
      + misses.map(m=>esc(m.chip)+" "+m.from+"–"+m.to).join("、")
      + `。最後見到活動 ${esc(lastSeen||"—")}（台北時間）。請到設定 → Usage & Billing 查看真實額度。</span>`
      + `<button type="button" class="ub-act" id="ub-open">打開總監室用量</button></div>`;
    return {level:"red", short, html, misses, lastSeen};
  }
  // 資料太舊：灰字說明，不代表員工失敗
  if(staleSlots>0 && dataHM){
    const short="網站資料停在 "+dataHM;
    const html=`<div class="ub-row"><span>網站資料停在 ${esc(dataHM)}（今日發布次數已用完），不代表員工失敗</span></div>`;
    return {level:"gray", short, html, lastSeen, stale:true, dataHM};
  }
  // 黃色／待核對：建站自檢 needsCheck（超預算或高於近三日均×2）
  const todD = dayU, bud=u.budget||{};
  if(todD){
    const nc = todD.needsCheck||[];
    if(nc.length){
      const bits=nc.map(f=>esc((f.label||f.key)+" "+(f.reason||"")));
      const short="待核對："+(nc[0].label||nc[0].key);
      const html=`<div class="ub-row"><span><b>待核對</b> · ${bits.join("、")}。計數只認日期資料夾／檔名；點總監室用量看明細。此非帳單餘額；真實額度請看設定 → Usage & Billing。</span>`
        +`<button type="button" class="ub-act" id="ub-open">打開總監室用量</button></div>`;
      return {level:"yellow", short, html, overs:bits, needsCheck:nc, lastSeen};
    }
    const overs=[];
    const checks=[
      ["artImages","美術新圖", (todD.est||{}).artImages],
      ["numReports","數值報告", (todD.est||{}).numReports],
      ["qaReports","QA 報告", (todD.est||{}).qaReports],
      ["proposals","提案／答辯", (todD.est||{}).proposals],
      ["councilCalls","會議呼叫", ((todD.real||{}).council||{}).calls],
      ["councilInputTokens","會議輸入 token", ((todD.real||{}).council||{}).inputTokens],
      ["councilOutputTokens","會議輸出 token", ((todD.real||{}).council||{}).outputTokens],
    ];
    for(const [k,label,val] of checks){
      const lim=bud[k]; if(!lim) continue;
      if((+val||0) > lim) overs.push(label+" "+fmtN(val)+"／"+fmtN(lim));
    }
    if(overs.length){
      const short="待核對："+overs[0];
      const html=`<div class="ub-row"><span><b>待核對</b> · ${esc(overs.join("、"))}。此非帳單餘額；真實額度請看設定 → Usage & Billing。</span>`
        +`<button type="button" class="ub-act" id="ub-open">打開總監室用量</button></div>`;
      return {level:"yellow", short, html, overs, lastSeen};
    }
  }
  return {level:"", short:"", html:"", lastSeen};
}
function renderUsageBanner(){
  const el=$("#usage-banner"); if(!el) return;
  const a=usageAlert();
  if(!a.level){el.hidden=true;el.className="usage-banner";el.innerHTML="";return;}
  el.hidden=false; el.className="usage-banner "+a.level; el.innerHTML=a.html;
  const btn=$("#ub-open"); if(btn) btn.onclick=()=>openFloor("director");
}

function bindUsageDetails(root){
  // 事件委派掛在 sheetbody：openFloor 必須先 openSheet 再綁，否則 .ud-tog 還不在 DOM。
  // 委派一次即可，之後每次重開總監室不用重綁。
  const el=root||document.getElementById("sheetbody")||document;
  if(el._udBound) return; el._udBound=1;
  el.addEventListener("click",e=>{
    const btn=e.target&&e.target.closest&&e.target.closest(".ud-tog");
    if(!btn||!el.contains(btn)) return;
    e.stopPropagation();
    const id=btn.getAttribute("data-ud");
    const box=id&&document.getElementById(id);
    if(!box) return;
    const on=box.hasAttribute("hidden");
    if(on) box.removeAttribute("hidden"); else box.setAttribute("hidden","");
    btn.textContent=on?"收合明細":"看明細";
  });
}
function usageBarRows(rows){
  return `<div class="ubar">${rows.map((r,i)=>{
    const pct=Math.min(100, Math.round((r.val/(r.lim||1))*100));
    const over=r.val>(r.lim||0)||r.needCheck;
    const cls=(r.real?"real ":"")+(over?"over":"");
    const tags=(r.real?'<span class="tag-real">實數</span>':'<span class="tag-est">估算</span>')
      +(r.needCheck?'<span class="tag-check">待核對</span>':'');
    let detail="";
    if(r.needCheck||(r.items&&r.items.length)||(r.excluded&&r.excluded.length)){
      const id="ud-"+i;
      const list=[];
      (r.items||[]).forEach(x=>list.push(`<li>${esc(x)}</li>`));
      (r.excluded||[]).forEach(x=>list.push(`<li class="ex">${esc(x)}</li>`));
      if(r.note) list.unshift(`<li class="why">${esc(r.note)}</li>`);
      if(r.reason) list.unshift(`<li class="why">${esc(r.reason)}</li>`);
      detail=`<button type="button" class="ud-tog" data-ud="${id}">看明細</button>`
        +`<div class="ud-list" id="${id}" hidden><ul>${list.join("")||"<li>（無清單）</li>"}</ul></div>`;
    }
    return `<div class="row${r.needCheck?" need-check":""}"><span class="lab">${esc(r.label)}${tags}</span>`
      +`<div class="track"><i class="${cls}" style="width:${pct}%"></i></div>`
      +`<span class="val">${fmtN(r.val)}／${fmtN(r.lim)}</span>${detail}</div>`;
  }).join("")}</div>`;
}
function usagePanelHTML(){
  const u=D.usage; if(!u) return '<div class="muted">尚無用量資料</div>';
  const tod=usageToday()||{est:{},real:{council:{}},counted:{},needsCheck:[],excluded:[]};
  const c=(tod.real&&tod.real.council)||{};
  const e=tod.est||{}, bud=u.budget||{};
  const counted=tod.counted||{};
  const ncMap={}; (tod.needsCheck||[]).forEach(f=>{ncMap[f.key]=f;});
  const mk=(key,label,val,lim,real)=>{
    const fl=ncMap[key];
    let items=[];
    if(key==="artImages") items=counted.artImages||[];
    else if(key==="numReports") items=counted.numReports||[];
    else if(key==="qaReports") items=counted.qaReports||[];
    else if(key==="proposals") items=counted.proposals||[];
    const ex=(tod.excluded||[]).filter(x=>
      (key==="numReports"&&x.includes("數值報告"))||
      (key==="artImages"&&x.includes("incoming"))||
      (key==="qaReports"&&x.includes("screenshots/qa"))||
      (key==="proposals"&&x.includes("會議/"))
    );
    return {label, val:val||0, lim:lim||0, real:!!real, key, needCheck:!!fl,
      reason:fl?fl.reason:"", note:key==="artImages"?(tod.artNote||""):"", items, excluded:ex};
  };
  const rows=[
    mk("councilCalls","會議呼叫",c.calls,bud.councilCalls,true),
    mk("councilInputTokens","會議輸入 token",c.inputTokens,bud.councilInputTokens,true),
    mk("councilOutputTokens","會議輸出 token",c.outputTokens,bud.councilOutputTokens,true),
    mk("artImages","美術新圖",e.artImages,bud.artImages),
    mk("numReports","數值報告",e.numReports,bud.numReports),
    mk("qaReports","QA 報告",e.qaReports,bud.qaReports),
    mk("proposals","提案／答辯",e.proposals,bud.proposals),
  ];
  const days=[...(u.days||[])].slice().reverse();
  const maxIn=Math.max(1,...days.map(d=>((d.real||{}).council||{}).inputTokens||0));
  let hist=`<table class="utable"><tr><th>日期</th><th>呼叫<span class="tag-real">實</span></th><th>輸入 token</th><th>輸出 token</th><th>美術圖<span class="tag-est">估</span></th><th>報告</th><th>提案</th></tr>`;
  for(const d of days){
    const cc=(d.real||{}).council||{}, ee=d.est||{};
    const bar=Math.round(((cc.inputTokens||0)/maxIn)*100);
    const flag=(d.needsCheck&&d.needsCheck.length)?'<span class="tag-check">待核對</span>':"";
    hist+=`<tr><td>${esc(d.date.slice(5))}${flag}<div class="track" style="margin-top:3px"><i class="real" style="width:${bar}%"></i></div></td>`
      +`<td>${cc.calls||0}</td><td>${fmtN(cc.inputTokens||0)}</td><td>${fmtN(cc.outputTokens||0)}</td>`
      +`<td>${ee.artImages||0}</td><td>${(ee.numReports||0)+(ee.qaReports||0)}</td><td>${ee.proposals||0}</td></tr>`;
  }
  hist+="</table>";
  // #333 V12：主線（交易提交、AI 呼叫）次數；遊戲暫停期間用量室不再看起來像沒在用。只計次數，不含額度。
  const ml=(u.mainline&&u.mainline.days)||[];
  const mlT=ml.find(d=>d.date===todayStr())||ml[ml.length-1]||null;
  const mainlineHtml=mlT?`<div class="muted" style="margin-top:6px">主線今日（次數）：交易提交 ${mlT.tradeCommits||0}、AI 呼叫 ${mlT.aiCalls||0}；近 7 日交易提交 ${ml.reduce((s,d)=>s+(d.tradeCommits||0),0)}</div>`:"";
  const a=usageAlert();
  const commitBits=[];
  const ch=(counted.commits)||{};
  for(const [repo,hs] of Object.entries(ch)){
    if(hs&&hs.length) commitBits.push(`${repo} ${hs.length}：${hs.slice(0,8).join(", ")}${hs.length>8?"…":""}`);
  }
  const commitHtml=commitBits.length?`<div class="muted" style="margin-top:6px">今日提交（短 hash）：${esc(commitBits.join("；"))}</div>`:"";
  return `<div class="muted">${esc(u.note||"")}</div>
    <div class="muted" style="margin-top:4px">${esc(u.sources||"")}</div>
    ${a.level?`<div class="chips" style="margin-top:8px"><span class="chip ${a.level==="red"?"no":"mid"}">${esc(a.short)}</span></div>`:""}
    <h4>今日對照預算（${esc(tod.date||u.today||"")}）</h4>
    ${usageBarRows(rows)}
    ${commitHtml}
    ${mainlineHtml}
    <div class="muted">預算可改 live/usage_budget.json。超預算或高於近三日均×2 標「待核對」，可點「看明細」核對檔名；例行無心跳亮紅燈。計數不用 mtime 歸日。</div>
    <h4>近 7 天</h4>${hist}
    <h4>怎麼判斷「可能額度用完」</h4>
    <ul><li>排程時段結束後超過 ${u.graceMin||60} 分鐘，且該時段開始後仍無心跳／產出 → 紅燈</li>
    <li>監管 11:45 時段：沒有新版上線（或已寫「無新版，略過實測」）就不算缺，不亮紅燈</li>
    <li>今日任一證據（交件、提案、提交、心跳）都算活著；「最後見到」取全部門最新時間</li>
    <li>用量自檢：只認日期資料夾／檔名；異常標「待核對」並附計入清單，不必等你先質疑</li>
    <li>判斷在瀏覽器端算；真實餘額請到設定 → Usage & Billing；此頁從不顯示金額</li></ul>`;
}

// ---- 畫面資料 ----

function sparkSVG(series,key){
  const pts=(series||[]).map(s=>s[key]).filter(v=>typeof v==="number"&&!isNaN(v));
  if(pts.length<2)return"";
  const W=160,H=36,pad=2;
  const min=Math.min(...pts),max=Math.max(...pts);
  const span=Math.max(1,max-min);
  const xy=pts.map((v,i)=>{
    const x=pad+i*(W-2*pad)/Math.max(1,pts.length-1);
    const y=H-pad-((v-min)/span)*(H-2*pad);
    return x.toFixed(1)+","+y.toFixed(1);
  });
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" width="160" height="36" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="2" points="${xy.join(" ")}"/></svg>`;
}
function lightHTML(light,label){
  const L=light||"green";
  return `<span class="light ${esc(L)}" title="${esc(label||"")}"><i></i><b>${L==="red"?"紅燈":L==="yellow"?"黃燈":"綠燈"}</b></span>`;
}
function pipeHTML(pipe,compact){
  if(!pipe||!pipe.stages)return `<div class="muted">今天尚無建版進度</div>`;
  const stages=pipe.stages.map(s=>{
    const cls=s.done?"done":(s.current?"cur":"todo");
    return `<span class="pstep ${cls}"><i></i>${esc(s.name)}</span>`;
  }).join('<span class="parrow">→</span>');
  if(compact) return `<div class="pipe compact">${stages}</div>`;
  return `<div class="pipe">${stages}</div><div class="muted" style="margin-top:4px">${esc(pipe.version||"")} · ${esc(pipe.note||"")}</div>`;
}
function artTrendSVG(trend){
  const pts=(trend||[]).map(t=>+t.count||0);
  if(pts.length<2) return "";
  const W=120,H=28,pad=2;
  const max=Math.max(1,...pts);
  const xy=pts.map((v,i)=>{
    const x=pad+i*(W-2*pad)/Math.max(1,pts.length-1);
    const y=H-pad-(v/max)*(H-2*pad);
    return x.toFixed(1)+","+y.toFixed(1);
  });
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" width="120" height="28" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="2" points="${xy.join(" ")}"/></svg>`;
}
function gaugeSVG(pct,color){
  const p=Math.max(0,Math.min(100,+pct||0));
  const r=14,c=2*Math.PI*r,dash=c*p/100;
  return `<span class="fv-gauge"><svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="${r}" fill="none" stroke="#1a2433" stroke-width="4"/><circle cx="18" cy="18" r="${r}" fill="none" stroke="${color||"#3FD8A0"}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${dash.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 18 18)"/></svg><b>${p}%</b></span>`;
}

function fmtPct(v, digits=1){
  if(v==null||v==="") return "—";
  const n=Number(v); if(!Number.isFinite(n)) return "—";
  return (n>=0?"+":"")+n.toFixed(digits)+"%";
}
function equityCurveSVG(curve){
  const pts=(curve||[]).filter(p=>p&&p.date);
  if(pts.length<2){
    const n=pts.length;
    return `<div class="muted">權益曲線資料累積中（目前 ${n} 點；滿 2 點後顯示對照圖）</div>`;
  }
  const W=320,H=120,padL=36,padR=10,padT=12,padB=22;
  const keys=["equityReturnPct","bench0050ReturnPct","benchBtcReturnPct"];
  const vals=[];
  pts.forEach(p=>keys.forEach(k=>{const v=p[k]; if(typeof v==="number"&&!isNaN(v)) vals.push(v);}));
  if(!vals.length) return `<div class="muted">尚無資料</div>`;
  const min=Math.min(...vals), max=Math.max(...vals);
  const span=Math.max(0.01, max-min);
  const xOf=i=>padL+i*(W-padL-padR)/Math.max(1,pts.length-1);
  const yOf=v=>padT+(1-(v-min)/span)*(H-padT-padB);
  function poly(key){
    const xy=[];
    pts.forEach((p,i)=>{const v=p[key]; if(typeof v!=="number"||isNaN(v)) return; xy.push(xOf(i).toFixed(1)+","+yOf(v).toFixed(1));});
    return xy.length>=2?xy.join(" "):"";
  }
  const cEq=poly("equityReturnPct"), c50=poly("bench0050ReturnPct"), cB=poly("benchBtcReturnPct");
  const y0=yOf(0);
  const zero=(min<0&&max>0)?`<line x1="${padL}" y1="${y0.toFixed(1)}" x2="${W-padR}" y2="${y0.toFixed(1)}" stroke="#ffffff22" stroke-width="1" stroke-dasharray="3 3"/>`:"";
  const labMin=`${min>=0?"+":""}${min.toFixed(1)}%`, labMax=`${max>=0?"+":""}${max.toFixed(1)}%`;
  const d0=esc(pts[0].date||""), d1=esc(pts[pts.length-1].date||"");
  return `<div class="eq-chart"><svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="模擬權益對照 0050 與 BTC">
    ${zero}
    <text x="4" y="${padT+4}" fill="#8a9bb0" font-size="9">${labMax}</text>
    <text x="4" y="${H-padB+4}" fill="#8a9bb0" font-size="9">${labMin}</text>
    ${c50?`<polyline fill="none" stroke="#7ab6ee" stroke-width="1.8" points="${c50}"/>`:""}
    ${cB?`<polyline fill="none" stroke="#e6c56d" stroke-width="1.8" points="${cB}"/>`:""}
    ${cEq?`<polyline fill="none" stroke="#3FD8A0" stroke-width="2.4" points="${cEq}"/>`:""}
    <text x="${padL}" y="${H-4}" fill="#8a9bb0" font-size="9">${d0}</text>
    <text x="${W-padR}" y="${H-4}" fill="#8a9bb0" font-size="9" text-anchor="end">${d1}</text>
  </svg>
  <div class="eq-legend"><span class="eq-lg eq"><i></i>模擬組合</span><span class="eq-lg b50"><i></i>0050</span><span class="eq-lg btc"><i></i>BTC</span></div>
  </div>`;
}
function liveGateHTML(){
  const tr=D&&D.trade||{}; const p=tr.perf||{}; const g=p.liveGate;
  const disc=esc((g&&g.disclaimer)||p.disclaimer||"模擬結果，非投資建議");
  if(!g||!(g.items||[]).length){
    return `<div class="feed-panel"><div class="muted">尚無往實盤進度資料</div><div class="feed-disc">${disc}</div></div>`;
  }
  const days=g.daysElapsed||0, tgt=g.targetDays||90;
  const head=`<div class="chips" style="margin-bottom:8px"><span class="chip mid">第一階段 · 模擬</span><span class="chip">第 ${esc(String(days))}/${esc(String(tgt))} 天</span>${g.allMet?`<span class="chip ok">門檻已齊（仍須偉翔核准）</span>`:`<span class="chip">門檻未齊</span>`}</div>`;
  const chart=equityCurveSVG(p.equityCurve||[]);
  const rows=(g.items||[]).map(it=>{
    const ok=it.ok;
    const lite=ok===true?"green":(ok===false?"red":"yellow");
    const st=ok===true?"達標":(ok===false?"未達":"尚無");
    const stCls=ok===true?"ok":"no";
    let curTxt="—", tgtTxt="—";
    if(it.id==="days"||it.id==="samples"){
      curTxt=it.current==null?"—":String(Math.round(Number(it.current)));
      tgtTxt=it.target==null?"—":String(Math.round(Number(it.target)));
    } else if(it.id==="drawdown"){
      curTxt=it.current==null?"—":(Number(it.current).toFixed(1)+"%");
      tgtTxt=it.target==null?"—":("≥ "+Number(it.target).toFixed(0)+"%");
    } else if(it.id==="beat0050"||it.id==="beatBtc"){
      curTxt=it.current==null?"—":fmtPct(it.current,2);
      tgtTxt=it.target==null?"尚無資料":("基準 "+fmtPct(it.target,2));
    } else if(it.id==="audit"||it.id==="approval"){
      curTxt=ok===true?"是":(ok===false?"否":"尚無");
      tgtTxt="需要";
    } else {
      curTxt=it.current==null?"—":String(it.current);
      tgtTxt=it.target==null?"—":String(it.target);
    }
    const prog=it.progressPct==null?null:Math.max(0,Math.min(100,Number(it.progressPct)));
    const bar=prog==null?`<div class="muted" style="font-size:11px">尚無進度</div>`:`<div class="gate-bar"><i style="width:${prog}%"></i></div><div class="gate-barlbl">${prog.toFixed(0)}%</div>`;
    const note=it.note?`<div class="gate-note">${esc(it.note)}</div>`:"";
    return `<div class="gate-row"><div class="gate-hd"><span class="slite ${lite}"></span><span class="gate-lab">${esc(it.label)}</span><span class="feed-st ${stCls}">${st}</span></div><div class="gate-vals"><span>目前 ${esc(curTxt)}</span><span>目標 ${esc(tgtTxt)}</span></div>${bar}${note}</div>`;
  }).join("");
  const asof=p.asOf?`更新 ${esc(p.asOf)}（台北）`:"";
  return `<div class="feed-panel">${head}<div class="feed-mkt"><div class="feed-mhd">權益曲線（報酬%，對照 0050／BTC）</div>${chart}</div><div class="feed-mkt"><div class="feed-mhd">實盤門檻清單</div>${rows}</div><div class="feed-meta muted">${asof}</div><div class="feed-disc">${disc} · 達標後仍須偉翔在青鋒交易對話親口核准，先小額</div></div>`;
}
function tradePerfHTML(){
  const tr=D&&D.trade||{}; const p=tr.perf||{};
  const disc=esc(p.disclaimer||tr.disclaimer||"模擬結果，非投資建議");
  const asof=p.asOf?`更新 ${esc(p.asOf)}（台北）`:"";
  const regime=p.regime||{};
  const vs=regime.vsSma200==="above"?"站上 SMA200":(regime.vsSma200==="below"?"跌破 SMA200":"均線未知");
  const dist=regime.distancePct!=null?` ${fmtPct(regime.distancePct)}`:" ";
  const sleeves=(p.sleeves||[]).map(s=>`<div class="feed-row"><span class="slite green"></span><span class="feed-src">${esc(s.name)}（目標 ${esc(String(s.targetPct))}%）</span><span class="feed-st ok">${esc(s.status||"")}</span></div>`).join("");
  const posNote=p.positionsNote?`<div class="muted">${esc(p.positionsNote)}</div>`:"";
  const pos=(p.positions||[]).length
    ? (p.positions||[]).map(x=>{
        const bit=[x.strategyZh,x.market==="crypto"?"幣圈":(x.market==="tw"?"台股":""),x.mark!=null?("現 "+fmtDash(x.mark,2)):""].filter(Boolean).join(" · ");
        return `<div class="feed-row"><span class="slite green"></span><span class="feed-src">${esc(symLabel(x.symbol)||x.symbol)} <span class="muted">${esc(bit)}</span></span><span class="feed-st ok">未實現 ${fmtPct(x.unrealizedPct)}</span></div>`;
      }).join("")
    : `<div class="muted">尚無持倉</div>`;
  const ev=(p.recentEvents||[]).length
    ? `<ul>${(p.recentEvents||[]).map(e=>`<li><span class="muted">${esc(e.date)}</span> ${esc(e.text)}</li>`).join("")}</ul>`
    : `<div class="muted">尚無日誌</div>`;
  const st=p.strategies;
  const stHtml=st?`<div class="chips" style="margin-top:8px"><span class="chip">已測 ${st.tested||0}</span><span class="chip no">失敗 ${st.failed||0}</span><span class="chip ok">通過 ${st.passed||0}</span>${st.weak?`<span class="chip mid">偏弱 ${st.weak}</span>`:""}</div>`:"";
  const wait=p.waitingFirstFill?`<div class="chips" style="margin-bottom:8px"><span class="chip mid">${esc(p.status||"等待首筆模擬單成交")}</span></div>`:"";
  const loop=p.scanLoop||null;
  let trainHtml="";
  if(loop){
    const tr=loop.training||{};
    const tod=loop.today||{};
    const layers=tod.layers||{};
    const layerChips=["L1","L3","L2L3","ALL3"].filter(k=>layers[k]!=null)
      .map(k=>`<span class="chip">${esc(k)} ${esc(String(layers[k]))}</span>`).join("");
    const nL1=tod.nL1Total!=null?` · L1 全部 ${tod.nL1Total}`:"";
    const pendingNote=tr.pending?`<div class="muted" style="margin-top:4px">${esc(tr.note||"尚未結算，不下假勝率")}</div>`:"";
    const dimRows=(loop.dimensions||[]).filter(d=>!d.pending).map(d=>{
      const ic=d.rankIc==null?"—":Number(d.rankIc).toFixed(3);
      const wr=d.winRatePct==null?"—":(Number(d.winRatePct).toFixed(0)+"%");
      const ax=d.avgExcessPct==null?"—":fmtPct(d.avgExcessPct);
      const flag=d.overfit?` <span class="chip mid">overfit</span>`:"";
      return `<div class="feed-row"><span class="feed-src">${esc(d.name)}${flag}</span><span class="feed-st ok">n=${esc(String(d.n||0))} · IC ${esc(ic)} · 勝 ${esc(wr)} · 超額 ${ax}</span></div>`;
    }).join("");
    const dimBlock=dimRows||`<div class="muted">維度勝率／IC 待 20 交易日結算後顯示</div>`;
    const gaps=(loop.gaps||[]).slice(0,2).map(g=>`<li class="muted">${esc(g)}</li>`).join("");
    trainHtml=`<div class="feed-mkt"><div class="feed-mhd">每日訓練結果</div>
      <div class="muted">掃描日 ${esc(tod.asOf||"—")}${esc(nL1)} · 持有 ${esc(String(loop.holdDays||20))} 日</div>
      <div class="chips" style="margin:6px 0">${layerChips||""}</div>
      <div class="chips"><span class="chip">記錄 ${esc(String(tr.recorded??"—"))}</span><span class="chip mid">未結算 ${esc(String(tr.open??"—"))}</span><span class="chip ok">已結算 ${esc(String(tr.settled??"—"))}</span><span class="chip">下次結算 ${esc(tr.nextSettleDate||"—")}</span></div>
      ${pendingNote}
      <div class="feed-mhd" style="margin-top:8px">AgentX 維度</div>
      ${dimBlock}
      ${gaps?`<ul style="margin-top:6px">${gaps}</ul>`:""}
    </div>`;
  }
  return `<div class="feed-panel">${wait}
    <div class="big" style="margin-top:4px">
      <div><b>${fmtPct(p.equityReturnPct)}</b><span>模擬報酬</span></div>
      <div><b>${fmtPct(p.benchmark0050ReturnPct)}</b><span>0050 同期</span></div>
      <div><b>${fmtPct(p.benchmarkBtcReturnPct)}</b><span>BTC 同期</span>${periodLabelOf(p.benchmarkBtcPeriodLabel)?`<em>${esc(periodLabelOf(p.benchmarkBtcPeriodLabel))}</em>`:""}</div>
      <div><b>${p.maxDrawdownPct==null?"—":(Number(p.maxDrawdownPct).toFixed(1)+"%")}</b><span>最大回撤</span></div>
    </div>
    <div class="feed-mkt" style="margin-top:8px"><div class="feed-mhd">市場狀態 · 0050 <span class="muted">${esc(vs)}${esc(dist.trim()?dist:"")}</span></div>
      <div class="muted">資料日 ${esc(regime.asOfDate||"—")} · 待成交單 ${esc(String(p.pendingOrderCount||0))} · 下次檢討 ${esc(p.nextReview||"—")}</div>
    </div>
    <div class="feed-mkt"><div class="feed-mhd">部位配置</div>${sleeves||'<div class="muted">—</div>'}</div>
    <div class="feed-mkt"><div class="feed-mhd">持倉</div>${posNote}${pos}</div>
    ${trainHtml}
    <div class="feed-mkt"><div class="feed-mhd">近期事件</div>${ev}</div>
    ${st?`<div class="feed-mkt"><div class="feed-mhd">策略研究紀錄</div>${stHtml}</div>`:""}
    <div class="feed-meta muted">${asof}</div>
    <div class="feed-disc">${disc}</div>
  </div>`;
}
function stratStatusCls(st){
  if(st==="執行中") return "ok";
  if(st==="觀察"||st==="觀察中") return "mid";
  if(st==="待驗證") return "mid";
  if(st==="已拒絕"||st==="已淘汰") return "no";
  return "";
}
function looksLikeStratId(s){
  const t=String(s||"").trim();
  if(!t) return false;
  if(/[\u4e00-\u9fff]/.test(t)) return false;
  return /_/.test(t) || /^[A-Za-z][A-Za-z0-9]+$/.test(t);
}
function stratIdOf(s){
  if(!s) return "";
  for(const v of [s.id,s.name,s.displayName]){
    if(looksLikeStratId(v)) return String(v);
  }
  return s.id?String(s.id):"";
}
function stratDisplayName(s){
  const id=stratIdOf(s);
  const raw=(s&& (s.displayName||s.name))||"";
  if(raw && !looksLikeStratId(raw)) return raw;
  const list=((D&&D.trade&&D.trade.perf)||{}).strategyList||[];
  const hit=list.find(x=>x&&(x.name===id||x.id===id||x.name===raw));
  if(hit&&hit.displayName&&!looksLikeStratId(hit.displayName)) return hit.displayName;
  const fb={"TW_CB_NEAR_PAR_v0":"台股近面額可轉債","CRYPTO_GRID_v2":"BTC 震盪網格"};
  if(fb[id]||fb[raw]) return fb[id]||fb[raw];
  if(/CB|NEAR_PAR|可轉債/.test(id||raw)) return "可轉債接近面額";
  return raw||id||"—";
}
function stratStatusLabel(s){
  if(!s) return "—";
  if(s.statusLabel) return s.statusLabel;
  const m={"觀察":"觀察中","已拒絕":"已淘汰"};
  return m[s.status]||s.status||"—";
}
function stratPeriodHTML(label, blk){
  const b=blk||{};
  const ret=b.returnPct==null?"—":fmtPct(b.returnPct,2);
  const n=b.trades==null?"—":String(b.trades);
  const per=b.period?`<span class="muted">（${esc(b.period)}）</span>`:"";
  return `<div class="strat-metric"><span class="strat-mlab">${esc(label)}</span><span class="strat-mval">${ret}</span><span class="muted">· ${esc(n)} 筆</span>${per}</div>`;
}
function strategyListHTML(){
  const tr=D&&D.trade||{}; const p=tr.perf||{};
  const list=p.strategyList||[];
  const disc=esc(p.disclaimer||"模擬結果，非投資建議");
  if(!list.length){
    return `<div class="feed-panel" id="strat-panel"><div class="muted">尚無策略清單</div><div class="feed-disc">${disc}</div></div>`;
  }
  const counts={}; list.forEach(s=>{counts[s.status]=(counts[s.status]||0)+1;});
  const countChips=["執行中","觀察","待驗證","已拒絕"].map(st=>{
    const n=counts[st]||0;
    return `<span class="chip ${stratStatusCls(st)}">${esc(st)} ${n}</span>`;
  }).join("");
  const filters=`<div class="strat-filters" data-role="strat-filters">
    <div class="chips strat-mkt">
      <button type="button" class="chip on" data-mkt="全部">全部</button>
      <button type="button" class="chip" data-mkt="台股">台股</button>
      <button type="button" class="chip" data-mkt="幣圈">幣圈</button>
    </div>
    <div class="chips strat-st">
      <button type="button" class="chip on" data-st="全部">狀態全部</button>
      <button type="button" class="chip" data-st="執行中">執行中</button>
      <button type="button" class="chip" data-st="觀察">觀察</button>
      <button type="button" class="chip" data-st="待驗證">待驗證</button>
      <button type="button" class="chip" data-st="已拒絕">已拒絕</button>
    </div>
  </div>`;
  const cards=list.map(s=>{
    const cls=stratStatusCls(s.status);
    const reason=s.reason?`<div class="strat-reason">${esc(withSymNames(s.reason))}</div>`:"";
    const fail=s.failureCondition?`<div class="strat-fail"><span class="muted">失效條件</span> ${esc(withSymNames(s.failureCondition))}</div>`:"";
    const upd=s.updatedAt?`<div class="muted strat-upd">更新 ${esc(s.updatedAt)}</div>`:"";
    return `<div class="strat-card" data-market="${esc(s.market)}" data-status="${esc(s.status)}">
      <div class="strat-hd"><span class="strat-name">${esc(stratDisplayName(s))}</span><span class="chip ${cls}">${esc(stratStatusLabel(s))}</span></div>
      <div class="strat-meta"><span class="chip">${esc(s.market)}</span></div>
      ${stratPeriodHTML("訓練期", s.is)}
      ${stratPeriodHTML("驗證期", s.oos)}
      ${reason}${fail}${upd}
    </div>`;
  }).join("");
  return `<div class="feed-panel" id="strat-panel">
    <div class="chips" style="margin-bottom:6px">${countChips}</div>
    ${filters}
    <div class="strat-list" id="strat-list">${cards}</div>
    <div class="feed-disc">${disc}</div>
  </div>`;
}
function shortDate(s){
  const t=String(s||"");
  const m=t.match(/(\d{4})-(\d{2})-(\d{2})/);
  if(m) return Number(m[2])+"/"+Number(m[3]);
  return t.slice(0,10);
}
function periodLabelOf(v){
  return String(v==null?"":v).trim();
}
function benchStartText(start){
  const raw=String(start||"").trim();
  if(!raw) return "";
  const d=shortDate(raw);
  return d? (d+" 起") : "";
}
function practiceTradeRows(){
  const p=(D&&D.trade&&D.trade.perf)||{};
  const raw=((p.practiceLearning||{}).paperTrades||[]).slice();
  const closedExtra=todayClosedRows(p).map(t=>{
    const code=normTradeSym(t.symbol||t.code||"");
    return {
      kind:"closed",
      date:t.date,
      code:code,
      symbol:t.symbol||code,
      name:symLabel(code)||code,
      resultPct:t.pnlPct,
      status:t.label||t.reason||"已平倉",
      label:t.label||t.reason||"",
      market:t.market
    };
  });
  closedExtra.forEach(ex=>{
    const hit=raw.some(t=>t&&t.kind==="closed"&&normTradeSym(t.code||t.symbol||"")===ex.code&&String(t.date||"").slice(0,10)===String(ex.date||"").slice(0,10));
    if(!hit) raw.unshift(ex);
    else {
      raw.forEach(t=>{
        if(t&&t.kind==="closed"&&normTradeSym(t.code||t.symbol||"")===ex.code&&String(t.date||"").slice(0,10)===String(ex.date||"").slice(0,10)){
          if(ex.label&&!t.label) t.label=ex.label;
        }
      });
    }
  });
  const posBy=new Map();
  (p.positions||[]).forEach(x=>{ posBy.set(normTradeSym(x.symbol), x); });
  const groups=new Map();
  raw.forEach(t=>{
    const k=String(t.code||normTradeSym(t.symbol)||"");
    if(!k) return;
    if(!groups.has(k)) groups.set(k, []);
    groups.get(k).push(t);
  });
  const out=[];
  groups.forEach((arr, code)=>{
    const closed=arr.filter(t=>t.kind==="closed");
    const opens=arr.filter(t=>t.kind==="open");
    const pending=arr.filter(t=>t.kind==="pending");
    if(closed.length){
      closed.forEach(t=>{ t.market=t.market||brMarketId(Object.assign({}, t, {symbol:t.code||code})); out.push(t); });
      return;
    }
    if(opens.length){
      opens.forEach(t=>{
        const pos=posBy.get(normTradeSym(code));
        const row=Object.assign({}, t, {kind:"open", status:"持倉中"});
        if(pos && pos.unrealizedPct!=null) row.resultPct=pos.unrealizedPct;
        const dt=pos&&(pos.entryDate||pos.entry_date||String(pos.opened_at||"").slice(0,10));
        if(dt) row.date=row.date||dt;
        row.market=row.market||(pos&&pos.market)||brMarketId(Object.assign({}, t, {code:code, symbol:code}));
        out.push(row);
      });
      return;
    }
    pending.forEach(t=>{ t.market=t.market||brMarketId(Object.assign({}, t, {symbol:t.code||code})); out.push(t); });
  });
  out.sort((a,b)=>String(b.date||b.entryDate||"").localeCompare(String(a.date||a.entryDate||"")));
  return out;
}
function practiceRowHTML(t){
  const lab=(t.name&&t.name!==t.code)?t.name:(t.name||t.code||"—");
  const code=t.code||"";
  const pending=t.kind==="pending";
  const open=t.kind==="open";
  const result=t.resultPct;
  const missing=result==null||result==="";
  const pct=pending?"掛單":(open&&missing?"持倉中":(missing?"—":invFmtPct(result)));
  const tone=pending|| (open&&missing)?"br-flat":brokerToneClass(result, missing);
  const reason=open?"持倉中":(t.label||t.status||(pending?"掛單中":"已平倉"));
  const sub=[code, reason, t.date?shortDate(t.date):(t.entryDate?shortDate(t.entryDate):"")].filter(Boolean).join(" · ");
  return `<div class="br-pos">
    <div class="br-pos-l"><div class="br-pos-name">${esc(lab)}</div><div class="br-pos-code">${esc(sub)}</div></div>
    <div class="br-pos-r"><div class="br-pos-pct ${tone}">${esc(pct)}</div></div>
  </div>`;
}
function dailyLogHTML(){
  const tr=D&&D.trade||{}; const p=tr.perf||{};
  const disc=esc(p.disclaimer||"模擬結果，非投資建議");
  const pl=p.practiceLearning||{};
  const allTrades=practiceTradeRows();
  const fil=brMarketFilter();
  const counts={tw:0,mtx:0,us:0,crypto:0};
  allTrades.forEach(t=>{ const m=brMarketId(t); if(counts[m]!=null) counts[m]++; });
  const trades=allTrades.filter(t=>brMarketId(t)===fil);
  const segs=brMarketSegHTML(counts, "練習市場");
  const tradeBlock=trades.length
    ? `<div class="feed-mhd" style="margin:8px 16px 0">模擬交易歷史</div><div class="br-list">${trades.map(practiceRowHTML).join("")}</div>`
    : brMarketEmpty(fil);
  const blinds=pl.blindTests||[];
  const blindMkt=b=>{
    const n=String((b&&b.name)||"");
    if(/^幣圈/.test(n)||/幣圈/.test(n)) return "crypto";
    if(/^台股/.test(n)||/台股/.test(n)) return "tw";
    if(/台指|期貨/.test(n)) return "mtx";
    if(/美股/.test(n)) return "us";
    return "";
  };
  const blindsM=blinds.filter(b=>!blindMkt(b)||blindMkt(b)===fil);
  const thin=blindsM.filter(b=>!b.n || Number(b.n)<30 || b.sampleStatus==="樣本不足");
  const ready=blindsM.filter(b=>thin.indexOf(b)<0);
  const blindLine=(b)=>{
    const n=b.n!=null?b.n:"—";
    const wr=b.winRatePct!=null?`${Number(b.winRatePct).toFixed(1)}%`:"—";
    const st=b.sampleStatus|| (Number(b.n)<30?"樣本不足":"");
    return `<li>${esc((b.name||"")+" · n="+n+" · 勝率 "+wr+(st?" · "+st:""))}</li>`;
  };
  const readyRows=ready.map(b=>{
    const wr=b.winRatePct==null?"—":invFmtPct(b.winRatePct);
    return `<div class="br-pos"><div class="br-pos-l"><div class="br-pos-name">${esc(b.name||"盲測")}</div><div class="br-pos-code">樣本 ${esc(String(b.n==null?"—":b.n))}</div></div><div class="br-pos-r"><div class="br-pos-pct ${brokerToneClass(b.winRatePct,b.winRatePct==null)}">${esc(wr)}</div></div></div>`;
  }).join("");
  const blindBlock=(thin.length?`<details class="br-more"><summary>${thin.length} 項樣本不足</summary><ul class="plain-list">${thin.map(blindLine).join("")}</ul></details>`:"")+(readyRows?`<div class="br-list">${readyRows}</div>`:"");
  const learns=(pl.learnings&&pl.learnings.length?pl.learnings: (pl.lessons||[]).map(x=>({text:x,date:""}))).slice(0,3);
  const learnItem=(x)=>{
    const raw=String(x.text||x||"").trim();
    const text=jargonToPlain(withSymNames(raw));
    return `<li>${esc(text)}${x.date?` <span class="di">${esc(shortDate(x.date))}</span>`:""}</li>`;
  };
  const learnBlock=learns.length
    ? `<div class="feed-mhd" style="margin:8px 16px 0">學到什麼</div><ul class="br-learn">${learns.map(learnItem).join("")}</ul>`
    : "";
  const extras=(fil==="mtx"||fil==="us")?"":(blindBlock+learnBlock);
  return `<div class="feed-panel log-panel br-log"><div class="br-meta" data-ledger-time>${esc(ledgerTimeText(p))}</div>${segs}${tradeBlock}${extras}<div class="br-disc">${disc}</div></div>`;
}
function bindStrategyFilters(root){
  const panel=(root||document).querySelector("#strat-panel");
  if(!panel) return;
  const list=panel.querySelector("#strat-list");
  const filt=panel.querySelector('[data-role="strat-filters"]');
  if(!list||!filt) return;
  let mkt="全部", st="全部";
  function apply(){
    list.querySelectorAll(".strat-card").forEach(card=>{
      const okM=mkt==="全部"||card.dataset.market===mkt;
      const okS=st==="全部"||card.dataset.status===st;
      card.hidden=!(okM&&okS);
    });
  }
  filt.querySelectorAll("[data-mkt]").forEach(btn=>{
    btn.onclick=()=>{
      mkt=btn.dataset.mkt;
      filt.querySelectorAll("[data-mkt]").forEach(b=>b.classList.toggle("on", b===btn));
      apply();
    };
  });
  filt.querySelectorAll("[data-st]").forEach(btn=>{
    btn.onclick=()=>{
      st=btn.dataset.st;
      filt.querySelectorAll("[data-st]").forEach(b=>b.classList.toggle("on", b===btn));
      apply();
    };
  });
}
function feedStatusHTML(){
  const tr=D&&D.trade||{};
  const kinds=tr.kinds||[];
  const markets=tr.markets||[];
  const sm=tr.summary||{};
  const checked=tr.checkedAt?`最後檢查 ${esc(tr.checkedAt)}（台北）`:"";
  const disc=esc(tr.disclaimer||"模擬交易，非投資建議、不碰真錢");
  const note=tr.note?`<div class="feed-note">${esc(tr.note)}</div>`:"";
  const blocksSrc=kinds.length?kinds:markets;
  if(!blocksSrc.length){
    return `<div class="feed-panel"><div class="muted">尚無行情資料中心狀態</div>${note}<div class="feed-disc">${disc}</div></div>`;
  }
  const blocks=blocksSrc.map(m=>{
    const rows=(m.feeds||[]).map(f=>{
      const ok=f.status==="ok";
      const lite=ok?"green":(f.status==="need_key"?"yellow":"red");
      const qt=f.quoteType?`<span class="feed-qt">${esc(f.quoteType)}</span>`:"";
      const use=(f.usedToday!=null)?`<span class="feed-use muted">今日 ${esc(String(f.usedToday))}${f.budget!=null?("/"+esc(String(f.budget))):""}</span>`:"";
      const why=(!ok && f.reason)?`<span class="feed-why">${esc(f.reason)}</span>`:"";
      return `<div class="feed-row"><span class="slite ${lite}"></span><span class="feed-src">${esc(f.source)}</span>${qt}<span class="feed-st ${ok?"ok":"no"}">${esc(f.label|| (ok?"啟用":"未啟用"))}</span>${use}${why}</div>`;
    }).join("");
    return `<div class="feed-mkt"><div class="feed-mhd">${esc(m.name)} <span class="muted">${m.ok||0}/${m.total||0} 啟用 · 換檔順序</span></div>${rows}</div>`;
  }).join("");
  const chips=[`<span class="chip ok">啟用 ${sm.ok||0}/${sm.total||0}</span>`];
  if(sm.need_key) chips.push(`<span class="chip mid">未啟用 ${sm.need_key}</span>`);
  const intel=tr.intel||[];
  const intelBlock=intel.length?`<details class="list-more"><summary>非行情來源（情報／舊路徑 ${intel.length}）</summary><div class="feed-mkt">${intel.map(f=>{
    const ok=f.status==="ok";
    return `<div class="feed-row"><span class="slite ${ok?"green":"yellow"}"></span><span class="feed-src">${esc(f.source)}</span><span class="feed-st">${esc(f.note||"非行情來源")}</span></div>`;
  }).join("")}</div></details>`:"";
  const pipe=tradeDailyPipeHTML(tr.dailyPipeline);
  return `<div class="feed-panel"><div class="chips" style="margin-bottom:8px">${chips.join("")}</div>${blocks}${intelBlock}${pipe}<div class="feed-meta muted">${checked}</div>${note}<div class="feed-disc">${disc}</div></div>`;
}
function tradeDailyPipeHTML(p){
  if(!p) return `<div class="feed-mkt"><div class="feed-mhd">每日關卡</div><div class="muted">尚無今日跑程</div></div>`;
  const st=esc(p.status||"—");
  const stop=p.stoppedAt?` · 停在 ${esc(p.stoppedAt)}`:"";
  const when=p.ended||p.started||"";
  const rows=(p.stages||[]).map(s=>{
    const ok=s.status==="通過";
    const lite=ok?"green":(s.status==="未實作"?"yellow":"red");
    return `<div class="feed-row"><span class="slite ${lite}"></span><span class="feed-src">${esc(s.name)}</span><span class="feed-st">${esc(s.status||"")}</span><span class="feed-why">${esc(s.reason||"")}</span></div>`;
  }).join("");
  return `<div class="feed-mkt"><div class="feed-mhd">每日關卡 ${esc(p.date||"")} <span class="muted">${st}${stop}${when?(" · "+esc(when)+" 台北"):""}</span></div>${rows||`<div class="muted">${esc(p.reason||p.summary||"")}</div>`}</div>`;
}
function floorVizHTML(id){
  if(!D)return"";
  if(id==="trade"){
    const tr=D.trade||{}; const perf=tr.perf||{}; const sm=tr.summary||{};
    const g=perf.liveGate||{};
    if(g.daysElapsed!=null){
      const d=g.daysElapsed, t=g.targetDays||90;
      const lite=g.allMet?"green":(d>=1?"yellow":"red");
      return lightHTML(lite)+`<span class="fv-cap">往實盤 ${d}/${t} 天 · 模擬</span>`;
    }
    if(perf.waitingFirstFill) return lightHTML("yellow")+`<span class="fv-cap">等待開盤成交 · 模擬</span>`;
    if(perf.equityReturnPct!=null){
      const eq=Number(perf.equityReturnPct), bh=perf.benchmark0050ReturnPct;
      const lite=eq>=0?"green":"yellow";
      const bhTxt=bh==null?"":` · vs0050 ${bh>=0?"+":""}${Number(bh).toFixed(1)}%`;
      return lightHTML(lite)+`<span class="fv-cap">${eq>=0?"+":""}${eq.toFixed(1)}%${bhTxt}</span>`;
    }
    const ok=sm.ok||0, total=sm.total||0;
    const lite=total&&ok===total?"green":(ok?"yellow":"red");
    return lightHTML(lite)+`<span class="fv-cap">行情 ${ok}/${total} · 模擬</span>`;
  }
  if(id==="art"){
    const a=D.art||{};
    const n=a.todayCount||0;
    const base=a.baseCount||0;
    const trend=artTrendSVG(a.trend);
    return (trend||"")+`<span class="fv-cap">${n?("今日 "+n+" 張"):("最新批次 "+base+" 張")} · 近 7 日</span>`;
  }
  if(id==="num"){
    const n=D.numbers||{};
    if((n.series||[]).length>=2) return sparkSVG(n.series,"free")+`<span class="fv-cap">免費戰力 · ${esc(n.date||"")}</span>`;
    if((n.stats||[]).length) return `<div class="fv-chips">${n.stats.slice(0,2).map(s=>`<span class="chip">${esc(s.label)} ${esc(s.value)}</span>`).join("")}</div>`;
    return `<div class="fv-empty">今天尚無模擬資料</div>`;
  }
  if(id==="qa"){
    const q=D.qa||{};
    const imp=(q.important||0)+(q.openImportant||0);
    const min=(q.minor||0)+(q.openMinor||0);
    return lightHTML(q.light||"green")+`<span class="fv-cap">重要 ${imp} · 次要 ${min}</span>`;
  }
  if(id==="dev"||id==="eng"){
    const pipe=(D.dev&&D.dev.pipeline)||null;
    return pipeHTML(pipe,true)+`<span class="fv-cap">${esc((pipe&&pipe.version)||(D.game&&D.game.version)||"")}</span>`;
  }
  if(id==="council"){
    const dec=((D.council||{}).decisions)||[];
    if(!dec.length) return `<div class="fv-empty">今天尚無裁決</div>`;
    const top=dec.slice(0,2).map(d=>`<span class="chip ok">${esc(d.item)}</span>`).join("");
    return `<div class="fv-chips">${top}</div><span class="fv-cap">${dec.length} 項決定</span>`;
  }
  if(id==="mz"){
    const prS=memberState("pr"),finS=memberState("fin"); const busy=prS.cat==="work"||finS.cat==="work"||prS.cat==="you"||finS.cat==="you";
    return lightHTML(busy?"green":"yellow")+`<span class="fv-cap">${busy?"公關／財會處理中":"有需要才上班"}</span>`;
  }
  if(id==="lobby"){
    const b=D.backlog||{}; const p=b.total?Math.round(b.done/b.total*100):0;
    return gaugeSVG(p)+`<span class="fv-cap">待辦 ${b.done||0}/${b.total||0}</span>`;
  }
  if(id==="director"){
    const a=usageAlert();
    if(a.level) return `<span class="fv-cap">${esc(a.short||"用量警示")}</span>`;
    return `<span class="fv-cap">用量面板 · 點明細</span>`;
  }
  return "";
}
function driIds(dri){
  const s=String(dri||"");
  const out=[];
  // 依出現順序收集，支援 工程＋監管／工程、智雅／工程/監管
  const rules=[["eng",/工程/],["zhiya",/智雅/],["art",/美術/],["num",/數值/],["qa",/監管/],["weixiang",/偉翔|總監|總裁/],["trade",/交易/],["pr",/公關|沈沐禾/],["fin",/財會|蒲小棠/],["music",/音樂/]];
  // 用分隔符切開再對每段匹配，保留順序
  const parts=s.split(/[＋+、／/,，&與和]+/).map(x=>x.trim()).filter(Boolean);
  const src=parts.length?parts:[s];
  for(const p of src){
    for(const [id,re] of rules){ if(re.test(p) && !out.includes(id)){ out.push(id); break; } }
  }
  if(!out.length){ for(const [id,re] of rules){ if(re.test(s)) out.push(id); } }
  return out;
}
function driId(dri){return driIds(dri)[0]||"";}
function dueStatus(due){
  if(!due) return {lite:"green", text:"—", cls:""};
  const m=/^(\d{1,2}):(\d{2})$/.exec(due);
  if(m){
    const target=+m[1]*60+ +m[2], now=nowMin();
    const diff=target-now;
    if(diff<-30) return {lite:"red", text:due+" 已過", cls:"over"};
    if(diff<0) return {lite:"yellow", text:due+" 剛過", cls:"soon"};
    if(diff<=60) return {lite:"yellow", text:due+" · "+Math.round(diff)+" 分內", cls:"soon"};
    return {lite:"green", text:due, cls:""};
  }
  const d=/^(\d{1,2})\/(\d{1,2})$/.exec(due);
  if(d){
    const tp=tpNow(); const y=tp.getUTCFullYear();
    const base=Date.UTC(y,tp.getUTCMonth(),tp.getUTCDate(),16,0);
    const dueMs=[y-1,y,y+1].map(yy=>Date.UTC(yy,+d[1]-1,+d[2],16,0))
      .filter(ms=>new Date(ms).getUTCMonth()===+d[1]-1)
      .sort((a,b)=>Math.abs(a-base)-Math.abs(b-base))[0]; // 約台北日終，取最近的跨年日期
    const left=dueMs-Date.now();
    if(left<-864e5) return {lite:"red", text:due+" 已過", cls:"over"};
    if(left<864e5) return {lite:"yellow", text:due+" · 今天", cls:"soon"};
    return {lite:"green", text:due, cls:""};
  }
  return {lite:"green", text:due, cls:""};
}

/* ---- 人性化：白話摘要／關鍵卡／收合列表／桌上決定標示 ---- */
function emptySoon(what, when){
  return `<div class="empty-soon"><b>${esc(what||"這裡還沒有內容")}</b><span class="muted">${esc(when||"有資料時會出現在這裡")}</span></div>`;
}
function floorBriefHTML(text){
  if(!text) return "";
  return `<div class="floor-brief">${esc(text)}</div>`;
}
function keyCardsHTML(cards){
  if(!cards||!cards.length) return "";
  return `<div class="key-cards">${cards.map(c=>{
    const note=c.note?`<em>${esc(c.note)}</em>`:"";
    return `<div class="kc"><b>${esc(String(c.v==null?"—":c.v))}</b><span>${esc(c.l||"")}</span>${note}</div>`;
  }).join("")}</div>`;
}
function listTopHTML(items, n, renderOne, moreLabel){
  const arr=items||[];
  if(!arr.length) return "";
  const top=arr.slice(0, n||3);
  const rest=arr.slice(n||3);
  let h=top.map(renderOne).join("");
  if(rest.length){
    const id="more-"+Math.random().toString(36).slice(2,8);
    h+=`<details class="list-more"><summary>${esc(moreLabel||("看全部（+"+rest.length+"）"))}</summary><div>${rest.map(renderOne).join("")}</div></details>`;
  }
  return h;
}
function detailFoldHTML(summary, bodyHtml){
  if(!bodyHtml) return "";
  return `<details class="detail-fold"><summary>${esc(summary||"詳細")}</summary><div class="detail-body">${bodyHtml}</div></details>`;
}
function plainDecisionSentence(d){
  if(!d) return "";
  const tag=String(d.tag||d.verdict||"決定");
  const item=String(d.item||"");
  const who=String(d.dri||"未指派");
  const due=String(d.due||"期限未定");
  let head;
  if(tag==="採納"||tag==="縮小後採納") head=`${tag}了「${item}」`;
  else if(/不採納|拒絕|淘汰/.test(tag)) head=`${tag}「${item}」`;
  else head=`${tag}：${item}`;
  return `${head}。負責：${who}。期限：${due}`;
}
function decisionsList(){
  const c=(D&&D.council)||{};
  const at=c.at||"";
  // 「今日」只顯示當天會議裁決；資料停在舊日時回空陣列（舊的見 historyDecisions）
  if(at && at.slice(0,10)!==todayStr()) return [];
  return c.decisions||[];
}
function historyDecisions(){
  const c=(D&&D.council)||{};
  const at=c.at||"";
  if(!at || at.slice(0,10)===todayStr()) return [];
  return c.decisions||[];
}
function shortDecisionTitle(d, max){
  const n=max||18;
  let t=String((d&&d.item)||"").replace(/^\s+/,"");
  // 去掉過長前綴空白；超過字數加省略
  if(t.length<=n) return t;
  return t.slice(0,n-1)+"…";
}
function todayHighlights(max){
  const n=max||4;
  const parts=[];
  for(const d of decisionsList()){
    const t=shortDecisionTitle(d,14);
    if(t && !parts.includes(t)) parts.push(t);
    if(parts.length>=n) break;
  }
  if(!parts.length){
    const day=todayStr();
    for(const e of ((D&&D.feed)||[])){
      if(String(e.at||"").slice(0,10)!==day) continue;
      let t=String(e.text||"").replace(/^[^：:]{1,12}[：:]\s*/,"").trim();
      if(!t) continue;
      if(t.length>18) t=t.slice(0,17)+"…";
      if(!parts.includes(t)) parts.push(t);
      if(parts.length>=n) break;
    }
  }
  if(!parts.length){
    const v=(D&&D.game&&D.game.version)||"";
    return v?("目前版本 "+v):"今天還沒有亮點";
  }
  return parts.join(" · ");
}
function playEntranceHTML(opts){
  const g=(D&&D.game)||{};
  const hi=todayHighlights(4);
  // opts.btn===false：1F 主圖已有 lobby-sign「進入遊戲」，卡片不再重複
  const btn=(opts&&opts.btn===false)?"":`<a class="btn" target="_blank" rel="noopener" href="${esc(g.url||"#")}">玩 ${esc(g.name||"RO Survivors")}</a>`;
  return `<div class="play"><div class="ver">目前版本 <b>${esc(g.version||"—")}</b><div class="today-hi"><span class="today-hi-k">今日亮點</span> ${esc(hi)}</div></div>${btn}</div>`;
}
function decisionsByFloor(){
  // floorId -> [{d, mids}]
  const out={};
  for(const d of decisionsList()){
    const mids=driIds(d.dri);
    const floors=new Set();
    if(!mids.length) floors.add("council");
    for(const mid of mids){
      if(mid==="trade") floors.add("trade");
      else if(SPOT[mid]) floors.add(SPOT[mid].f);
      else floors.add("council");
    }
    // 一律也掛一份在 8F 會議室外觀提示
    floors.add("council");
    for(const f of floors){
      (out[f]=out[f]||[]).push({d, mids});
    }
  }
  return out;
}
function renderDeskSigns(){
  document.querySelectorAll(".desk-sign").forEach(e=>e.remove());
  if(!D) return;
  const by=decisionsByFloor();
  for(const [fid, rows] of Object.entries(by)){
    const F=floorsEl[fid]; if(!F||!F.room||F.noScene||fid==="trade") continue;
    // 每層最多 2 則桌上標示，其餘點明細看
    const show=rows.slice(0,2);
    if(!show.length) continue;
    const wrap=document.createElement("div");
    wrap.className="desk-sign";
    wrap.setAttribute("aria-label","今日決定標示");
    wrap.innerHTML=show.map(({d,mids})=>{
      const av=mids.filter(id=>id!=="council"&&NAMES[id]).slice(0,2)
        .map(id=>`<img class="ds-av" src="${avatarURL(id)}" alt="" width="18" height="18">`).join("");
      let due=String(d.due||"").trim();
      // 桌上標籤空間小：期限超過 12 字就截
      if([...due].length>10) due=[...due].slice(0,9).join("")+"…";
      const dueBit=due?`<span class="ds-due">${esc(due)}</span>`:"";
      return `<button type="button" class="ds-item" data-goto-council="1"><span class="ds-avs">${av}</span><span class="ds-txt">${esc(shortDecisionTitle(d,12))}</span>${dueBit}</button>`;
    }).join("");
    if(rows.length>2){
      wrap.innerHTML+=`<button type="button" class="ds-more" data-goto-council="1">還有 ${rows.length-2} 項 · 看 8F</button>`;
    }
    wrap.querySelectorAll("[data-goto-council]").forEach(btn=>{
      btn.addEventListener("click",e=>{e.stopPropagation(); setView("room","council"); openFloor("council");});
    });
    F.room.appendChild(wrap);
  }
}

function decisionBoardHTML(){
  const dec=decisionsList();
  const hist=typeof historyDecisions==="function"?historyDecisions():[];
  if(!dec.length && hist.length){
    const at=((D&&D.council)||{}).at||"";
    return emptySoon("今天還沒有已裁決的決定","會議資料停在 "+(at.slice(0,10)||"較早日期")+"，待網站更新後會顯示今日裁決")
      +`<details class="list-more"><summary>歷史決定（${esc(at.slice(0,10)||"舊")} · ${hist.length} 項）</summary><div class="dboard dboard-hist">${hist.map((d,i)=>decisionRowHTML(d,false)).join("")}</div></details>`;
  }
  if(!dec.length) return emptySoon("今天還沒有已裁決的決定","會議結束後會出現在這裡");
  return `<div class="dboard">${dec.map((d,i)=>decisionRowHTML(d, i<3)).join("")}</div>`;
}
function decisionDetailBody(d){
  const who=String((d&&d.dri)||"").trim()||"未指定";
  const due=String((d&&d.due)||"期限未定").trim()||"期限未定";
  return `負責：${who}。期限：${due}`;
}
function decisionRowHTML(d, open){
  const ids=driIds(d.dri); const st=dueStatus(d.due);
  const av=ids.length
    ?`<div class="davs">${ids.map(id=>`<img class="dav" src="${avatarURL(id)}" alt="" width="28" height="28">`).join("")}</div>`
    :`<div class="davs"><div class="dav"></div></div>`;
  const title=shortDecisionTitle(d,18);
  const dueTxt=st.text||"—";
  const body=esc(decisionDetailBody(d));
  const openAttr=open?" open":"";
  return `<details class="drow"${openAttr}><summary class="dcard dcard-compact">${av}<span class="dtitle">${esc(title)}</span><span class="ddue-tag ${st.cls}">${esc(dueTxt)}</span></summary><div class="drow-body">${body}</div></details>`;
}

/* ---- 7F 交易室：投資先生風格分頁（原創版面，無元大商標／色票複製） ---- */
const TRADE_TABS = [
  {id:"home", label:"首頁"},
  {id:"watch", label:"自選"},
  {id:"strat", label:"策略"},
  {id:"book", label:"庫存"},
  {id:"log", label:"練習"},
];
/** #245：公開站不放個股名稱表。 */
const NAME_FALLBACK = {};
function universeToday(){
  const p=(D&&D.trade&&D.trade.perf)||{};
  return p.universeToday || {};
}
function dynamicWatchTW(){
  const u=universeToday();
  const top=(u.twTop||[]).map(r=>{ const code=String(r.code||""); let name=r.name||NAME_FALLBACK[code]||""; if(!name||name===code) name=symName(code)||"(名稱缺)"; return {code, name, reason:r.reason||""}; }).filter(x=>x.code);
  if(top.length) return top;
  // 後備：報價 watchlist 鍵
  const w=((p)=>((p.quotes||{}).watchlist||{}))((D&&D.trade&&D.trade.perf)||{});
  return Object.keys(w).filter(k=>/^\d/.test(k)).slice(0,12).map(c=>({code:c, name:(w[c]&&w[c].name)||NAME_FALLBACK[c]||c, reason:""}));
}
function dynamicWatchCrypto(){
  const u=universeToday();
  const top=(u.cryptoTop||[]).map(r=>({code:String(r.code||""), name:r.name||NAME_FALLBACK[r.code]||String(r.code||""), reason:r.reason||""})).filter(x=>x.code);
  if(top.length) return top;
  const w=((p)=>((p.quotes||{}).watchlist||{}))((D&&D.trade&&D.trade.perf)||{});
  return Object.keys(w).filter(k=>!/^\d/.test(k)).slice(0,12).map(c=>({code:c, name:(w[c]&&w[c].name)||NAME_FALLBACK[c]||c, reason:""}));
}


function taipeiDateStr(){
  return new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Taipei"});
}
function lastTwSessionDate(){
  const fmt=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Taipei",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false,weekday:"short"});
  const parts=fmt.formatToParts(new Date());
  const get=ty=>(parts.find(p=>p.type===ty)||{}).value;
  const y=get("year"), m=get("month"), d=get("day");
  const hour=Number(get("hour")), minute=Number(get("minute"));
  const wd=get("weekday");
  let iso=`${y}-${m}-${d}`;
  const afterClose=hour>13||(hour===13&&minute>=30);
  const weekend=wd==="Sat"||wd==="Sun";
  function shiftBack(isoDay){
    const dt=new Date(isoDay+"T12:00:00+08:00");
    dt.setTime(dt.getTime()-86400000);
    return dt.toLocaleDateString("en-CA",{timeZone:"Asia/Taipei"});
  }
  function weekdayOf(isoDay){
    return new Date(isoDay+"T12:00:00+08:00").toLocaleDateString("en-US",{timeZone:"Asia/Taipei",weekday:"short"});
  }
  if(weekend||!afterClose) iso=shiftBack(iso);
  while(weekdayOf(iso)==="Sat"||weekdayOf(iso)==="Sun") iso=shiftBack(iso);
  return iso;
}
function quoteDay(q){
  const raw=q&&(q.dataTime||q.asOf||q.asof)||"";
  const day=String(raw).slice(0,10);
  return /^\d{4}-\d{2}-\d{2}$/.test(day)?day:"";
}
function quoteIsTw(code){
  const c=String(code||"");
  return c==="TAIEX"||c==="0050"||/^\d/.test(c)||c.endsWith("L");
}
function quoteIsStale(q, code){
  if(!q||q.close==null) return false;
  const day=quoteDay(q);
  const bench=quoteIsTw(code)?lastTwSessionDate():taipeiDateStr();
  if((q.notToday===true)||(q.label==="非今日")) return !day||day<bench||day<taipeiDateStr()||day<bench;
  if(!day) return true;
  return day<bench;
}
function quoteStamp(q, code){
  if(!q||q.close==null||q.missing) return "缺";
  const day=quoteDay(q);
  const md=day?day.slice(5).replace("-","/"):"";
  if(quoteIsStale(q,code)) return (md?md+" 收盤 · ":"")+"非今日";
  if(quoteIsTw(code)) return md?md+" 收盤":"";
  const raw=String(q.dataTime||q.asOf||"");
  const hm=(raw.match(/(\d{2}:\d{2})/)||[])[1]||"";
  return (md+(hm?" "+hm:"")).trim() || "缺";
}
function quoteTimeLabel(q, code){
  return quoteStamp(q, code);
}
function tblkHTML(opts){
  opts=opts||{};
  const name=opts.name||"";
  let value=opts.value;
  const missing=!!opts.missing || value==null || value==="" || value==="缺" || value==="—";
  if(missing) value="缺";
  else value=String(value);
  const stale=!!opts.stale;
  let tone=opts.tone||"";
  if(!tone){
    if(missing||stale) tone="yellow";
    else if(opts.num!=null && !Number.isNaN(Number(opts.num))){
      const n=Number(opts.num);
      tone=n<0?"red":"green";
    }else tone="green";
  }
  const tagTxt=stale?"非今日":"";
  const tag=tagTxt?`<span class="t-stale">${esc(tagTxt)}</span> `:"";
  const footCls=opts.why?"dw":"di";
  const lite=opts.lite?`<span class="slite ${esc(opts.lite)}"></span>`:"";
  return `<div class="dblk tblk tone-${esc(tone)}"${opts.attrs||""}>
    <span class="dtop"><span class="dn">${lite}${esc(name)}</span><span class="dv">${esc(value)}</span></span>
    <span class="${footCls}">${tag}${opts.footHtml||esc(opts.foot||"")}</span>
  </div>`;
}
function clampLine(s, n){
  const t=String(s||"").replace(/\s+/g," ").trim();
  if(!t) return "";
  if(t.length<=n) return t;
  return t.slice(0,n).replace(/[，、。；;：:\s]+$/,"")+"…";
}


function quotesMap(){
  const p=(D&&D.trade&&D.trade.perf)||{};
  const q=p.quotes;
  if(!q) return {};
  if(Array.isArray(q)){
    const m={};
    q.forEach(it=>{ const c=(it.code||it.symbol||""); if(c) m[c]=it; });
    return m;
  }
  return q;
}
function twNamesMap(){
  const p=(D&&D.trade&&D.trade.perf)||{};
  return p.twNames || {};
}
function symName(code){
  const q=quotesMap()[code];
  if(q&&q.name && q.name!==code) return q.name;
  const tn=twNamesMap()[code];
  if(tn && tn!==code) return tn;
  if(NAME_FALLBACK[code]) return NAME_FALLBACK[code];
  const u=universeToday();
  const hit=(u.twTop||[]).concat(u.cryptoTop||[]).find(x=>String(x.code)===String(code));
  if(hit&&hit.name && hit.name!==code) return hit.name;
  const pick=(u.strategyPicks||[]).find(x=>String(x.code)===String(code));
  if(pick&&pick.name && pick.name!==code) return pick.name;
  if(code==="TAIEX") return "加權指數";
  if(code==="0050") return "0050";
  // 台股代號缺名
  if(/^\d{4}/.test(String(code||"")) || String(code||"").endsWith("L")) return "(名稱缺)";
  return "";
}
function symLabel(code){
  const n=symName(code);
  if(!code) return "—";
  if(code==="TAIEX") return n||"加權指數";
  // 中文名在前、代號次要；幣圈若無中文名則只顯示代號
  if(n) return `${n} ${code}`;
  return `${code}`;
}
function quoteOf(code){
  return quotesMap()[code]||null;
}
function fmtPrice(v, code){
  if(v==null || v==="" || Number.isNaN(Number(v))) return "—";
  const n=Number(v);
  if(code==="XRP") return n.toFixed(4);
  if(code==="BTC"||code==="ETH") return n.toLocaleString("en-US",{maximumFractionDigits:2});
  if(code==="TAIEX") return n.toLocaleString("en-US",{maximumFractionDigits:2});
  if(n>=1000) return n.toLocaleString("en-US",{maximumFractionDigits:1});
  return n.toFixed(2);
}
/** 在文字中把已知代號補上中文名（避免重複加） */
function withSymNames(text){
  let s=String(text||"");
  const fromMap=Object.keys(twNamesMap()||{});
  const codes=[...new Set(fromMap.concat(["0050"]))];
  // 長代號先替換，避免部分重疊
  codes.sort((a,b)=>String(b).length-String(a).length);
  codes.forEach(code=>{
    const n=symName(code);
    if(!n || n===code) return;
    const lab=`${n} ${code}`;
    if(s.indexOf(lab)>=0) return;
    const re=new RegExp(code.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"g");
    s=s.replace(re, lab);
  });
  return s;
}

let tradeTab = "home";
let stratExpand = "";

function fmtDash(v, digits){
  if(v==null || v==="" || Number.isNaN(Number(v))) return "—";
  const n = Number(v);
  if(digits==null) return String(n);
  return n.toFixed(digits);
}
function fmtChg(v){
  if(v==null || v==="" || Number.isNaN(Number(v))) return "—";
  const n = Number(v);
  const s = (n>0?"+":"") + n.toFixed(2) + "%";
  return s;
}
function wxSVG(kind){
  // 晴／陰／雨 — 簡易 SVG，非 emoji
  if(kind==="晴") return `<svg class="wx" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="#C9A227"/><g stroke="#C9A227" stroke-width="1.6" stroke-linecap="round"><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M5.2 18.8l1.6-1.6"/></g></svg>`;
  if(kind==="雨") return `<svg class="wx" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14a5 5 0 019.6-1.8A3.8 3.8 0 1117 18H8.2A3.2 3.2 0 017 14z" fill="#6a7a90" stroke="#9aa8b8" stroke-width="1"/><g stroke="#5ab0ff" stroke-width="1.6" stroke-linecap="round"><path d="M9 19.5v2.2M12 19.2v2.5M15 19.5v2.2"/></g></svg>`;
  return `<svg class="wx" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 15a5 5 0 019.7-1.7A3.8 3.8 0 1117 19H8.2A3.2 3.2 0 017 15z" fill="#7a8796" stroke="#a8b4c0" stroke-width="1"/><circle cx="9.5" cy="11" r="3.2" fill="#8a96a4" opacity=".85"/></svg>`;
}
function weatherFor(code){
  const p=(D&&D.trade&&D.trade.perf)||{};
  const regime=p.regime||{};
  if(code==="0050" || code==="0050.TW"){
    if(regime.vsSma200==="above") return {wx:"晴", view:"看多", label:"看多", note:"站上 200 日均線，核心策略可抱"};
    if(regime.vsSma200==="below") return {wx:"雨", view:"看空", label:"看空", note:"跌破 200 日均線，核心策略空手"};
    return {wx:"陰", view:"觀望", label:"觀望", note:"目前沒有策略建議進場"};
  }
  const list=p.strategyList||[];
  const hit=list.find(s=>s.status==="執行中" && ((s.name||"").includes(code) || (s.displayName||"").includes(code) || (s.reason||"").includes(code)));
  if(hit) return {wx:"晴", view:"看多", label:"看多", note:stratDisplayName(hit)};
  const obs=list.find(s=>(s.status==="觀察"||s.statusLabel==="觀察中") && ((s.name||"").includes(code) || (s.reason||"").includes(code)));
  if(obs) return {wx:"陰", view:"觀望", label:"觀望", note:stratDisplayName(obs)};
  return {wx:"陰", view:"觀望", label:"觀望", note:"目前沒有策略建議進場"};
}
function groupAsOf(items){
  let asOf="", src="", cached=false;
  (items||[]).forEach(it=>{
    const q=quoteOf(it.code);
    if(q&&q.asOf&&!asOf) asOf=q.asOf;
    if(q&&q.source&&!src) src=q.source;
    if(q&&q.cached) cached=true;
  });
  return {asOf, src, cached};
}
function indexStripHTML(){
  const items=[
    {code:"TAIEX", name:"加權指數"},
    {code:"0050", name:symLabel("0050")},
    {code:"BTC", name:symLabel("BTC")},
    {code:"ETH", name:symLabel("ETH")},
  ];
  return `<div class="twall twall-idx" role="list">${items.map(it=>{
    const q=quoteOf(it.code);
    const close=q&&q.close!=null?q.close:null;
    const missing=close==null || !!(q&&q.missing);
    const stale=!missing && quoteIsStale(q, it.code);
    const chg=q&&q.changePct!=null?q.changePct:null;
    const name=it.code==="TAIEX"?"加權指數":symLabel(it.code);
    const foot=missing?"缺":((chg!=null?fmtChg(chg)+" · ":"")+quoteStamp(q,it.code));
    return tblkHTML({name, value: missing?"缺":fmtPrice(close,it.code), num:chg, missing, stale, foot, showMiss:true, attrs:` role="listitem"`});
  }).join("")}</div>
  <div class="idx-meta di">缺值為「缺」，不沿用舊價</div>`;
}
function stripEnglishIds(s){
  return String(s||"").replace(/\b[A-Z][A-Z0-9_]{3,}\b/g,"").replace(/[／/]\s*[／/]/g,"／").replace(/\s{2,}/g," ").replace(/^[／/\s；;，,：:]+|[／/\s；;，,：:]+$/g,"").trim();
}
function jargonToPlain(s){
  let t=String(s||"");
  const pairs=[["SCREEN3_REFINE","三層掃描"],["SCREEN3_PIT","三層掃描"],["SCREEN3","三層掃描"],["FALLBACK 0050+S1","退回方案（對照 0050）"],["FALLBACK 0050","退回方案（對照 0050）"],["FALLBACK","退回"],["VOL_BREAKOUT_GAP","量增突破＋跳空"],["CHIPREV","籌碼反轉"],["OHLV","價量資料"],["FAIL","沒贏過"],["WEAK","偏弱"],["FRAGILE","不穩"],["OOS","新資料驗證"],["PIT","當時可知資料"],["套筒","部位"]];
  pairs.forEach(([a,b])=>{ t=t.split(a).join(b); });
  return stripEnglishIds(t);
}
function focusCardsHTML(){
  const p=(D&&D.trade&&D.trade.perf)||{};
  const log=(p.dailyLog||[]).find(d=>d && !d.empty) || (p.dailyLog||[])[0];
  const rawLine=log?((log.tw&&log.tw[0])||(log.crypto&&log.crypto[0])||""):"";
  let headline=p.todayFocus||p.focusTw||(log&&(log.focusTw||(log.plainTw&&log.plainTw[0])||(log.plainCrypto&&log.plainCrypto[0])))||"";
  if(!headline && rawLine) headline=jargonToPlain(rawLine);
  if(!headline) headline=p.status||"今日尚無訓練紀錄";
  headline=jargonToPlain(headline);
  if(log&&log.date&&headline&&!headline.startsWith(log.date)) headline=log.date+" · "+headline;
  const sm=(D.trade&&D.trade.summary)||{};
  const pipe=((D.trade||{}).dailyPipeline)||null;
  const feedTxt = (sm.total!=null)?(`行情中心 ${sm.ok||0}/${sm.total} 啟用`):(pipe?`每日關卡 ${pipe.status||"—"}`:"尚無行情中心狀態");
  const g=p.liveGate||{};
  const gateTxt = g.daysElapsed!=null?`往實盤 ${g.daysElapsed}/${g.targetDays||90} 天`:"往實盤進度 —";
  const expandBtn = `<button type="button" class="focus-more" data-focus-expand="1" aria-expanded="false">展開</button>`;
  const rawBit = rawLine && rawLine !== headline ? `<div class="focus-raw-inline muted" hidden>${esc(rawLine)}</div>` : "";
  return `<div class="focus-grid">
    <div class="focus-card" data-focus-card="1"><div class="focus-k">今日焦點</div><div class="focus-v">${esc(headline)}</div>${rawBit}${expandBtn}</div>
    <div class="focus-card"><div class="focus-k">行情連線</div><div class="focus-v">${esc(feedTxt)}</div><div class="muted" style="margin-top:4px;font-size:11px">${esc(gateTxt)} · 紙上模擬</div></div>
  </div>`;
}
function watchSignalTag(it){
  const code=String((it&&it.code)||"");
  const u=universeToday();
  const pick=(u.strategyPicks||[]).find(p=>String(p.code||"")===code);
  if(pick){
    const lab=pick.status||pick.strategy||"訊號";
    return `<span class="br-tag">${esc(String(lab).slice(0,8))}</span>`;
  }
  const perf=(D&&D.trade&&D.trade.perf)||{};
  const held=(perf.positions||[]).some(x=>normTradeSym(x.symbol)===normTradeSym(code));
  if(held) return `<span class="br-tag">持倉</span>`;
  const pend=(perf.trades||[]).some(x=>x&&x.planned&&normTradeSym(x.symbol)===normTradeSym(code));
  if(pend) return `<span class="br-tag">掛單</span>`;
  return "";
}
function watchRowHTML(it){
  const q=quoteOf(it.code);
  const close=q&&q.close!=null?q.close:null;
  const chg=q&&q.changePct!=null?q.changePct:null;
  const tone=brokerToneClass(chg, chg==null);
  const name=symName(it.code)||it.name||it.code;
  const stale=close==null || !!(q&&(q.notToday||q.label==="非今日"));
  const tag=watchSignalTag(it);
  return `<button type="button" class="br-pos wl-tap" data-sym="${esc(it.code)}">
    <div class="br-pos-l"><div class="br-pos-name">${esc(name)}${tag}</div><div class="br-pos-code">${esc(it.code)}</div></div>
    <div class="br-pos-r"><div class="br-pos-px">${esc(fmtPrice(close, it.code))}</div><div class="br-pos-pct ${tone}">${esc(fmtChg(chg))}</div>${stale?`<div class="br-pos-mark">非今日</div>`:""}</div>
  </button>`;
}
function watchHTML(){
  const twList=dynamicWatchTW();
  const crList=dynamicWatchCrypto();
  const twMeta=groupAsOf(twList.concat([{code:"0050"}]));
  const crMeta=groupAsOf(crList);
  const perf=(D&&D.trade&&D.trade.perf)||{};
  const u=universeToday();
  const sleeves=(perf.sleeves||[]).filter(s=>s&&s.name);
  const active=sleeves.filter(s=>/執行|等待|掛單/.test(String(s.status||"")));
  const sleeveTxt=active.length?active.map(s=>s.name).join("、"):(sleeves[0]?sleeves[0].name:"");
  const rules=u.rulesSummary||"每日動態篩選（ADV20／上市天數／排除處置與變更交易；幣圈 OKX USDT 現貨）";
  const counts=`台股通過 ${u.twCount!=null?u.twCount:"—"} 檔 · 幣圈通過 ${u.cryptoCount!=null?u.cryptoCount:"—"} 檔（有日K ${u.cryptoWithPriceCount!=null?u.cryptoWithPriceCount:"—"}）`;
  const asofU=u.asof?`宇宙日 ${u.asof}`:"宇宙日 —";
  const asOfTw=twMeta.asOf?`資料時間 ${twMeta.asOf} 台北${twMeta.cached?" · 快取":""}`:"資料時間 —";
  const asOfCr=crMeta.asOf?`資料時間 ${crMeta.asOf} 台北${crMeta.cached?" · 快取":""}`:"資料時間 —";
  const explain=sleeveTxt
    ?(`候選來自每日動態宇宙（非寫死名單）。目前配置看 ${sleeveTxt}；0050 只作對照基準。`)
    :(`候選來自每日動態宇宙（非寫死名單）。目前沒有執行中的進場策略；0050 只作對照基準。`);
  const excl=(u.twExcludedDisposalOrAltered!=null)
    ?(`今日排除處置／變更交易 ${u.twExcludedDisposalOrAltered} 檔`+((u.twExcludedSample&&u.twExcludedSample.length)?`：${u.twExcludedSample.slice(0,8).map(x=>{ const code=typeof x==="string"?x:(x.code||""); const name=(typeof x==="object"&&x.name&&x.name!==code)?x.name:symName(code); return (name?name+" ":"")+code; }).join("、")}`:""))
    :"";
  const fil=posMktFilter==="crypto"||posMktFilter==="tw"?posMktFilter:"tw";
  posMktFilter=fil;
  const list=fil==="crypto"?crList:twList;
  const asOf=fil==="crypto"?asOfCr:asOfTw;
  const empty=fil==="crypto"?"尚無幣圈宇宙檔":"尚無台股宇宙檔";
  const segs=`<div class="br-seg" role="tablist" aria-label="自選市場">
    <button type="button" role="tab" data-br-mkt="tw" class="${fil==="tw"?"on":""}" aria-selected="${fil==="tw"?"true":"false"}">台股<span class="br-seg-n">${twList.length}</span></button>
    <button type="button" role="tab" data-br-mkt="crypto" class="${fil==="crypto"?"on":""}" aria-selected="${fil==="crypto"?"true":"false"}">幣圈<span class="br-seg-n">${crList.length}</span></button>
  </div>`;
  return `<div class="wl-panel br-watch">
    ${segs}
    <details class="br-more wl-explain"><summary>篩選規則</summary>
      <div class="br-acc-body">${esc(explain)}<br>${esc(asofU)} · ${esc(counts)}<br>${esc(rules)}${excl?`<br>${esc(excl)}`:""}<br>${esc(asOf)}</div>
    </details>
    <div class="br-list">${list.length?list.map(watchRowHTML).join(""):`<div class="br-empty">${empty}</div>`}</div>
    <div class="br-disc">報價缺值顯示 —，不捏造。有訊號或持倉才標小標籤。點進可看日 K。模擬結果，非投資建議。</div>
  </div>`;
}
function sleevesDonutHTML(sleeves){
  const arr=(sleeves||[]).filter(s=>s && s.targetPct!=null);
  if(!arr.length) return `<div class="muted">尚無配置資料</div>`;
  const colors=["#C9A227","#5ab0ff","#3FD8A0","#ff9a3c"];
  const r=36, c=2*Math.PI*r;
  let off=0;
  const arcs=arr.map((s,i)=>{
    const pct=Math.max(0,Math.min(100,Number(s.targetPct)||0));
    const len=c*pct/100;
    const stroke=colors[i%colors.length];
    const el=`<circle cx="50" cy="50" r="${r}" fill="none" stroke="${stroke}" stroke-width="10" stroke-dasharray="${len} ${c-len}" stroke-dashoffset="${-off}" transform="rotate(-90 50 50)"/>`;
    off += len;
    return el;
  }).join("");
  const legend=arr.map((s,i)=>`<div class="donut-leg"><i style="background:${colors[i%colors.length]}"></i>${esc(s.name||"")} ${esc(String(s.targetPct))}%</div>`).join("");
  return `<div class="donut-wrap"><svg class="donut" viewBox="0 0 100 100" aria-hidden="true">${arcs}<circle cx="50" cy="50" r="26" fill="#0c141e"/><text x="50" y="52" text-anchor="middle" fill="#e8eef6" font-size="11" font-weight="700">配置</text></svg><div class="donut-legs">${legend}</div></div>`;
}

function strategyBookRows(){
  const p=(D&&D.trade&&D.trade.perf)||{};
  const book=p.strategyBook;
  let rows;
  if(book&&Array.isArray(book.all)&&book.all.length) rows=book.all.slice();
  else {
    // fallback: sleeves + virtual benches
    rows=(p.sleeves||[]).map(s=>({
      id:s.id||s.name, name:s.name, status:s.status, allocPct:s.targetPct, navPct:s.navPct,
      market:s.market==="tw"||s.market==="台股"?"台股":(s.market==="crypto"||s.market==="幣圈"?"幣圈":(s.market||"")),
      bench:false
    }));
    (p.benchmarksVirtual||[]).forEach(b=>{
      const lab=b.id==="BENCH_0050"?"對照：0050":(b.id==="BENCH_BTC"?"對照：BTC":(b.symbol||b.id||"對照線"));
      const st=b.id==="BENCH_BTC"?benchStartText(b.start):"";
      rows.push({id:b.id, name:st?lab+" "+st:lab, status:"對照線", allocPct:0, navPct:b.returnPct, market:"", bench:true, note:b.note, symbol:b.symbol, start:b.start});
    });
  }
  const starts={};
  (p.benchmarksVirtual||[]).forEach(b=>{ if(b&&b.id&&b.start) starts[b.id]=b.start; });
  return rows.map(r=>{
    if(!r||r.start) return r;
    const start=starts[r.id]||"";
    return start?Object.assign({},r,{start}):r;
  });
}
function bookCardHTML(r){
  const bench=!!r.bench || r.status==="對照線";
  const name=(function(){
    if(!bench) return r.name||"—";
    const base=r.id==="BENCH_0050"||/0050/.test(String(r.symbol||r.name||""))?"對照：0050":(/BTC/.test(String(r.symbol||r.name||r.id||""))?"對照：BTC":(r.name||"對照線"));
    const st=/BTC/.test(base)?benchStartText(r.start):"";
    return st?(base+" "+st):base;
  })();
  const status=bench?"對照線（不占資金）":(r.status||"—");
  const alloc=bench?"—":(r.allocPct!=null?`${r.allocPct}%`:"—");
  const nav=r.navPct==null?"—":fmtPct(r.navPct);
  const mkt=r.market&&!bench?`<span class="chip">${esc(r.market)}</span>`:"";
  const cls=bench?"bench":stratStatusCls(r.status);
  return `<div class="sbook-card${bench?" is-bench":""}">
    <div class="sbook-hd"><span class="sbook-name">${esc(name)}</span><span class="chip ${cls}">${esc(status)}</span></div>
    <div class="sbook-grid">
      <div><span class="sbook-k">分到資金</span><span class="sbook-v">${esc(alloc)}</span></div>
      <div><span class="sbook-k">淨值</span><span class="sbook-v">${esc(nav)}</span></div>
      <div><span class="sbook-k">${bench?"對照線":"市場"}</span><span class="sbook-v">${bench?"不占資金":esc(r.market||"—")}</span></div>
    </div>
    ${mkt}
  </div>`;
}
function strategyBookHTML(){
  const p=(D&&D.trade&&D.trade.perf)||{};
  const rows=strategyBookRows();
  const disc=esc((p.strategyBook&&p.strategyBook.disclaimer)||p.disclaimer||"模擬結果，非投資建議");
  const note=(p.strategyBook&&p.strategyBook.note)?`<div class="muted sbook-note">${esc(jargonToPlain(p.strategyBook.note))}</div>`:"";
  if(!rows.length) return `<div class="muted">尚無策略簿</div><div class="feed-disc">${disc}</div>`;
  const tw=rows.filter(r=>!r.bench && (r.market==="台股"||r.market==="tw"));
  const cr=rows.filter(r=>!r.bench && (r.market==="幣圈"||r.market==="crypto"));
  const cash=rows.filter(r=>!r.bench && /^CASH_/.test(String(r.id||"")));
  const other=rows.filter(r=>!r.bench && !tw.includes(r) && !cr.includes(r) && !cash.includes(r));
  const benches=rows.filter(r=>r.bench);
  const sec=(title,list)=>list.length?`<div class="sbook-sec"><div class="feed-mhd">${esc(title)}</div><div class="sbook-grid-cards">${list.map(bookCardHTML).join("")}</div></div>`:"";
  return `${note}
    ${sec("台股策略", tw.concat(other.filter(r=>r.market==="台股")))}
    ${sec("幣圈策略", cr)}
    ${sec("現金保留", cash)}
    ${sec("對照線（不占資金）", benches)}
    ${sec("其他", other.filter(r=>r.market!=="台股"&&r.market!=="幣圈"))}
    <div class="feed-disc">${disc}</div>`;
}


/* ---- 模擬庫存（券商庫存風；幣圈 OKX 公開 REST 約 10 秒；台股瀏覽器多半過不了 CORS） ---- */
const INV_OKX_MAP = {};
let __invLiveTimer = null;
let __invLiveMarks = {}; // symbol -> {mark, quoteTime, live, source}
let __invTwLiveTried = false;
let __invTwLiveOk = false;

function invStopLive(){
  if(__invLiveTimer){ clearInterval(__invLiveTimer); __invLiveTimer=null; }
}
function invOkxInst(sym){
  const s=String(sym||"").toUpperCase();
  if(INV_OKX_MAP[s]) return INV_OKX_MAP[s];
  if(s.endsWith("-USD")) return s.replace(/-USD$/,"-USDT");
  if(s.endsWith("-USDT")) return s;
  return null;
}
function invFmtPx(v, sym){
  if(v==null || v==="" || Number.isNaN(Number(v))) return "缺";
  const n=Number(v);
  const s=String(sym||"").toUpperCase();
  if(s.includes("BTC")) return n.toLocaleString("en-US",{maximumFractionDigits:2});
  if(s.includes("ETH")||s.includes("SOL")) return n.toLocaleString("en-US",{maximumFractionDigits:2});
  if(n>=1000) return n.toLocaleString("en-US",{maximumFractionDigits:2});
  return n.toFixed(2);
}
function invFmtPct(v){
  if(v==null || v==="" || Number.isNaN(Number(v))) return "缺";
  const n=Number(v);
  return (n>0?"+":"")+n.toFixed(2)+"%";
}
function invPctTone(v){
  if(v==null || Number.isNaN(Number(v))) return "";
  const n=Number(v);
  if(n>0) return "up";
  if(n<0) return "dn";
  return "";
}
function invDistStop(mark, stop, side){
  if(mark==null || stop==null || !Number(mark)) return null;
  const m=Number(mark), st=Number(stop);
  if(String(side)==="short") return (st-m)/m*100;
  return (m-st)/m*100;
}
function invUnreal(mark, entry){
  if(mark==null || entry==null || !Number(entry)) return null;
  return (Number(mark)/Number(entry)-1)*100;
}
function invTwseMisUrl(sym){
  // 證交所 MIS 公開即時；瀏覽器端多半被 CORS 擋
  let code=String(sym||"").replace(/\.TW$/i,"").replace(/\.TWO$/i,"");
  if(!/^\d{4}[A-Z]?$/.test(code) && code!=="0050" && !/^\d{4,6}[A-Z]?$/.test(code)) return null;
  const board = /^0/.test(code) ? "tse" : "tse"; // ETF 也走 tse_；失敗由呼叫端處理
  // 上櫃簡判：常見 .TWO；此處僅試 tse，失敗則維持非即時
  return `https://mis.twse.com.tw/stock/api/getStockInfo.jsp?ex_ch=${board}_${code}.tw&json=1&delay=0`;
}
function invAbortMs(ms){
  try{ if(typeof AbortSignal!=="undefined" && AbortSignal.timeout) return AbortSignal.timeout(ms); }catch(e){}
  const c=typeof AbortController!=="undefined"?new AbortController():null;
  if(c) setTimeout(()=>{ try{ c.abort(); }catch(e){} }, ms);
  return c?c.signal:undefined;
}
async function invFetchOkx(sym){
  const inst=invOkxInst(sym);
  if(!inst) return null;
  const r=await fetch(`https://www.okx.com/api/v5/market/ticker?instId=${encodeURIComponent(inst)}`,{cache:"no-store",signal:invAbortMs(5000)});
  if(!r.ok) throw new Error("okx http "+r.status);
  const j=await r.json();
  const row=(j.data&&j.data[0])||null;
  if(!row || row.last==null) throw new Error("okx empty");
  const ts=Number(row.ts);
  let qt="";
  if(ts){
    const d=new Date(ts);
    // 轉台北顯示
    qt=d.toLocaleString("sv-SE",{timeZone:"Asia/Taipei",hour12:false}).replace("T"," ").slice(0,16);
  }
  return {mark:Number(row.last), quoteTime:qt||"", live:true, source:"OKX"};
}
async function invFetchTwse(sym){
  const url=invTwseMisUrl(sym);
  if(!url) return null;
  const r=await fetch(url,{cache:"no-store",signal:invAbortMs(5000)});
  if(!r.ok) throw new Error("twse http "+r.status);
  const j=await r.json();
  const row=(j.msgArray&&j.msgArray[0])||null;
  if(!row) throw new Error("twse empty");
  const z=row.z && row.z!=="-" ? Number(row.z) : (row.pz?Number(row.pz):NaN);
  if(!Number.isFinite(z)) throw new Error("twse no last");
  const d=String(row.d||""); // YYYYMMDD
  const t=String(row.t||""); // HH:MM:SS
  let qt="";
  if(/^\d{8}$/.test(d)){
    qt=`${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6,8)}`;
    if(t) qt+=" "+t.slice(0,5);
  }
  return {mark:z, quoteTime:qt, live:true, source:"TWSE MIS"};
}
async function invRefreshLiveMarks(positions){
  const list=positions||[];
  const tasks=[];
  list.forEach(p=>{
    const sym=p.symbol;
    if(!sym) return;
    if(p.market==="crypto" || invOkxInst(sym)){
      tasks.push(invFetchOkx(sym).then(v=>{ if(v) __invLiveMarks[sym]=v; }).catch(()=>{}));
    }else if(p.market==="tw" || /^\d/.test(String(sym))){
      // 台股：只試一次，CORS 失敗就永遠走非即時
      if(!__invTwLiveTried){
        __invTwLiveTried=true;
        tasks.push(invFetchTwse(sym).then(v=>{
          if(v){ __invLiveMarks[sym]=v; __invTwLiveOk=true; }
        }).catch(()=>{ __invTwLiveOk=false; }));
      }else if(__invTwLiveOk){
        tasks.push(invFetchTwse(sym).then(v=>{ if(v) __invLiveMarks[sym]=v; }).catch(()=>{}));
      }
    }
  });
  const cap=new Promise(resolve=>setTimeout(resolve, 8000));
  await Promise.race([Promise.all(tasks), cap]);
}
function markIsEntryOnly(p){
  if(!p) return false;
  if(p.markPendingClose || p.label==="待收盤標價") return true;
  const mkt=String(p.market||"");
  if(mkt==="crypto"||mkt==="幣圈") return false;
  if(p.quoteLive) return false;
  const m=Number(p.mark), e=Number(p.entryPx);
  if(!Number.isFinite(m)||!Number.isFinite(e)||!e) return false;
  return Math.abs(m-e)<1e-9;
}
function invEffectiveRow(p){
  const live=__invLiveMarks[p.symbol];
  const entry=p.entryPx;
  let mark=p.mark, quoteTime=p.quoteTime||p.markDate||"", liveFlag=!!p.quoteLive, source=p.quoteSource||"";
  const officialClose=p.label==="收盤" || p.quoteSource==="twse_STOCK_DAY";
  // 官方收盤不要被 MIS 覆蓋；標價沒變就保留伺服器的淨報酬（含費稅），不要改成價差％
  if(live && live.mark!=null && !(officialClose && !live.live)){
    mark=live.mark; quoteTime=live.quoteTime||quoteTime; liveFlag=!!live.live; source=live.source||source;
  }else if(!source){
    liveFlag=false;
    if(p.market==="crypto") source="建置快照";
    else source="收盤／建置快照";
  }
  const pending=(!liveFlag) && markIsEntryOnly(Object.assign({}, p, {mark, quoteLive:liveFlag}));
  const markChanged=Number.isFinite(Number(mark)) && Number.isFinite(Number(p.mark)) && Math.abs(Number(mark)-Number(p.mark))>1e-9;
  let unreal, dist;
  if(pending){ unreal=null; dist=null; }
  else if(!markChanged && p.unrealizedPct!=null){ unreal=p.unrealizedPct; dist=p.distToStopPct; }
  else { unreal=invUnreal(mark, entry); dist=invDistStop(mark, p.stopPx, p.side); }
  return Object.assign({}, p, {mark, quoteTime, quoteLive:liveFlag, quoteSource:source, unrealizedPct:unreal, distToStopPct:dist, markPendingClose:pending});
}
function invOverviewHTML(p){
  const tw = p.twEquityReturnPct!=null?p.twEquityReturnPct:p.equityReturnPct;
  const cr = p.cryptoEquityReturnPct;
  const twLab=p.twEquityReturnLabel||"台股";
  const crLab=p.cryptoEquityReturnLabel||"幣圈";
  const twMiss=tw==null||tw==="";
  const crMiss=cr==null||cr==="";
  const liveNote=p.liveDataNote?`<div class="muted">${esc(p.liveDataNote)}（台北時間）</div>`:"";
  return `<div class="twall twall-idx" role="group" aria-label="帳戶總覽">
    ${tblkHTML({name:twLab+"累計", value:twMiss?"缺":invFmtPct(tw), num:tw, missing:twMiss, foot:"對照 0050 "+fmtPct(p.benchmark0050ReturnPct), showMiss:true})}
    ${tblkHTML({name:crLab+"累計", value:crMiss?"缺":invFmtPct(cr), num:cr, missing:crMiss, foot:"對照 BTC"+(periodLabelOf(p.benchmarkBtcPeriodLabel)?(" "+periodLabelOf(p.benchmarkBtcPeriodLabel)):"")+" "+fmtPct(p.benchmarkBtcReturnPct), showMiss:true})}
    ${liveNote}
  </div>`;
}
function invPosCardHTML(raw){
  const x=invEffectiveRow(raw);
  const stale=!(x.quoteLive) && (x.notToday||x.label==="非今日"||quoteIsStale({close:x.mark, dataTime:x.quoteTime, notToday:x.notToday, label:x.label}, x.symbol));
  const name=symLabel(normTradeSym(x.symbol)||x.symbol)||x.symbol;
  const side=x.side==="long"?"多":(x.side==="short"?"空":(x.side||"—"));
  const mkt=x.market==="crypto"?"幣圈":(x.market==="tw"?"台股":(x.market||""));
  const stamp=x.markPendingClose?"待標價":(x.quoteLive?"即時":(stale?"非今日":"快照"));
  const foot=[side, mkt, stamp].filter(Boolean).join(" · ");
  const pending=!!x.markPendingClose;
  const missing=!pending && x.unrealizedPct==null;
  return tblkHTML({
    name,
    value: pending?"待收盤標價":(missing?"缺":invFmtPct(x.unrealizedPct)),
    num: pending?null:x.unrealizedPct,
    missing,
    stale: stale && !pending,
    tone: pending?"yellow":undefined,
    foot,
    showMiss:true,
    attrs:` data-inv-sym="${esc(x.symbol)}" data-inv-card="1"`
  });
}
function invTableHTML(rows){
  if(!rows.length) return `<div class="muted">尚無紙上持倉</div>`;
  const head=`<thead><tr>
    <th>標的</th><th>市場</th><th>策略</th><th>方向</th><th>進場日</th>
    <th class="num">進場價</th><th class="num">現價</th><th class="num">未實現</th>
    <th class="num">停損</th><th class="num">目標</th><th class="num">距停損</th><th>報價時間</th>
  </tr></thead>`;
  const body=rows.map(raw=>{
    const x=invEffectiveRow(raw);
    const mkt=x.market==="crypto"?"幣圈":(x.market==="tw"?"台股":(x.market||"—"));
    const side=x.side==="long"?"多":(x.side==="short"?"空":(x.side||"—"));
    const liveTag=x.quoteLive?`<span class="inv-live">即時</span>`:(x.notToday||x.label==="非今日"?`<span class="inv-stale">非今日</span>`:`<span class="inv-stale">快照</span>`);
    const qt=x.quoteTime?`${esc(x.quoteTime)} ${liveTag}`:`缺 ${liveTag}`;
    const pending=!!x.markPendingClose;
    const uTone=pending?"":invPctTone(x.unrealizedPct);
    return `<tr data-inv-sym="${esc(x.symbol)}">
      <td class="inv-sym">${esc(symLabel(normTradeSym(x.symbol))||x.symbol)}</td>
      <td>${esc(mkt)}</td>
      <td>${esc(x.strategyZh||"—")}</td>
      <td>${esc(side)}</td>
      <td>${esc(x.entryDate||"—")}</td>
      <td class="num" data-k="entry">${esc(invFmtPx(x.entryPx,x.symbol))}</td>
      <td class="num inv-mark" data-k="mark">${esc(invFmtPx(x.mark,x.symbol))}</td>
      <td class="num inv-unreal ${uTone}" data-k="unreal">${esc(pending?"待收盤標價":invFmtPct(x.unrealizedPct))}</td>
      <td class="num">${esc(x.stopPx!=null?invFmtPx(x.stopPx,x.symbol):"—")}</td>
      <td class="num">${esc(x.targetPx!=null?invFmtPx(x.targetPx,x.symbol):"—")}</td>
      <td class="num" data-k="dist">${esc(x.distToStopPct!=null?invFmtPct(x.distToStopPct):"—")}</td>
      <td class="inv-qt" data-k="qt">${qt}</td>
    </tr>`;
  }).join("");
  return `<div class="inv-table-wrap"><table class="inv-table">${head}<tbody>${body}</tbody></table></div>
    <div class="inv-legend muted">快照價＝建置時單一 asof（台股官方收盤／幣圈同次 OKX last），旁標資料時間；非今日會另標。瀏覽器直連 OKX 另標「即時」＋自己的時間，與快照分開。台股 MIS 若 CORS 失敗則只用快照。去敏：不顯示股數、金額、權重。</div>`;
}
function invPatchDom(root, positions){
  const tbl=(root||document).querySelector(".inv-table");
  if(!tbl) return;
  (positions||[]).forEach(raw=>{
    const x=invEffectiveRow(raw);
    const tr=tbl.querySelector(`tr[data-inv-sym="${CSS.escape(x.symbol)}"]`);
    if(!tr) return;
    const mark=tr.querySelector('[data-k="mark"]');
    const unreal=tr.querySelector('[data-k="unreal"]');
    const dist=tr.querySelector('[data-k="dist"]');
    const qt=tr.querySelector('[data-k="qt"]');
    if(mark) mark.textContent=invFmtPx(x.mark,x.symbol);
    if(unreal){
      unreal.textContent=x.markPendingClose?"待收盤標價":invFmtPct(x.unrealizedPct);
      unreal.classList.remove("up","dn");
      if(!x.markPendingClose){ const t=invPctTone(x.unrealizedPct); if(t) unreal.classList.add(t); }
    }
    if(dist) dist.textContent=x.distToStopPct!=null?invFmtPct(x.distToStopPct):"—";
    if(qt){
      const liveTag=x.quoteLive?'<span class="inv-live">即時</span>':'<span class="inv-stale">非即時</span>';
      qt.innerHTML=(x.quoteTime?esc(x.quoteTime)+" ":"缺 ")+liveTag;
    }
  });
  const pulse=(root||document).querySelector("[data-inv-pulse]");
  if(pulse){
    const n=Object.keys(__invLiveMarks).length;
    const t=new Date().toLocaleTimeString("zh-TW",{timeZone:"Asia/Taipei",hour12:false});
    pulse.textContent=(!isLegacyTrade())
      ?(n?`報價已更新 · ${t}`:`沿用快照報價 · ${t}`)
      :(n?`幣圈即時（OKX，與快照分開）· ${t}`:`沿用快照報價 · ${t}`);
  }
  const wall=(root||document).querySelector(".twall-pos");
  if(wall){
    (positions||[]).forEach(raw=>{
      const card=wall.querySelector(`[data-inv-sym="${CSS.escape(raw.symbol)}"]`);
      if(!card) return;
      const html=invPosCardHTML(raw);
      const tmp=document.createElement("div");
      tmp.innerHTML=html;
      const next=tmp.firstElementChild;
      if(next) card.replaceWith(next);
    });
  }
  if(!isLegacyTrade()) brokerPatchPos(root, positions);
}
function invStartLive(positions){
  invStopLive();
  const run=()=>invRefreshLiveMarks(positions).catch(()=>{}).finally(()=>{
    const app=document.querySelector(".trade-app");
    if(!app) return;
    if(tradeTab!=="book" && !(!isLegacyTrade() && tradeTab==="home")) return;
    invPatchDom(app, positions);
  });
  run();
  __invLiveTimer=setInterval(run, 10000);
}

function bookHTML(){
  if(!isLegacyTrade()) return brokerBookHTML();
  const p=(D&&D.trade&&D.trade.perf)||{};
  const pos=p.positions||[];
  const disc=esc(p.disclaimer||"模擬結果，非投資建議");
  const planned=(p.trades||[]).filter(t=>t&&t.planned);
  const planRows=planned.length?planned.map(t=>{
    const sym=normTradeSym(t.symbol);
    return `<button type="button" class="wl-row wl-tap" data-sym="${esc(sym)}"><div class="wl-meta"><div class="wl-name">${esc(symLabel(sym)||sym)} <span class="chip mid">預計</span></div><div class="wl-viewline">${esc(t.strategyZh||t.label||"")} · ${esc(t.date||"")}</div></div><div class="wl-px"><div class="wl-close">${t.stopPx!=null?"停 "+fmtDash(t.stopPx,2):"—"}</div><div class="wl-chg">${t.targetPx!=null?"目標 "+fmtDash(t.targetPx,2):"—"}</div></div></button>`;
  }).join(""):"";
  const cards=pos.length?`<div class="twall twall-pos">${pos.map(invPosCardHTML).join("")}</div>`:`<div class="di">尚無紙上持倉</div>`;
  return `<div class="book-panel inv-panel">
    ${invOverviewHTML(p)}
    <div class="inv-pulse di" data-inv-pulse>載入即時報價…</div>
    <div class="di" style="margin:4px 0 6px">${esc(positionFoot(p))}</div>${cards}
    ${planRows?`<details class="list-more trade-more"><summary>預計進場（${planned.length}）</summary><div class="feed-mkt">${planRows}</div></details>`:""}
    <details class="list-more trade-more"><summary>完整表格與報價說明</summary>${invTableHTML(pos)}</details>
    <details class="list-more trade-more"><summary>策略簿與目標配置</summary>
      <div class="feed-mkt" style="margin-top:8px"><div class="feed-mhd">策略簿</div>${strategyBookHTML()}</div>
      <div class="feed-mkt" style="margin-top:10px"><div class="feed-mhd">目標配置</div>${sleevesDonutHTML(p.sleeves||[])}</div>
    </details>
    ${legacyBookHTML(p)}
    <div class="feed-disc">${disc}</div>
  </div>`;
}
function legacyBookHTML(p){
  const lb=(p||{}).legacyBook;
  if(!lb||typeof lb!=="object") return "";
  const c=lb.positionCounts||{};
  const foot=[c.crypto?("幣圈 "+c.crypto):"", c.tw?("台股 "+c.tw):(c.crypto||c.total?"台股空手":"尚無持倉")].filter(Boolean).join(" · ");
  return `<details class="list-more trade-more"><summary>舊版帳本（不計入上方數字）</summary>
    <div class="twall twall-kpi" style="margin-top:8px">
      ${tblkHTML({name:"舊版持倉", value:String(c.total||0), foot:foot, tone:"yellow"})}
      ${tblkHTML({name:"舊版已平倉", value:String(lb.closedTrades||0), foot:"僅列示，不加總", tone:"yellow"})}
      ${tblkHTML({name:"舊版掛單", value:String(lb.pendingOrderCount||0), foot:lb.note||"不與新版加總", tone:"yellow"})}
    </div>
  </details>`;
}
function normTradeSym(sym){
  return String(sym||"").replace(/\.TW$/,"").replace(/\.TWO$/,"").replace(/-USD$/,"").replace(/-USDT$/,"");
}
function stratSampleN(s){
  const oos=s&&s.oos, isb=s&&s.is;
  if(oos&&oos.trades!=null) return oos.trades;
  if(isb&&isb.trades!=null) return isb.trades;
  return null;
}
function stratNetPct(s){
  if(s&&s.navPct!=null&&s.navPct!=="") return s.navPct;
  if(s&&s.oos&&s.oos.returnPct!=null) return s.oos.returnPct;
  return null;
}
function stratRowsMerged(){
  const p=(D&&D.trade&&D.trade.perf)||{};
  const book=strategyBookRows();
  const list=p.strategyList||[];
  const byKey=new Map();
  function key(s){ return String((s&& (s.id||s.name||s.displayName))||""); }
  book.forEach(s=>{ if(key(s)) byKey.set(key(s), Object.assign({}, s)); });
  list.forEach(s=>{
    const k=key(s);
    const cur=byKey.get(k)||{};
    byKey.set(k, Object.assign({}, s, cur, {
      displayName: cur.displayName||s.displayName||cur.name||s.name,
      name: cur.name||s.displayName||s.name,
      status: cur.status||s.status,
      statusLabel: cur.statusLabel||s.statusLabel,
      market: cur.market||s.market,
      navPct: cur.navPct!=null?cur.navPct:(s.oos&&s.oos.returnPct),
      is: cur.is||s.is,
      oos: cur.oos||s.oos,
      reason: s.plainReason||s.reason||cur.reason,
      failureCondition: s.failureCondition||cur.failureCondition,
      bench: !!(cur.bench||s.bench)
    }));
  });
  return [...byKey.values()];
}
function stratCenterHTML(){
  const p=(D&&D.trade&&D.trade.perf)||{};
  const disc=esc(p.disclaimer||"模擬結果，非投資建議");
  const all=stratRowsMerged();
  const fil=brMarketFilter();
  const counts={tw:0,mtx:0,us:0,crypto:0};
  all.forEach(s=>{ const m=brMarketId(s); if(counts[m]!=null) counts[m]++; });
  const rows=all.filter(s=>brMarketId(s)===fil);
  const segs=brMarketSegHTML(counts, "策略市場");
  if(!all.length) return `<div class="feed-panel br-strat">${segs}<div class="br-empty">尚無策略清單</div><div class="br-disc">${disc}</div></div>`;
  const body=rows.map(s=>{
    const name=stratDisplayName(s);
    const code=stratIdOf(s);
    const st=s.bench?"對照線":stratStatusLabel(s);
    const n=stratSampleN(s);
    const sub=[st, n!=null?("樣本 "+n):null, s.market||null].filter(Boolean).join(" · ");
    const net=stratNetPct(s);
    const missing=net==null||net==="";
    const tone=brokerToneClass(net, missing);
    const right=missing?`<div class="br-pos-miss">尚無成交</div>`:`<div class="br-pos-pct ${tone}">${esc(invFmtPct(net))}</div>`;
    const detail=[code?("代號 "+code):"", s.reason?softenInline(withSymNames(s.reason)):"", s.failureCondition?("失效："+softenInline(withSymNames(s.failureCondition))):"", (s.is&&s.is.period)?("訓練期 "+s.is.period+(s.is.returnPct!=null?" "+fmtPct(s.is.returnPct,2):"")):"", (s.oos&&s.oos.period)?("驗證期 "+s.oos.period+(s.oos.returnPct!=null?" "+fmtPct(s.oos.returnPct,2):"")):""].filter(Boolean).join("\n");
    return `<details class="br-acc"><summary><div class="br-pos">
      <div class="br-pos-l"><div class="br-pos-name">${esc(name)}</div><div class="br-pos-code">${esc(sub)}</div></div>
      <div class="br-pos-r">${right}</div>
    </div></summary>${detail?`<div class="br-acc-body">${esc(detail)}</div>`:`<div class="br-acc-body">尚無說明</div>`}</details>`;
  }).join("");
  const vs = fil==="tw" ? (p.vs0050Sentence || `模擬獲利 ${fmtPct(p.equityReturnPct)}，同期買 0050 ${fmtPct(p.benchmark0050ReturnPct)}`) : "";
  const list=rows.length?`<div class="br-list">${body}</div>`:brMarketEmpty(fil);
  return `<div class="feed-panel br-strat" id="strat-panel">
    ${segs}
    ${vs?`<div class="vs-bench br-soft">${esc(vs)}</div>`:""}
    ${list}
    <div class="br-disc">${disc}</div>
  </div>`;
}
function softenInline(s){
  return String(s||"").replace(/\bOOS\b/g,"樣本外").replace(/\bIS\b/g,"訓練期").replace(/\bFAIL\b/g,"沒過關").replace(/\bWEAK\b/g,"偏弱");
}
function bindTradeApp(root){
  const app=(root||document).querySelector(".trade-app");
  if(!app) return;
  function refresh(){
    const parent=app.parentElement;
    if(!parent) return;
    app.outerHTML=tradeAppHTML();
    bindTradeApp(parent);
  }
  app.querySelectorAll("[data-focus-expand]").forEach(btn=>{
    btn.addEventListener("click",()=>{
      const card=btn.closest("[data-focus-card]");
      if(!card) return;
      const open=card.classList.toggle("open");
      btn.setAttribute("aria-expanded", open?"true":"false");
      btn.textContent=open?"收合":"展開";
      const raw=card.querySelector(".focus-raw-inline");
      if(raw) raw.hidden=!open;
    });
  });
  app.querySelectorAll("[data-trade-tab]").forEach(btn=>{
    btn.onclick=()=>{
      tradeTab=btn.dataset.tradeTab;
      if(tradeTab!=="book") invStopLive();
      refresh();
      if(tradeTab==="book" || (!isLegacyTrade() && tradeTab==="home")){
        const pos=((D&&D.trade&&D.trade.perf)||{}).positions||[];
        invStartLive(pos);
      }
    };
  });
  if(tradeTab==="book" || (!isLegacyTrade() && tradeTab==="home")){
    const pos=((D&&D.trade&&D.trade.perf)||{}).positions||[];
    invStartLive(pos);
  }
  app.querySelectorAll("[data-br-mkt]").forEach(btn=>{
    btn.onclick=()=>{
      posMktFilter=btn.dataset.brMkt||"tw";
      refresh();
    };
  });
  app.querySelectorAll(".br-pos[data-sym]").forEach(row=>{
    row.onclick=(e)=>{
      e.preventDefault();
      const code=row.dataset.sym;
      if(code) openSymbolSheet(code);
    };
  });
  const stFilt=app.querySelector('[data-role="strat-status"]');
  if(stFilt){
    window.__stratStatusFilter=window.__stratStatusFilter||"全部";
    stFilt.querySelectorAll("[data-st]").forEach(btn=>{
      btn.onclick=()=>{
        window.__stratStatusFilter=btn.dataset.st;
        stFilt.querySelectorAll("[data-st]").forEach(b=>b.classList.toggle("on", b===btn));
        const list=app.querySelector("#strat-list");
        if(!list) return;
        const st=window.__stratStatusFilter;
        list.querySelectorAll(".strat-card").forEach(card=>{
          card.hidden=!(st==="全部"||card.dataset.status===st);
        });
      };
    });
    const st=window.__stratStatusFilter||"全部";
    stFilt.querySelectorAll("[data-st]").forEach(b=>b.classList.toggle("on", b.dataset.st===st));
    app.querySelectorAll("#strat-list .strat-card").forEach(card=>{
      card.hidden=!(st==="全部"||card.dataset.status===st);
    });
  }
  app.querySelectorAll(".strat-tap").forEach(card=>{
    card.onclick=(e)=>{
      e.preventDefault();
      const name=card.dataset.name;
      stratExpand = stratExpand===name?"":name;
      refresh();
    };
  });
  app.querySelectorAll(".wl-tap").forEach(row=>{
    row.onclick=(e)=>{
      e.preventDefault();
      const code=row.dataset.sym;
      if(code) openSymbolSheet(code);
    };
  });
}

/* ---- 四視角選股參考（AgentX 風；公開只留分數／情境價） ---- */
const LENS_ORDER = ["段","巴","芒","李"];
const LENS_NAME = {
  "段":"段永平",
  "巴":"華倫・巴菲特",
  "芒":"查理・芒格",
  "李":"李錄"
};
const LENS_PLAIN = LENS_NAME;
const LENS_CHIP = {"段":"段永平","巴":"巴菲特","芒":"芒格","李":"李錄"};
const LENS_TAG = {"段":"L1","巴":"L2","芒":"L3","李":"L4"};
const SCENARIO_ORDER = ["悲觀","中性","樂觀"]; // 左低右高
const FL_DISC = "研究參考，不是下單依據";
function fourLensMap(){
  const t=(D&&D.trade)||{};
  const m=t.fourLens||t.four_lens||{};
  return (m && typeof m==="object" && !Array.isArray(m)) ? m : {};
}
function fourLensOf(code){
  if(!code) return null;
  const m=fourLensMap();
  return m[code] || m[String(code).toUpperCase()] || m[String(code).toLowerCase()] || null;
}
function flScoreTone(sc){
  if(sc==null||Number.isNaN(Number(sc))) return "mid";
  const n=Number(sc);
  if(n>=4) return "ok";
  if(n>=3) return "mid";
  return "bad";
}
function flFmtScore(sc){
  if(sc==null||Number.isNaN(Number(sc))) return "—";
  const n=Number(sc);
  return Number.isInteger(n)?String(n):String(Math.round(n*10)/10);
}
function flAvgScore(lenses){
  const nums=LENS_ORDER.map(k=>{
    const sc=((lenses||{})[k]||{}).score;
    return sc==null?null:Number(sc);
  }).filter(v=>v!=null&&!Number.isNaN(v));
  if(!nums.length) return null;
  return Math.round((nums.reduce((a,b)=>a+b,0)/nums.length)*10)/10;
}
function flStatusFromClose(closePx, scenarios){
  // 只依收盤落在哪段情境價，不帶研究敘事
  const sc=scenarios||{};
  const c=closePx==null?null:Number(closePx);
  if(c==null||Number.isNaN(c)) return {label:"待定", tone:"mid"};
  const hit=k=>{
    const it=sc[k]||{};
    if(it.low==null||it.high==null) return false;
    return c>=Number(it.low)&&c<=Number(it.high);
  };
  if(hit("樂觀")) return {label:"偏貴", tone:"bad"};
  if(hit("悲觀")) return {label:"偏便宜", tone:"ok"};
  if(hit("中性")){
    const it=sc["中性"]; const mid=(Number(it.low)+Number(it.high))/2;
    return c>=mid ? {label:"合理偏貴", tone:"mid"} : {label:"合理", tone:"mid"};
  }
  const pes=sc["悲觀"]||{}, opt=sc["樂觀"]||{};
  if(pes.low!=null&&c<Number(pes.low)) return {label:"偏便宜", tone:"ok"};
  if(opt.high!=null&&c>Number(opt.high)) return {label:"偏貴", tone:"bad"};
  return {label:"中性", tone:"mid"};
}
function flSignalBar(avg){
  const filled=avg==null?0:Math.max(0,Math.min(5, Math.round(Number(avg))));
  const tone=flScoreTone(avg);
  let cells="";
  for(let i=0;i<5;i++){
    cells+=`<i class="${i<filled?"on":""}"></i>`;
  }
  return `<span class="fl-signal fl-tone-${tone}" aria-hidden="true">${cells}</span>`;
}
function fourLensGridHTML(lenses){
  return `<div class="fl-grid">${LENS_ORDER.map(k=>{
    const it=(lenses&&lenses[k])||{};
    const sc=it.score==null?null:Number(it.score);
    const tone=flScoreTone(sc);
    const name=it.label||LENS_NAME[k]||k;
    const tag=LENS_TAG[k]||"L";
    return `<div class="fl-tile fl-tone-${tone}">
      <div class="fl-tile-tag">${esc(tag)} · ${esc(name)}</div>
      <div class="fl-tile-score">${esc(flFmtScore(sc))}</div>
      <div class="fl-tile-foot">分 ${esc(flFmtScore(sc))}/5</div>
    </div>`;
  }).join("")}</div>`;
}
function fourLensScenarioTilesHTML(scenarios, closePx){
  const sc=scenarios||{};
  const rows=SCENARIO_ORDER.map(k=>({k, ...(sc[k]||{})})).filter(r=>r.low!=null||r.high!=null);
  if(!rows.length) return "";
  const c=closePx==null?null:Number(closePx);
  const tiles=rows.map(r=>{
    const tone=r.k==="樂觀"?"ok":(r.k==="悲觀"?"bad":"mid");
    const lo=r.low!=null?Number(r.low):null, hi=r.high!=null?Number(r.high):null;
    const active=c!=null&&!Number.isNaN(c)&&lo!=null&&hi!=null&&c>=lo&&c<=hi;
    const range=`${lo!=null?fmtPrice(lo):"—"}–${hi!=null?fmtPrice(hi):"—"}`;
    return `<div class="fl-sc-tile fl-tone-${tone}${active?" is-active":""}">
      <div class="fl-sc-lab">${esc(r.k)}</div>
      <div class="fl-sc-px">${esc(range)}</div>
      ${active&&c!=null?`<div class="fl-sc-pill">最新收盤 ${esc(fmtPrice(c))}</div>`:""}
    </div>`;
  }).join("");
  // 若收盤不落任一格，仍在列下顯示收盤 pill
  let orphan="";
  if(c!=null&&!Number.isNaN(c)&&!rows.some(r=>{
    const lo=r.low!=null?Number(r.low):null, hi=r.high!=null?Number(r.high):null;
    return lo!=null&&hi!=null&&c>=lo&&c<=hi;
  })){
    orphan=`<div class="fl-sc-orphan"><span class="fl-sc-pill">最新收盤 ${esc(fmtPrice(c))}</span></div>`;
  }
  return `<div class="fl-scenarios"><div class="fl-sc-row">${tiles}</div>${orphan}</div>`;
}
function fourLensCompositeHTML(lenses){
  const avg=flAvgScore(lenses);
  const tone=flScoreTone(avg);
  const pct=avg==null?0:Math.max(0,Math.min(100,(Number(avg)/5)*100));
  const chips=LENS_ORDER.map(k=>{
    const sc=((lenses||{})[k]||{}).score;
    if(sc==null) return "";
    const t=flScoreTone(sc);
    return `<span class="fl-chip fl-tone-${t}">${esc(LENS_CHIP[k]||k)} ${esc(flFmtScore(sc))}</span>`;
  }).join("");
  return `<div class="fl-comp">
    <div class="fl-comp-row">
      <span class="fl-comp-lab">綜合</span>
      <div class="fl-comp-track" aria-hidden="true"><span class="fl-comp-fill fl-tone-${tone}" style="width:${pct}%"></span></div>
      <span class="fl-comp-sc fl-tone-${tone}">${esc(flFmtScore(avg))}/5</span>
    </div>
    <div class="fl-chips">${chips}</div>
  </div>`;
}
function fourLensHTML(code, closePx){
  const fl=fourLensOf(code);
  if(!fl) return "";
  const lenses=fl.lenses||{};
  const preview=!!(fl._localPreview||fl.previewOnly||fl.fixture);
  const name=fl.name||(typeof symName==="function"?symName(code):"")||code;
  const st=flStatusFromClose(closePx, fl.scenarios||{});
  const avg=flAvgScore(lenses);
  const gaps=(fl.dataGaps||fl.data_gaps||[]);
  const gapFold=gaps.length
    ? `<details class="detail-fold fl-fold"><summary>資料還沒補齊的地方</summary><div class="detail-body"><ul>${gaps.map(g=>`<li>${esc(String(g||""))}</li>`).join("")}</ul></div></details>`
    : "";
  return `<div class="fl-block${preview?" fl-preview":""}">
    <div class="fl-top">
      <div class="fl-sym"><b>${esc(String(code||""))}</b> <span>${esc(name)}</span>${preview?` <span class="chip mid">本機預覽</span>`:""}</div>
      <div class="fl-top-right">${flSignalBar(avg)}<span class="fl-pill fl-tone-${st.tone}">${esc(st.label)}</span></div>
    </div>
    ${fourLensGridHTML(lenses)}
    ${fourLensScenarioTilesHTML(fl.scenarios||{}, closePx)}
    ${fourLensCompositeHTML(lenses)}
    ${gapFold}
    <div class="fl-disc">${esc(FL_DISC)}${fl.updatedAt?` · 更新 ${esc(fl.updatedAt)}`:""}</div>
  </div>`;
}

/* ---- 個股／幣詳情：自架 canvas 日K + 模擬／回測標記 ---- */
const _chartCache = {};
async function openSymbolSheet(code){
  const name=symName(code)||code;
  openSheet(`<h3>${esc(name)} <span class="muted">${esc(code)}</span></h3>
    <div class="sym-loading muted">載入日 K…</div>`);
  let pack=null;
  try{
    pack=_chartCache[code];
    if(!pack){
      const url=`assets/charts/${encodeURIComponent(code)}.json?t=${Date.now()}`;
      const res=await fetch(url, {cache:"no-store"});
      if(!res.ok) throw new Error("no chart");
      pack=await res.json();
      _chartCache[code]=pack;
    }
  }catch(err){ pack=null; }
  renderSymbolSheet(code, pack);
}
function renderSymbolSheet(code, pack){
  const name=symName(code)||code;
  const q=quoteOf(code);
  const close=q&&q.close!=null?q.close:null;
  const chg=q&&q.changePct!=null?q.changePct:null;
  const chgCls=chg==null?"":(Number(chg)>0?"up":(Number(chg)<0?"down":""));
  const w=weatherFor(code);
  pack=pack||{};
  const levels=pack.levels;
  let levelsHtml="";
  if(levels && (levels.entry!=null || levels.rule)){
    levelsHtml=`<div class="sym-levels">
      <div class="feed-mhd">目前策略看法 · ${esc(levels.strategyName||"")}</div>
      <p>${esc(levels.rule||"")}</p>
      <ul>
        ${levels.entry!=null?`<li>進場參考 ${esc(fmtPrice(levels.entry, code))}</li>`:""}
        ${levels.stop?`<li>停損／出場 ${esc(String(levels.stop))}</li>`:""}
        ${levels.target?`<li>目標 ${esc(String(levels.target))}</li>`:""}
        ${levels.note?`<li class="muted">${esc(levels.note)}</li>`:""}
      </ul>
    </div>`;
  }else{
    levelsHtml=`<div class="sym-levels"><div class="feed-mhd">目前策略看法</div><p>${esc(w.label)}：${esc(w.note||"目前沒有策略建議進場")}</p><p class="muted">沒有執行中的策略掛在這檔上。</p></div>`;
  }
  const trades=pack.trades||[];
  let tradesHtml="";
  if(!trades.length){
    tradesHtml=`<div class="muted">尚未有模擬交易</div>`;
  }else{
    tradesHtml=`<div class="sym-trades">${trades.slice().reverse().slice(0,20).map(t=>{
      const kind=t.kind==="模擬"?"模擬":"回測";
      const pnl=t.pnlPct==null?"—":((Number(t.pnlPct)>0?"+":"")+Number(t.pnlPct).toFixed(2)+"%");
      const pnlCls=t.pnlPct==null?"":(Number(t.pnlPct)>=0?"up":"down");
      return `<div class="sym-tr">
        <div class="sym-tr-hd"><span class="chip ${kind==="模擬"?"ok":"mid"}">${esc(kind)}</span><span class="muted">${esc(t.strategyName||"")}</span></div>
        <div class="sym-tr-row">買 ${esc(t.entryDate||"—")} @ ${esc(t.entryPx!=null?fmtPrice(t.entryPx,code):"—")}</div>
        <div class="sym-tr-row">賣 ${esc(t.exitDate||"—")} @ ${esc(t.exitPx!=null?fmtPrice(t.exitPx,code):"—")}</div>
        <div class="sym-tr-row ${pnlCls}">獲利 ${esc(pnl)}${t.note?` · ${esc(t.note)}`:""}</div>
      </div>`;
    }).join("")}</div>`;
  }
  const hasChart=!!(pack && (pack.candles||[]).length);
  const chartHtml=hasChart
    ? `<div class="sym-chart-wrap"><canvas id="sym-k" width="360" height="200" aria-label="日K線"></canvas>
      <div class="sym-chart-leg muted"><span class="leg-buy">▲ 買</span> <span class="leg-sell">▼ 賣</span> · 黃＝模擬／藍＝回測 · 近約半年</div>
    </div>`
    : `<div class="muted" style="margin:8px 0">目前沒有這檔的日 K 資料（不捏造）。</div>`;
  const flHtml=fourLensHTML(code, close);
  openSheet(`<h3>${esc(name)} <span class="muted">${esc(code)}</span></h3>
    <div class="sym-quote"><span class="sym-px">${esc(fmtPrice(close, code))}</span><span class="sym-chg ${chgCls}">${esc(fmtChg(chg))}</span>
      <span class="chip">${esc(w.wx)} ${esc(w.label)}</span></div>
    ${chartHtml}
    ${flHtml}
    ${levelsHtml}
    <div class="feed-mkt"><div class="feed-mhd">交易紀錄</div>${tradesHtml}</div>
    <div class="feed-disc">${esc((pack&&pack.disclaimer)||"模擬結果，非投資建議")}${(pack&&pack.source)?` · 來源 ${esc(String(pack.source).replace(/^cache:/,""))}`:""}${(pack&&pack.asOf)?` · 截至 ${esc(pack.asOf)}`:""}</div>`);
  if(hasChart) requestAnimationFrame(()=>drawCandleChart(document.getElementById("sym-k"), pack.candles||[], pack.markers||[]));
}
function drawCandleChart(canvas, candles, markers){
  if(!canvas || !candles.length) return;
  const dpr=Math.min(window.devicePixelRatio||1, 2);
  const cssW=canvas.clientWidth||360;
  const cssH=200;
  canvas.width=Math.floor(cssW*dpr);
  canvas.height=Math.floor(cssH*dpr);
  const ctx=canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  const padL=2, padR=2, padT=10, padB=18;
  const W=cssW-padL-padR, H=cssH-padT-padB;
  let lo=Infinity, hi=-Infinity;
  candles.forEach(c=>{ lo=Math.min(lo,c.l); hi=Math.max(hi,c.h); });
  if(!(hi>lo)) { hi=lo+1; }
  const y=v=> padT + (1-(v-lo)/(hi-lo))*H;
  const n=candles.length;
  const slot=W/Math.max(n,1);
  const bodyW=Math.max(1, Math.min(6, slot*0.6));
  ctx.clearRect(0,0,cssW,cssH);
  ctx.fillStyle="#0b121a";
  ctx.fillRect(0,0,cssW,cssH);
  ctx.strokeStyle="#ffffff12";
  ctx.lineWidth=1;
  for(let i=0;i<4;i++){
    const gy=padT + (H*i)/3;
    ctx.beginPath(); ctx.moveTo(padL,gy); ctx.lineTo(padL+W,gy); ctx.stroke();
  }
  candles.forEach((c,i)=>{
    const x=padL + slot*i + slot/2;
    const up=c.c>=c.o;
    ctx.strokeStyle=up?"#3FD8A0":"#ff8a8a";
    ctx.fillStyle=up?"#3FD8A0":"#ff8a8a";
    ctx.beginPath();
    ctx.moveTo(x, y(c.h));
    ctx.lineTo(x, y(c.l));
    ctx.stroke();
    const top=y(Math.max(c.o,c.c)), bot=y(Math.min(c.o,c.c));
    const bh=Math.max(1, bot-top);
    ctx.fillRect(x-bodyW/2, top, bodyW, bh);
  });
  const byT={};
  candles.forEach((c,i)=>{ byT[c.t]=i; });
  (markers||[]).forEach(m=>{
    let i=byT[m.t];
    const planned=!!m.planned || (m.label&&String(m.label).indexOf("預計")>=0) || (m.note==="預計");
    // 預計單若日期超出 K 線，釘在右緣
    if(i==null && planned) i=candles.length-1;
    if(i==null) return;
    const x=padL + slot*i + slot/2 + (planned && byT[m.t]==null ? slot*0.35 : 0);
    const px=m.px!=null?Number(m.px): (candles[i].c);
    const yy=y(px);
    const sim=m.kind==="模擬";
    ctx.fillStyle=planned?"#E8C547":(sim?"#C9A227":"#5ab0ff");
    ctx.beginPath();
    if(m.side==="buy"){
      ctx.moveTo(x, yy-7); ctx.lineTo(x-5, yy); ctx.lineTo(x+5, yy);
    }else{
      ctx.moveTo(x, yy+7); ctx.lineTo(x-5, yy); ctx.lineTo(x+5, yy);
    }
    ctx.closePath(); ctx.fill();
    if(planned){
      ctx.fillStyle="#E8C547";
      ctx.font="9px system-ui,sans-serif";
      ctx.textAlign="center";
      ctx.fillText("預計", x, yy-10);
      ctx.textAlign="left";
    }
  });
  const last=candles[candles.length-1];
  ctx.fillStyle="#9aa8b8";
  ctx.font="10px system-ui,sans-serif";
  ctx.fillText(String(last.t), padL, cssH-4);
  ctx.textAlign="right";
  ctx.fillText(String(last.c), cssW-padR, cssH-4);
  ctx.textAlign="left";
}

function tradeStatusLite(p){
  p=p||{};
  if(p.liveGate&&p.liveGate.allMet) return "green";
  if((p.positions||[]).length) return "green";
  if(p.waitingFirstFill||p.pendingOrderCount) return "yellow";
  return "yellow";
}
function tradeStatusWord(p){
  p=p||{};
  if((p.positions||[]).length) return "持倉中";
  if(p.pendingOrderCount) return "待成交";
  if(p.waitingFirstFill) return "等待";
  return "營運中";
}
function tradeStatusLine(p){
  const c=positionCounts(p||{});
  if(c.tw && c.crypto) return "台股有倉";
  if(c.tw) return "台股有倉";
  if(c.crypto) return "僅幣圈有倉";
  return "目前空手";
}
function todayFillCount(p){
  p=p||{};
  if(p.todayFillCount!=null && p.todayFillCount!=="") return Number(p.todayFillCount)||0;
  const today=taipeiDateStr();
  const fromList=(p.closedTradeList||[]).filter(t=>t&&String(t.date||"")===today).length;
  const pl=p.practiceLearning||{};
  const fromPl=(pl.paperTrades||[]).filter(t=>t&&(t.kind==="closed"||t.kind==="filled")&&String(t.date||"")===today).length;
  return fromList||fromPl||0;
}
function recentClosedTrades(p){
  p=p||{};
  const list=p.closedTradeList||[];
  if(list.length){
    return list.filter(t=>t&&(t.pnlPct!=null||t.resultPct!=null)).map(t=>({
      ...t, resultPct:t.resultPct!=null?t.resultPct:t.pnlPct
    }));
  }
  const pl=p.practiceLearning||{};
  return (pl.paperTrades||[]).filter(t=>t&&t.kind==="closed"&&t.resultPct!=null);
}
function recentWinRate(p){
  const closed=recentClosedTrades(p);
  const n=closed.length;
  if(!n) return {n:0, wr:null};
  const w=closed.filter(t=>Number(t.resultPct)>0).length;
  return {n, wr:Math.round(w/n*100)};
}
function positionCounts(p){
  p=p||{};
  const c=p.positionCounts||{};
  const list=p.positions||[];
  const tw=c.tw!=null?Number(c.tw):list.filter(x=>x&&(x.market==="tw"||x.market==="台股")).length;
  const cr=c.crypto!=null?Number(c.crypto):list.filter(x=>x&&(x.market==="crypto"||x.market==="幣圈")).length;
  const total=c.total!=null?Number(c.total):(tw+cr)||list.length;
  return {total, tw, crypto:cr};
}
function positionFoot(p){
  const c=positionCounts(p);
  const bits=[];
  if(c.crypto) bits.push("幣圈 "+c.crypto);
  if(c.tw) bits.push("台股 "+c.tw);
  if(!c.crypto && c.total===0) return "尚無持倉";
  if(!c.tw) bits.push("台股空手");
  if(!c.crypto && c.tw) bits.push("幣圈空手");
  return bits.join(" · ");
}
function winRateBarHTML(p){
  const wr=recentWinRate(p);
  const closed=recentClosedTrades(p);
  if(!wr.n){
    return `<div class="t-winbar">勝率：尚無已平倉樣本</div>`;
  }
  if(wr.n<5){
    const last=closed[closed.length-1]||{};
    const sym=last.symbol?String(last.symbol).replace(/\.TW$/,""):"";
    const pct=last.resultPct!=null?((Number(last.resultPct)>0?"+":"")+Number(last.resultPct).toFixed(2)+"%"):"";
    return `<div class="t-winbar">勝率：樣本 ${wr.n} 筆${pct?"（"+sym+" "+pct+"）":""}</div>`;
  }
  const extra=wr.wr===0?"，全虧":(wr.wr===100?"，全勝":"");
  return `<div class="t-winbar">勝率 ${wr.wr}% · 近 ${wr.n} 筆已平倉${extra}</div>`;
}

/* ---- 7F broker A/B（?trade_ui=a|b；預設仍走積木） ---- */
const BR_MARKET_TABS=[
  {id:"tw", label:"台股"},
  {id:"mtx", label:"台指期"},
  {id:"us", label:"美股"},
  {id:"crypto", label:"幣圈"}
];
function brMarketId(it){
  if(!it) return "";
  const raw=String(it.market||"").trim().toLowerCase();
  if(["tw","台股","tse","otc","two"].includes(raw)) return "tw";
  if(["crypto","幣圈"].includes(raw)) return "crypto";
  if(["us","美股","usstock"].includes(raw)) return "us";
  if(["mtx","tmf","tx","台指期","fut","futures","indexfut"].includes(raw)) return "mtx";
  const sym=String(it.symbol||it.code||it.id||"").toUpperCase();
  const name=String(it.name||it.displayName||"");
  if(/台指/.test(name) || /^(MTX|TMF)([0-9.]|$)/.test(sym)) return "mtx";
  if(/\.TW|\.TWO/.test(sym) || /^[0-9]{4,6}[A-Z]?$/.test(sym.replace(/\.TW.*/,"").replace(/\.TWO.*/,""))) return "tw";
  if(/-USD$|-USDT$/.test(sym)) return "crypto";
  if(/\.(US|NYSE|NASDAQ)$/.test(sym)) return "us";
  return "";
}
function brMarketFilter(){
  const v=String(posMktFilter||"");
  if(v==="tw"||v==="mtx"||v==="us"||v==="crypto") return v;
  return "tw";
}
function brMarketSegHTML(counts, aria){
  const fil=brMarketFilter();
  posMktFilter=fil;
  const c=counts||{};
  return `<div class="br-seg br-seg-4" role="tablist" aria-label="${esc(aria||"市場")}">
    ${BR_MARKET_TABS.map(t=>`<button type="button" role="tab" data-br-mkt="${t.id}" class="${fil===t.id?"on":""}" aria-selected="${fil===t.id?"true":"false"}">${t.label}<span class="br-seg-n">${c[t.id]||0}</span></button>`).join("")}
  </div>`;
}
function marketsBook(fil){
  const tr=(D&&D.trade)||{};
  const mb=tr.marketsBooks||(tr.perf&&tr.perf.marketsBooks)||{};
  return (mb&&mb[fil])||{};
}
function brMarketEmpty(fil){
  const b=marketsBook(fil);
  if(fil==="mtx" && !b.started) return `<div class="br-empty">日K模擬在本機跑，東京沒有盤中版；目前還沒有成交紀錄</div>`;
  if(fil==="us" && !b.started) return `<div class="br-empty">尚未開始模擬</div>`;
  if(fil==="crypto") return `<div class="br-empty">幣圈目前空手</div>`;
  if(fil==="mtx") return `<div class="br-empty">台指期目前空手</div>`;
  if(fil==="us") return `<div class="br-empty">美股目前空手</div>`;
  return `<div class="br-empty">台股目前空手</div>`;
}
let posMktFilter = "tw";
function tradeUiMode(){
  try{
    const q=new URLSearchParams(location.search||"");
    const v=String(q.get("trade_ui")||"").toLowerCase();
    if(v==="legacy"||v==="blocks"||v==="v3") return "legacy";
  }catch(e){}
  return "a";
}
function isLegacyTrade(){ return tradeUiMode()==="legacy"; }

function brokerTone(v){
  if(v==null||v===""||Number.isNaN(Number(v))) return "flat";
  const n=Number(v);
  if(n>0) return "up";
  if(n<0) return "dn";
  return "flat";
}
function brokerToneClass(v, missing){
  if(missing) return "br-miss";
  const t=brokerTone(v);
  if(t==="up") return "br-up";
  if(t==="dn") return "br-dn";
  return "br-flat";
}
function brokerHeroHTML(){
  const p=(D&&D.trade&&D.trade.perf)||{};
  const chg=p.dailyChangePct;
  const miss=chg==null||chg==="";
  const val=miss?"缺":(Number(chg)===0?"0.00%":invFmtPct(chg));
  const cum=p.equityReturnPct;
  const cumMiss=cum==null||cum==="";
  const cumTxt=cumMiss?"累計 缺":("累計 "+invFmtPct(cum));
  return `<section class="br-hero" aria-label="模擬淨值今日漲跌">
    <div class="br-hero-k">模擬淨值</div>
    <div class="br-hero-v ${brokerToneClass(chg,miss)}">${esc(val)}</div>
    <div class="br-hero-sub">今日漲跌${cumTxt?(" · "+cumTxt):""}</div>
  </section>`;
}
function brokerIdxHTML(){
  const items=[
    {code:"TAIEX", name:"加權"},
    {code:"0050", name:"0050"},
    {code:"BTC", name:"BTC"},
    {code:"ETH", name:"ETH"},
  ];
  return `<div class="br-idx" role="list" aria-label="市場指數">
    ${items.map(it=>{
      const q=quoteOf(it.code);
      const close=q&&q.close!=null?q.close:null;
      const missing=close==null||!!(q&&q.missing);
      const stale=!missing && quoteIsStale(q, it.code);
      const chg=q&&q.changePct!=null?q.changePct:null;
      const chgMiss=chg==null||chg==="";
      const name=stale?(it.name+" · 非今日"):it.name;
      return `<div class="br-idx-item${missing?" is-miss":""}${stale?" is-stale":""}" role="listitem">
        <div class="br-idx-name">${esc(name)}</div>
        <div class="br-idx-close">${esc(missing?"缺":fmtPrice(close,it.code))}</div>
        <div class="br-idx-chg ${brokerToneClass(chg,chgMiss||missing)}">${esc(missing||chgMiss?"缺":fmtChg(chg))}</div>
      </div>`;
    }).join("")}
  </div>`;
}
function brokerPosCode(p){
  const raw=String((p&&p.symbol)||"");
  return raw.replace(/\.TW$/i,"").replace(/\.TWO$/i,"");
}
function brokerPosName(p){
  const code=brokerPosCode(p);
  let name=symLabel(normTradeSym(p.symbol)||p.symbol)||code||"—";
  if(code && name!==code){
    const tail=new RegExp("\\s*"+code.replace(/[.*+?^${}()|[\\]\\]/g,"\\$&")+"\\s*$");
    name=name.replace(tail,"").trim()||name;
  }
  return name;
}
function brokerPosRowHTML(raw){
  const x=invEffectiveRow(raw);
  const pending=!!x.markPendingClose;
  const missing=!pending && x.unrealizedPct==null;
  const pct=pending?"待收盤標價":(missing?"缺":invFmtPct(x.unrealizedPct));
  const tone=brokerToneClass(x.unrealizedPct, pending||missing);
  const code=brokerPosCode(x);
  const name=brokerPosName(x);
  const side=x.side==="long"?"多":(x.side==="short"?"空":"");
  const mark=pending?"":("現價 "+invFmtPx(x.mark,x.symbol));
  const stamp=pending?"":(x.quoteLive?"即時":((x.notToday||x.label==="非今日")?"非今日":((x.label==="收盤"||x.quoteSource==="twse_STOCK_DAY")?"收盤":"快照")));
  const sub=[code, side, stamp].filter(Boolean).join(" · ");
  return `<button type="button" class="br-pos" data-inv-sym="${esc(x.symbol)}" data-sym="${esc(normTradeSym(x.symbol)||x.symbol)}" data-br-pos="1">
    <div class="br-pos-l"><div class="br-pos-name">${esc(name)}</div><div class="br-pos-code">${esc(sub)}</div></div>
    <div class="br-pos-r"><div class="br-pos-pct ${tone}">${esc(pct)}</div>${mark?`<div class="br-pos-mark">${esc(mark)}</div>`:""}</div>
  </button>`;
}
function brokerPosGroups(p){
  const list=(p.positions||[]).slice();
  const mbExtra=(fil, fallback)=>{
    const b=marketsBook(fil);
    return (b.started && Array.isArray(b.positions) && b.positions.length)?b.positions:fallback;
  };
  const tw=list.filter(x=>brMarketId(x)==="tw");
  const cr=list.filter(x=>brMarketId(x)==="crypto");
  const mtx=mbExtra("mtx", list.filter(x=>brMarketId(x)==="mtx"));
  const us=mbExtra("us", list.filter(x=>brMarketId(x)==="us"));
  return {list, tw, cr, mtx, us};
}
function brokerPosFilterDefault(p){
  const g=brokerPosGroups(p);
  if(g.tw.length) return "tw";
  if(g.cr.length) return "crypto";
  return "tw";
}
function brokerPosListHTML(p, opts){
  opts=opts||{};
  const g=brokerPosGroups(p);
  const four=!opts.home;
  const fil=four?brMarketFilter():(posMktFilter==="crypto"||posMktFilter==="tw"?posMktFilter:brokerPosFilterDefault(p));
  posMktFilter=fil;
  const rows=fil==="crypto"?g.cr:(fil==="mtx"?g.mtx:(fil==="us"?g.us:g.tw));
  const segs=four
    ? brMarketSegHTML({tw:g.tw.length, mtx:g.mtx.length, us:g.us.length, crypto:g.cr.length}, "持倉市場")
    : `<div class="br-seg" role="tablist" aria-label="持倉市場">
    <button type="button" role="tab" data-br-mkt="tw" class="${fil==="tw"?"on":""}" aria-selected="${fil==="tw"?"true":"false"}">台股<span class="br-seg-n">${g.tw.length}</span></button>
    <button type="button" role="tab" data-br-mkt="crypto" class="${fil==="crypto"?"on":""}" aria-selected="${fil==="crypto"?"true":"false"}">幣圈<span class="br-seg-n">${g.cr.length}</span></button>
  </div>`;
  const list=rows.length
    ? `<div class="br-list">${rows.map(brokerPosRowHTML).join("")}</div>`
    : brMarketEmpty(fil);
  return `${segs}${list}`;
}
function ledgerTimeText(p){
  p=p||((D&&D.trade&&D.trade.perf)||{});
  const live=(p.livePositionsAsOf||"").trim();
  if(live) return "持倉更新時間 "+tokyoTimeText(live,true)+"（台北）";
  const t=(p.ledgerUpdated||"").trim();
  return t?("帳本時間 "+t+"（台北）"):"帳本時間 缺";
}
function todayClosedRows(p){
  p=p||{};
  const today=taipeiDateStr();
  const src=(p.todayClosedList&&p.todayClosedList.length)?p.todayClosedList:(p.closedTradeList||[]);
  return src.filter(t=>t&&String(t.date||"").slice(0,10)===today);
}
function todayClosedHTML(p){
  const rows=todayClosedRows(p);
  if(!rows.length) return "";
  const body=rows.map(t=>{
    const code=String(t.symbol||"").replace(/\.TW$/i,"").replace(/\.TWO$/i,"");
    const name=symLabel(normTradeSym(code)||code)||code||"—";
    const lab=t.label||t.reason||"已平倉";
    const missing=t.pnlPct==null||t.pnlPct==="";
    const pct=missing?"—":invFmtPct(t.pnlPct);
    const tone=brokerToneClass(t.pnlPct, missing);
    const tm=t.time?String(t.time).slice(11,16): (t.date?shortDate(t.date):"");
    const sub=[code, lab, tm].filter(Boolean).join(" · ");
    return `<div class="br-pos"><div class="br-pos-l"><div class="br-pos-name">${esc(name)}</div><div class="br-pos-code">${esc(sub)}</div></div><div class="br-pos-r"><div class="br-pos-pct ${tone}">${esc(pct)}</div></div></div>`;
  }).join("");
  return `<details class="br-more" open><summary>今日已平倉（${rows.length}）</summary><div class="br-list">${body}</div></details>`;
}
function pendingTradeGroups(p){
  const pending=(p.trades||[]).filter(t=>t&&(t.planned||t.status==="pending"));
  const isSell=t=>{
    const s=String(t.side||"").toLowerCase();
    return s==="sell"||s==="cover"||s==="short";
  };
  return {
    entries: pending.filter(t=>!isSell(t)),
    exits: pending.filter(isSell)
  };
}
function pendingRowsHTML(list, kind){
  if(!list.length) return "";
  const title=kind==="exit"?"預計出場":"預計進場";
  const body=list.map(t=>{
    const sym=normTradeSym(t.symbol);
    const lab=t.label&&String(t.label).indexOf("預計")>=0? (t.strategyZh||t.strategy||""):(t.label||t.strategyZh||"");
    return `<button type="button" class="br-pos wl-tap" data-sym="${esc(sym)}"><div class="br-pos-l"><div class="br-pos-name">${esc(symLabel(sym)||sym)}</div><div class="br-pos-code">${esc(title)} · ${esc(lab||"")} · ${esc(t.date||"")}</div></div><div class="br-pos-r"><div class="br-pos-pct br-flat">${t.stopPx!=null?"停 "+fmtDash(t.stopPx,2):"—"}</div></div></button>`;
  }).join("");
  return `<details class="br-more"><summary>${title}（${list.length}）</summary><div class="br-list">${body}</div></details>`;
}
function brokerMetaLineHTML(p){
  const fills=todayFillCount(p);
  const pend=p.pendingOrderCount==null?null:Number(p.pendingOrderCount);
  const wr=recentWinRate(p);
  const closed=recentClosedTrades(p);
  let wrTxt="勝率 缺樣本";
  if(wr.n>=5) wrTxt=`勝率 ${wr.wr}% · 近 ${wr.n} 筆`;
  else if(wr.n){
    const last=closed[closed.length-1]||{};
    const sym=last.symbol?String(last.symbol).replace(/\.TW$/,""):"";
    const name=sym? (symLabel(normTradeSym(sym)||sym)||sym) : "";
    const pct=last.resultPct!=null?((Number(last.resultPct)>0?"+":"")+Number(last.resultPct).toFixed(2)+"%"):"";
    wrTxt=`勝率樣本 ${wr.n} 筆${pct?("（"+(name||sym)+" "+pct+"）"):""}`;
  }
  const pendTxt=pend==null?"掛單 缺":("掛單 "+pend);
  return `<div class="br-meta">今日成交 ${fills} · ${esc(pendTxt)} · ${esc(wrTxt)}</div>`;
}
function brokerHomeHTML(){
  const p=(D&&D.trade&&D.trade.perf)||{};
  const disc=p.disclaimer||"模擬結果，非投資建議";
  return `<div class="trade-home br-home">
    ${brokerHeroHTML()}
    ${brokerIdxHTML()}
    <div class="br-meta" data-ledger-time>${esc(ledgerTimeText(p))}</div>
    ${brokerPosListHTML(p,{home:true})}
    ${todayClosedHTML(p)}
    ${brokerMetaLineHTML(p)}
    <div class="br-disc">${esc(disc)}</div>
  </div>`;
}
function brokerBookHTML(){
  const p=(D&&D.trade&&D.trade.perf)||{};
  const pos=p.positions||[];
  const disc=esc(p.disclaimer||"模擬結果，非投資建議");
  const tw = p.twEquityReturnPct!=null?p.twEquityReturnPct:p.equityReturnPct;
  const cr = p.cryptoEquityReturnPct;
  const twMiss=tw==null||tw==="";
  const crMiss=cr==null||cr==="";
  const twSpan=twMiss?"缺":`<span class="${brokerToneClass(tw,false)}">${invFmtPct(tw)}</span>`;
  const crSpan=crMiss?"缺":`<span class="${brokerToneClass(cr,false)}">${invFmtPct(cr)}</span>`;
  const liveBit=p.liveDataNote?` · ${esc(p.liveDataNote)}（台北時間）`:"";
  const cumLine=`<div class="br-meta">台股累計 ${twSpan} · 幣圈累計 ${crSpan}${liveBit}</div>`;
  const pend=pendingTradeGroups(p);
  const fil=brMarketFilter();
  const hideExtras=fil==="mtx"||fil==="us";
  return `<div class="book-panel inv-panel br-book">
    ${brokerHeroHTML()}
    ${cumLine}
    <div class="br-meta" data-ledger-time>${esc(ledgerTimeText(p))}</div>
    <div class="inv-pulse br-meta" data-inv-pulse>載入報價…</div>
    ${brokerPosListHTML(p)}
    ${hideExtras?"":todayClosedHTML(p)}
    ${hideExtras?"":pendingRowsHTML(pend.exits,"exit")}
    ${hideExtras?"":pendingRowsHTML(pend.entries,"entry")}
    ${hideExtras?"":`<details class="br-more"><summary>完整表格與報價說明</summary>${invTableHTML(pos)}</details>`}
    ${hideExtras?"":`<details class="br-more"><summary>舊版帳本</summary>${legacyBookHTML(p)}</details>`}
    <div class="br-disc">${disc}</div>
  </div>`;
}
function brokerPatchPos(root, positions){
  (positions||[]).forEach(raw=>{
    const el=(root||document).querySelector(`.br-pos[data-inv-sym="${CSS.escape(raw.symbol)}"]`);
    if(!el) return;
    const tmp=document.createElement("div");
    tmp.innerHTML=brokerPosRowHTML(raw);
    const next=tmp.firstElementChild;
    if(next) el.replaceWith(next);
  });
  const parent=(root||document).querySelector(".trade-app")||root;
  if(parent){
    parent.querySelectorAll(".br-pos[data-sym]").forEach(row=>{
      if(row.dataset.bound==="1") return;
      row.dataset.bound="1";
      row.addEventListener("click",(e)=>{
        e.preventDefault();
        const code=row.dataset.sym;
        if(code) openSymbolSheet(code);
      });
    });
  }
}

function tradeKpiHTML(){
  const p=(D&&D.trade&&D.trade.perf)||{};
  const chg=p.dailyChangePct;
  const chgMissing=chg==null||chg==="";
  const fills=todayFillCount(p);
  const c=positionCounts(p);
  const pend=p.pendingOrderCount==null?null:Number(p.pendingOrderCount);
  const stWord=tradeStatusWord(p);
  const stLine=tradeStatusLine(p);
  const lite=tradeStatusLite(p);
  const twFoot=c.tw?"現有持倉":"目前空手";
  const crFoot=c.crypto?"現有持倉":"目前空手";
  return `<div class="twall twall-kpi" aria-label="今日模擬狀態">
    ${tblkHTML({name:"狀態", value:stWord, tone:lite==="green"?"green":"yellow", foot:stLine, why:true})}
    ${tblkHTML({name:"淨值變化", value:chgMissing?"缺":(Number(chg)===0?"0%":fmtPct(chg,1)), num:chg, missing:chgMissing, foot:"較前一日", showMiss:true})}
    ${tblkHTML({name:"今日成交", value:String(fills), num:fills, foot:fills?"進場或平倉":"今日尚無成交"})}
    ${tblkHTML({name:"台股持倉", value:String(c.tw||0), num:c.tw||0, foot:twFoot, tone:c.tw?"green":"yellow"})}
    ${tblkHTML({name:"幣圈持倉", value:String(c.crypto||0), num:c.crypto||0, foot:crFoot, tone:c.crypto?"green":"yellow"})}
    ${tblkHTML({name:"掛單", value:pend==null?"缺":String(pend), missing:pend==null, foot:"待成交", showMiss:true})}
  </div>
  ${winRateBarHTML(p)}`;
}
function tradeHomeHTML(){
  if(!isLegacyTrade()) return brokerHomeHTML();
  const p=(D&&D.trade&&D.trade.perf)||{};
  const disc=esc(p.disclaimer||"模擬結果，非投資建議");
  return `<div class="trade-home">
    ${tradeKpiHTML()}
    <div class="feed-mhd" style="margin:10px 0 6px">行情</div>
    ${indexStripHTML()}
    <details class="list-more trade-more"><summary>行情資料中心與往實盤進度</summary>
      <div class="card" style="margin-top:8px"><h2>行情資料中心</h2>${feedStatusHTML()}</div>
      <div class="card" style="margin-top:8px"><h2>往實盤進度圖</h2>${liveGateHTML()}</div>
    </details>
    <div class="feed-disc">${disc}</div>
  </div>`;
}
function tradeAppBody(){
  if(tradeTab==="watch") return watchHTML();
  if(tradeTab==="strat") return stratCenterHTML();
  if(tradeTab==="book") return bookHTML();
  if(tradeTab==="log") return dailyLogHTML();
  return tradeHomeHTML();
}
function tradeAppHTML(){
  const legacy=isLegacyTrade();
  const tabs=TRADE_TABS.map(t=>`<button type="button" class="ttab${tradeTab===t.id?" on":""}" data-trade-tab="${t.id}"><span class="ttab-ic" aria-hidden="true"></span><span>${esc(t.label)}</span></button>`).join("");
  const cls=legacy?"":" trade-app--br trade-app--br-a";
  return `<div class="trade-app${cls}">
    <div class="trade-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    ${tradeHead()}
    <div class="trade-body" data-tab="${esc(tradeTab)}">${tradeAppBody()}</div>
    <nav class="trade-tabs" aria-label="交易室分頁">${tabs}</nav>
  </div>`;
}

function renderRoomDash(){
  const el=$("#room-dash"); if(!el||!D) return;
  const id=activeFloor;
  if(id==="trade"){ el.innerHTML=publicTradeHTML()+weeklySkillsHTML("交易"); if(typeof animateTokyoValues==="function") animateTokyoValues(el); return; }
  if(id==="council"){
    const n=decisionsList().length;
    el.innerHTML=`<div class="card"><h2>今日決定</h2>${floorBriefHTML(n?("這層保存完整決定列表；桌上標示也看得到。共 "+n+" 項。"):"今天還沒有已裁決的決定。")}${n?decisionBoardHTML():emptySoon("今天還沒有已裁決的決定","會議結束後會出現在這裡")}</div>`; return;
  }
  if(id==="art"){
    const a=D.art||{}; const n=a.todayCount||0;
    el.innerHTML=`<div class="card"><h2>美術交件</h2>${floorBriefHTML("今天交了 "+n+" 張"+(a.integrated?"，已整合":"，待整合")+"。")}${keyCardsHTML([{v:n,l:"今日"},{v:a.baseCount||0,l:"最新批次"},{v:a.integrated?"已整合":"待整合",l:"狀態"}])}<div class="spark-wrap" style="margin-top:8px">${artTrendSVG(a.trend)}<span class="muted">近 7 日交件量</span></div></div>${musicCardHTML()}${weeklySkillsHTML(["美術","音樂"])}`; bindRosterCards(el); return;
  }
  if(id==="num"){
    const n=D.numbers||{}; const ser=n.series||[];
    el.innerHTML=`<div class="card"><h2>數值模擬</h2>${floorBriefHTML("建議 "+((n.suggestions||[]).length)+" 條 · 已採納 "+(n.adopted||0)+"。")}${ser.length>=2?`<div class="spark-wrap">${sparkSVG(ser,"free")}<span class="muted">免費</span>${sparkSVG(ser,"v10")}<span class="muted">V10</span></div>`:emptySoon("今天尚無模擬資料","數值跑完會出現曲線")}</div>${weeklySkillsHTML("數值")}`; return;
  }
  if(id==="qa"){
    const q=D.qa||{}; el.innerHTML=`<div class="card"><h2>品管燈號</h2>${floorBriefHTML("重要 "+((q.important||0)+(q.openImportant||0))+" · 次要 "+((q.minor||0)+(q.openMinor||0))+"。")}${lightHTML(q.light||"green")}<div class="chips" style="margin-top:8px"><span class="chip">重要 ${(q.important||0)+(q.openImportant||0)}</span><span class="chip">次要 ${(q.minor||0)+(q.openMinor||0)}</span></div></div>${weeklySkillsHTML("監管")}`; return;
  }
  if(id==="dev"||id==="eng"){
    const v=(D.dev||{}).version||"";
    el.innerHTML=`<div class="card"><h2>${id==="dev"?"開發發版":"工程修復"}</h2>${floorBriefHTML(id==="dev"?("目前版本 "+v+"。"):"修 bug 與介面打磨。")}${pipeHTML((D.dev||{}).pipeline)}</div>${weeklySkillsHTML(id==="dev"?"智雅":"工程")}`; return;
  }
  if(id==="mz"){
    el.innerHTML=`<div class="card"><h2>夾層 · 公關／財會</h2>${floorBriefHTML("沈沐禾（公關，只起草不上傳）與蒲小棠（財會核對）。")}${keyCardsHTML([{v:"沈沐禾",l:"公關",note:RM.pr?RM.pr.routine:""},{v:"蒲小棠",l:"財會",note:RM.fin?RM.fin.routine:""}])}${rosterCardsHTML(["pr","fin"])}</div>${weeklySkillsHTML(["公關","財會"])}`; return;
  }
  if(id==="lobby"){
    el.innerHTML=`<div class="card"><h2>遊戲入口</h2>${floorBriefHTML("從這裡進遊戲，也可看待辦與排程。")}${playEntranceHTML({btn:false})}${scheduleMissingHTML()}</div>${weeklySkillsHTML()}`; return;
  }
  if(id==="director"){
    const n=((D.director||{}).needYou||[]).length;
    el.innerHTML=`<div class="card" id="usage-card-room" style="cursor:pointer"><h2>總裁辦公室</h2>${floorBriefHTML((n?("布告欄有 "+n+" 件等你決定"):"目前沒有等你決定的事")+"；用量明細點「看明細」。")}<div class="muted">點這張卡或右上「看明細」打開用量明細</div></div>${weeklySkillsHTML()}`;
    /* SITE-ROSTER：#usage-card-room 原本只有 cursor:pointer、沒有點擊處理；補上→開總裁室並展開用量明細 */
    const uc=$("#usage-card-room"); if(uc) uc.onclick=()=>openFloor("director",{usage:true});
    return;
  }
  el.innerHTML="";
}
/* ---- roster 卡片（SITE-ROSTER）：每位成員都有卡；沒有狀態顯示「無狀態」；>48h 未更新標 stale ---- */
function rosterCardsHTML(ids){
  const list=(ids||ROSTER.members.map(m=>m.id)).filter(id=>RM[id]);
  return `<div class="roster-grid">${list.map(id=>{const m=RM[id],s=memberState(id),st=staleOf(id),f=FLOORS.find(x=>x.id===m.floor)||{};
    const txt=noemo(s.text)||"無狀態";
    return `<button type="button" class="rcard${st?" is-stale":""}${s.nostatus||txt==="無狀態"?" no-status":""}" data-m="${esc(id)}"><img class="mava" src="${avatarURL(id)}" alt="" width="28" height="28"><span class="rc-main"><b>${esc(m.short)}</b><span class="rc-fl">${esc((f.no||"")+(m.zone?" "+m.zone:""))}</span><span class="rc-st"><span class="dot ${s.cat}"></span>${esc(txt)}</span>${st?`<span class="stale-badge" title="${esc(staleText(st))}">stale · ${esc(staleText(st))}</span>`:""}</span></button>`;}).join("")}</div>`;}
function bindRosterCards(root){(root||document).querySelectorAll(".rcard[data-m]").forEach(b=>b.onclick=e=>{e.stopPropagation();openMember(b.dataset.m);});}
function scheduleMissingHTML(){const ms=(D&&D.scheduleMissing)||[];
  return `<div class="sched-miss${ms.length?" has-miss":""}" style="margin-top:6px;font-size:11.5px">排程缺漏（scheduleMissing）：${ms.length?ms.map(x=>esc((x.chip?x.chip+" ":"")+x.what+"（時間缺）")).join("、"):"0 項（schedule.json 每項都有時間）"}</div>`;}
function musicCardHTML(){const m=RM.music;if(!m)return"";const s=memberState("music"),c=(D.cards||{}).music||{},ds=(D.deptState||{}).music;
  return `<div class="card music-zone" id="music-card"><h2>5F 音樂角 · ${esc(m.name)}</h2>${floorBriefHTML("音樂部門在 5F 美術部的子區（音樂角）。"+(ds&&ds.at?"STATE 更新 "+String(ds.at).slice(5).replace("-","/")+"。":"目前無狀態檔。"))}${keyCardsHTML([{v:s.cat==="work"?"工作中":(s.cat==="paused"?"暫停":"待命"),l:"狀態",note:noemo(s.text)||"無狀態"},{v:"ch01–03",l:"原創 BGM",note:"已交，待接入／待試聽"}])}<div class="muted" style="margin-top:6px">剛完成：${esc(noemo(c.recent)||"無狀態")}</div>${rosterCardsHTML(["music"])}</div>`;}


function fmtSignedPct(v, digits){
  if(v==null||v==="") return "缺";
  const n=Number(v);
  if(!Number.isFinite(n)) return "缺";
  const d=digits==null?2:digits;
  return (n>0?"+":"")+n.toFixed(d)+"%";
}
function benchPeriodText(p){
  p=p||((D&&D.trade&&D.trade.perf)||{});
  const label=p.benchmarkPeriodLabel||"";
  const start=p.benchmarkStart||"2026-10-29";
  const end=p.benchmarkEnd||"";
  const md=s=>{s=String(s||"").slice(0,10); if(!/^\d{4}-\d{2}-\d{2}$/.test(s)) return ""; return String(Number(s.slice(5,7)))+"/"+String(Number(s.slice(8,10)));};
  const a=label||((md(start)&&md(end))?(md(start)+"–"+md(end)):md(start));
  const b=md(end);
  if(a && b) return a+"，0050 資料至 "+b;
  if(a) return a;
  return "起算日缺";
}
function publicPerfGridHTML(p){
  p=p||((D&&D.trade&&D.trade.perf)||{});
  const tw=p.twEquityReturnPct!=null?p.twEquityReturnPct:p.equityReturnPct;
  const cr=p.cryptoEquityReturnPct;
  const bh=p.benchmark0050ReturnPct;
  const tone=v=>{const n=Number(v); if(!Number.isFinite(n)) return ""; return n<0?"dn":(n>0?"up":"");};
  const cell=(k,v,digits,key)=>{
    const txt=fmtSignedPct(v,digits);
    const kind=txt==="缺"?"text":"num";
    return `<div class="tokyo-perf-item" data-key="${esc(key||("perf-"+k))}" data-kind="${kind}" data-target="${esc(txt)}"><span class="k">${esc(k)}</span><span class="v ${tone(v)}">${esc(txt)}</span></div>`;
  };
  return `<div class="tokyo-perf">
    <div class="tokyo-perf-hd">整體報酬</div>
    <div class="tokyo-perf-grid">
      ${cell(p.twEquityReturnLabel||"台股", tw, 2, "perf-tw")}
      ${cell(p.cryptoEquityReturnLabel||"幣圈", cr, 2, "perf-crypto")}
      ${cell("0050 同期", bh, 1, "perf-0050")}
    </div>
    <p class="tokyo-perf-period">${esc(benchPeriodText(p))}。公開頁不列逐檔價格、停損、目標或候選。模擬結果，非投資建議。</p>
    ${p.liveDataNote?`<p class="tokyo-perf-period">${esc(p.liveDataNote)}（台北時間）</p>`:""}
  </div>`;
}
function publicTradeHTML(){
  return `<div class="public-trade"><h2>交易室</h2>${publicPerfGridHTML()}<p class="tokyo-note">明細請看私人頁（需 Tailscale）。東京主機狀態見樓層中央。時間為台北時間。</p></div>`;
}

function tradeSummaryHTML(){
  const t=(D&&D.trade&&D.trade.tokyo)||{};
  const markets=t.markets||{};
  const order=["tw","us","mtx","crypto"];
  const cards=order.map(id=>tokyoMarketCard(markets[id]||{id,name:({tw:"台股",us:"美股",mtx:"台指期",crypto:"幣圈"})[id],state:"not_started",stateLabel:"尚未開始"})).join("");
  const asOf=tokyoTimeText(t.asOf||(t.host||{}).heartbeatAt, true);
  const line=(t.available!==false&&(t.asOf||(t.host||{}).heartbeatAt))?("東京狀態更新時間 "+asOf):"東京主機資料缺";
  return `<div class="public-trade"><h4>東京狀態摘要</h4><div class="muted">${esc(line)}（台北時間）</div>
    <div class="tokyo-markets">${cards}</div>${publicPerfGridHTML()}
    ${tradeMtxBookHTML()}
    ${tokyoPrivateEntryHTML()}
    <p class="tokyo-note">模擬結果，非投資建議。時間為台北時間。</p></div>`;
}
function tokyoTimeText(s, withSec, forceDate){
  if(!s) return "缺";
  const t=typeof parseTPSec==="function"?parseTPSec(s):parseTP(s);
  if(isNaN(t)) return "缺";
  const d=new Date(t+8*3600e3); // parse 結果已是 UTC 毫秒，對應台北牆鐘用 +8 顯示
  const now=tpNow();
  const same=d.getUTCFullYear()===now.getUTCFullYear()&&d.getUTCMonth()===now.getUTCMonth()&&d.getUTCDate()===now.getUTCDate();
  let hh=String(d.getUTCHours()).padStart(2,"0")+":"+String(d.getUTCMinutes()).padStart(2,"0");
  if(withSec) hh+=":"+String(d.getUTCSeconds()).padStart(2,"0");
  if(same&&!forceDate) return hh;
  return (d.getUTCMonth()+1)+"/"+d.getUTCDate()+" "+hh;
}
function tokyoTimeCompact(s){
  if(!s) return "缺";
  const t=typeof parseTPSec==="function"?parseTPSec(s):parseTP(s);
  if(isNaN(t)) return "缺";
  const d=new Date(t+8*3600e3);
  const now=typeof tpNow==="function"?tpNow():new Date(Date.now()+8*3600e3);
  const same=d.getUTCFullYear()===now.getUTCFullYear()&&d.getUTCMonth()===now.getUTCMonth()&&d.getUTCDate()===now.getUTCDate();
  const hh=String(d.getUTCHours()).padStart(2,"0")+":"+String(d.getUTCMinutes()).padStart(2,"0");
  if(same) return hh;
  return (d.getUTCMonth()+1)+"/"+d.getUTCDate()+" "+hh;
}

function tokyoUptimeText(sec){
  if(sec==null||!isFinite(sec)||sec<0) return "缺";
  sec=Math.floor(sec);
  const d=Math.floor(sec/86400), h=Math.floor((sec%86400)/3600), m=Math.floor((sec%3600)/60);
  if(d>=1) return d+" 天 "+h+" 小時";
  if(h>=1) return h+" 小時 "+m+" 分";
  return m+" 分";
}
function tokyoMemoryText(mem){
  if(!mem||mem.used_mib==null||mem.total_mib==null) return "缺";
  return mem.used_mib+"／"+mem.total_mib+" MiB";
}
function tokyoStateInfo(state){
  if(state==="running") return {cls:"running", label:"運行中", shape:"dot"};
  if(state==="stopped") return {cls:"stopped", label:"已停止", shape:"square"};
  return {cls:"not-started", label:"尚未開始", shape:"dash"};
}
// #279：台股／台指期休市判斷（休市日讀 data.json marketCalendar，源自 data/market_calendar.json；不寫死日期）
// d：UTC 欄位＝台北牆鐘的 Date（同 tpNow()）。回傳 null＝今天有開盤；否則 {closed,label,reason,next}
function marketClosedInfo(id, d, cal){
  cal=cal||{};
  const mk=cal.markets||["tw","mtx"];
  if(!id||mk.indexOf(id)<0||!d||isNaN(d.getTime())) return null;
  const ds=x=>x.toISOString().slice(0,10);
  const why=x=>{const k=ds(x), wd=x.getUTCDay();
    const ty=(cal.typhoon||{})[k]; if(ty) return (typeof ty==="string"&&ty)||"颱風停止交易";
    const h=(cal.holidays||{})[k]; if(h) return String(h);
    return wd===6?"週六":(wd===0?"週日":"");};
  const r=why(d);
  if(!r) return null;
  if(id==="mtx"){ // 夜盤：前一交易日 15:00 起到今天 05:00 前仍在交易
    const ns=((cal.nightSession||{}).mtx||{}).to||"05:00"; const hm2=ns.split(":").map(Number);
    if(d.getUTCHours()*60+d.getUTCMinutes()<hm2[0]*60+(hm2[1]||0) && !why(new Date(d.getTime()-864e5))) return null;
  }
  let nx=new Date(d.getTime()); for(let i=0;i<20;i++){nx=new Date(nx.getTime()+864e5); if(!why(nx)) break;}
  const next=(nx.getUTCMonth()+1)+"/"+nx.getUTCDate()+"（"+"日一二三四五六"[nx.getUTCDay()]+"）";
  return {closed:true,label:"休市",reason:r,next};
}
function tokyoMarketCard(m){
  const cz=marketClosedInfo(m&&m.id, tpNow(), (typeof D!=="undefined"&&D&&D.marketCalendar)||{});
  // P153：台指期在東京沒有盤中版，日K模擬在本機跑；註明並連到交易室台指期帳，免得「尚未開始」看起來像壞掉
  const isMtx=(m&&m.id)==="mtx";
  const mtxLocal=isMtx&&!(m&&m.state==="running");
  const mtxExtra=isMtx?`${mtxLocal?'<p class="tokyo-mkt-note">日K模擬在本機跑，東京沒有盤中版</p>':""}<a class="tokyo-mkt-link" href="#trade-mtx" data-trade-mkt="mtx">看台指期帳</a>`:"";
  if(cz){
    return `<article class="tokyo-mkt closed" data-market="${esc((m&&m.id)||"")}">
    <header class="tokyo-mkt-hd"><span class="tokyo-mkt-name">${esc((m&&m.name)||"缺")}</span>
      <span class="tokyo-state closed"><i data-shape="bar" aria-hidden="true"></i>休市</span>
    </header>
    <dl class="tokyo-dl">
      <div><dt>今天</dt><dd>${esc(cz.reason)}</dd></div>
      <div><dt>下個交易日</dt><dd>${esc(cz.next)}</dd></div>
      <div><dt>今日斷線</dt><dd>不計</dd></div>
    </dl>${mtxExtra}
  </article>`;
  }
  const st=tokyoStateInfo(m&&m.state);
  if(mtxLocal&&m.state!=="stopped"){
    return `<article class="tokyo-mkt not-started" data-market="mtx">
    <header class="tokyo-mkt-hd"><span class="tokyo-mkt-name">${esc((m&&m.name)||"台指期")}</span>
      <span class="tokyo-state not-started"><i data-shape="dash" aria-hidden="true"></i>本機日K模擬</span>
    </header>${mtxExtra}
  </article>`;
  }
  const label=(m&&m.stateLabel)||st.label;
  const quote=(m&&m.state==="not_started")?"缺":tokyoTimeText(m&&m.lastQuoteAt);
  const beat=(m&&m.state==="not_started")?"缺":tokyoTimeText(m&&m.lastHeartbeatAt);
  const gaps=(m&&m.state==="not_started")?"缺":(m&&m.todayGaps==null?"缺":String(m.todayGaps));
  const name=(m&&m.name)||"缺";
  return `<article class="tokyo-mkt ${st.cls}" data-market="${esc((m&&m.id)||"")}">
    <header class="tokyo-mkt-hd"><span class="tokyo-mkt-name">${esc(name)}</span>
      <span class="tokyo-state ${st.cls}"><i data-shape="${st.shape}" aria-hidden="true"></i>${esc(label)}</span>
    </header>
    <dl class="tokyo-dl">
      <div><dt>最後報價</dt><dd>${esc(quote)}</dd></div>
      <div><dt>最後心跳</dt><dd>${esc(beat)}</dd></div>
      <div><dt>今日斷線</dt><dd>${esc(gaps)}</dd></div>
    </dl>${mtxExtra}
  </article>`;
}
// P153：交易室摘要裡的台指期帳（公開頁讀 perf.mtxBook；私人頁讀 marketsBooks.mtx）
function tradeMtxBookHTML(){
  const tr=(typeof D!=="undefined"&&D&&D.trade)||{};
  const mb=tr.marketsBooks||(tr.perf&&tr.perf.marketsBooks)||{};
  const b=(mb&&mb.mtx)||(tr.perf&&tr.perf.mtxBook)||{};
  const num=v=>(v==null||v===""||!isFinite(Number(v)))?null:Number(v);
  const note='<p class="tokyo-note">日K模擬在本機跑，東京沒有盤中版。模擬結果，非投資建議。</p>';
  let body;
  if(!b.started){
    body=`<p class="muted">日K模擬在本機跑，東京沒有盤中版；目前還沒有成交紀錄。</p>`;
  }else{
    const r=num(b.equityReturnPct);
    const rTxt=r==null?"缺":((r>0?"+":"")+r+"%");
    body=`<dl class="tokyo-dl">
      <div><dt>持倉</dt><dd>${esc(String(num(b.positionCount)||0))} 筆</dd></div>
      <div><dt>已平倉</dt><dd>${esc(String(num(b.closedTrades)||0))} 筆</dd></div>
      <div><dt>累計報酬</dt><dd>${esc(rTxt)}</dd></div>
    </dl>${note}`;
  }
  return `<section class="tokyo-mtx-book" id="trade-mtx" aria-label="台指期帳"><h4>台指期帳（本機日K模擬）</h4>${body}</section>`;
}
// 點「看台指期帳」：打開交易室並捲到台指期帳；私人頁交易室篩選同步切到台指期
if(typeof document!=="undefined"&&document.addEventListener){
  document.addEventListener("click",e=>{
    const a=e.target&&e.target.closest&&e.target.closest("[data-trade-mkt]");
    if(!a) return;
    e.preventDefault(); e.stopPropagation();
    const mkt=a.dataset.tradeMkt||"mtx";
    posMktFilter=mkt;
    if(!document.querySelector("#sheetbody #trade-"+mkt)) openFloor("trade");
    const tgt=document.querySelector("#sheetbody #trade-"+mkt)||document.getElementById("trade-"+mkt);
    if(tgt&&tgt.scrollIntoView) tgt.scrollIntoView({block:"start",behavior:reduceMotion()?"auto":"smooth"});
  },true);
}
function tokyoPctText(v){
  if(v==null||v==="") return "缺";
  const n=Number(v);
  if(!isFinite(n)) return "缺";
  return n+"%";
}
function tokyoAsOfStale(t){
  const ts=typeof parseTPSec==="function"?parseTPSec(t&&t.asOf):parseTP(t&&t.asOf);
  if(isNaN(ts)) return true;
  return (Date.now()-ts)>7*60*1000;
}
function reduceMotion(){
  return typeof matchMedia==="function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function interpolateAnimText(fromText,toText,t){
  const re=/-?\d+(?:\.\d+)?/g;
  const toNums=[...String(toText).matchAll(re)];
  const fromNums=[...String(fromText||"").matchAll(re)].map(m=>Number(m[0]));
  let i=0,last=0,out="";
  for(const m of toNums){
    const dest=Number(m[0]);
    const start=Number.isFinite(fromNums[i])?fromNums[i]:0;
    const cur=start+(dest-start)*t;
    const dec=(m[0].split(".")[1]||"").length;
    const s=dec>0?cur.toFixed(dec):String(Math.round(cur));
    out+=String(toText).slice(last,m.index)+s;
    last=m.index+m[0].length;
    i++;
  }
  return out+String(toText).slice(last);
}
const tokyoAnimPrev={};
const tokyoAnimGen={};
function animateTokyoValues(root){
  if(!root) return;
  const items=root.querySelectorAll("[data-key][data-target]");
  const reduced=typeof reduceMotion==="function" && reduceMotion();
  items.forEach(item=>{
    const key=item.getAttribute("data-key");
    const kind=item.getAttribute("data-kind")||"text";
    const to=item.getAttribute("data-target")||"";
    const val=item.querySelector(".v")||item;
    const prev=Object.prototype.hasOwnProperty.call(tokyoAnimPrev,key)?tokyoAnimPrev[key]:null;
    if(prev===to){
      val.textContent=to;
      return;
    }
    tokyoAnimPrev[key]=to;
    const gen=(tokyoAnimGen[key]||0)+1;
    tokyoAnimGen[key]=gen;
    const first=prev==null;
    if(reduced || kind!=="num" || to==="缺"){
      val.textContent=to;
      if(!reduced && kind!=="num"){
        item.classList.remove("is-flash");
        void item.offsetWidth;
        item.classList.add("is-flash");
      }
      return;
    }
    const from=first?"0":prev;
    const dur=700;
    const t0=performance.now();
    const step=now=>{
      if(tokyoAnimGen[key]!==gen) return;
      const p=Math.min(1,(now-t0)/dur);
      const e=1-Math.pow(1-p,3);
      val.textContent=interpolateAnimText(from,to,e);
      if(p<1) requestAnimationFrame(step);
      else val.textContent=to;
    };
    val.textContent=interpolateAnimText(from,to,0);
    requestAnimationFrame(step);
  });
}

function tokyoServiceRunning(s){
  if(!s) return null;
  if(s.running===true||s.active===true) return true;
  if(s.running===false||s.active===false) return false;
  return null;
}
function tokyoPublicServices(list){
  const hide={
    "qingfeng-intraday-watchdog":1,"intraday-watchdog":1,"watchdog":1,
    "qingfeng-p22-cleanup":1,"p22-cleanup":1,
    "盤中看守":1,"定期清理":1
  };
  const svcs=(Array.isArray(list)?list:[]).filter(s=>{
    const id=String((s&&s.id)||(s&&s.name)||"").toLowerCase();
    const label=String((s&&s.label)||"");
    return !hide[id] && !hide[label];
  });
  return svcs.length?svcs:[{label:"盤中交易",running:null,startedAt:null}];
}
function tokyoServiceKind(s){
  const type=String((s&&(s.type||s.Type))||"").toLowerCase();
  if(type==="oneshot"||type==="timer"||type==="oneshot-timer") return "oneshot";
  if(type==="resident"||type==="simple"||type==="notify"||type==="service") return "resident";
  const id=String((s&&s.id)||(s&&s.name)||"").toLowerCase().replace(/\.service$/,"");
  const label=String((s&&s.label)||"");
  const oneshot={
    "qingfeng-dailybars-tw":1,"dailybars-tw":1,"台股日K":1,
    "qingfeng-dailybars-crypto":1,"dailybars-crypto":1,"幣圈日K":1,
    "qingfeng-tokyo-status":1,"tokyo-status":1,"主機狀態":1,
    "qingfeng-tokyo-site-push":1,"tokyo-site-push":1,"網站更新":1,
    "qingfeng-special-lists":1,"special-lists":1,"處置名單":1,
    "qingfeng-inst-slim":1,"inst-slim":1,"法人資料":1,
    "qingfeng-okx-funding":1,"okx-funding":1,"資金費率":1,
    "qingfeng-disk-watermark":1,"disk-watermark":1,"磁碟水位":1,
    "qingfeng-raw-retention":1,"raw-retention":1,"原始檔壓縮":1
  };
  if(oneshot[id]||oneshot[label]) return "oneshot";
  return "resident";
}
function tokyoResultIsSuccess(s){
  const r=s&&(s.result!=null?s.result:s.Result);
  if(r==null||r==="") return null;
  const t=String(r).toLowerCase().trim();
  if(t==="success"||t==="ok"||t==="0"||t==="true"||t==="succeeded"||t==="exit:0"||t==="exit-code 0") return true;
  return false;
}
function tokyoTpeMs(y,mo,da,h,mi){ return Date.UTC(y,mo,da,h-8,mi||0,0); }
function tokyoTpeParts(ms){
  const d=new Date(ms+8*3600e3);
  return {y:d.getUTCFullYear(),mo:d.getUTCMonth(),da:d.getUTCDate(),h:d.getUTCHours(),mi:d.getUTCMinutes(),wd:d.getUTCDay()};
}
function tokyoOneshotKey(s){
  const id=String((s&&s.id)||(s&&s.name)||"").toLowerCase().replace(/\.service$/,"");
  const label=String((s&&s.label)||"");
  if(id==="qingfeng-dailybars-tw"||id==="dailybars-tw"||label==="台股日K") return "tw-bars";
  if(id==="qingfeng-dailybars-crypto"||id==="dailybars-crypto"||label==="幣圈日K") return "crypto-bars";
  if(id==="qingfeng-tokyo-status"||id==="tokyo-status"||label==="主機狀態") return "status";
  if(id==="qingfeng-tokyo-site-push"||id==="tokyo-site-push"||label==="網站更新") return "site-push";
  if(id==="qingfeng-special-lists"||id==="special-lists"||label==="處置名單") return "special-lists";
  if(id==="qingfeng-inst-slim"||id==="inst-slim"||label==="法人資料") return "inst-slim";
  if(id==="qingfeng-okx-funding"||id==="okx-funding"||label==="資金費率") return "okx-funding";
  if(id==="qingfeng-disk-watermark"||id==="disk-watermark"||label==="磁碟水位") return "disk-watermark";
  if(id==="qingfeng-raw-retention"||id==="raw-retention"||label==="原始檔壓縮") return "raw-retention";
  return "oneshot";
}
function tokyoLastExpectedMs(key, nowMs){
  const p=tokyoTpeParts(nowMs);
  const dailySlots={
    "crypto-bars":[[8,5]],
    "okx-funding":[[16,5],[8,5],[0,5]],
    "raw-retention":[[0,40]]
  };
  if(dailySlots[key]){
    let t=nowMs;
    for(let i=0;i<3;i++){
      const q=tokyoTpeParts(t);
      for(const sl of dailySlots[key]){
        const cand=tokyoTpeMs(q.y,q.mo,q.da,sl[0],sl[1]);
        if(nowMs>=cand) return cand;
      }
      t=tokyoTpeMs(q.y,q.mo,q.da,0,0)-1000;
    }
  }
  const wdSlots={
    "tw-bars":[[17,30],[14,10]],
    "special-lists":[[21,20],[18,20]],
    "inst-slim":[[21,25],[18,25]]
  };
  if(wdSlots[key]){
    let t=nowMs;
    for(let i=0;i<12;i++){
      const q=tokyoTpeParts(t);
      if(q.wd>=1&&q.wd<=5){
        for(const sl of wdSlots[key]){
          const cand=tokyoTpeMs(q.y,q.mo,q.da,sl[0],sl[1]);
          if(nowMs>=cand) return cand;
        }
      }
      t=tokyoTpeMs(q.y,q.mo,q.da,0,0)-1000;
    }
  }
  return null;
}
function tokyoOneshotOverdue(s, nowMs){
  nowMs=nowMs==null?Date.now():nowMs;
  const key=tokyoOneshotKey(s);
  const ref=(s&&s.finishedAt)||(s&&s.startedAt);
  const ts=typeof parseTPSec==="function"?parseTPSec(ref):NaN;
  if(key==="status"||key==="site-push"){
    const slack=15*60*1000;
    if(isNaN(ts)) return true;
    return (nowMs-ts)>slack;
  }
  if(key==="disk-watermark"){
    const slack=30*60*1000;
    if(isNaN(ts)) return true;
    return (nowMs-ts)>slack;
  }
  const expected=tokyoLastExpectedMs(key, nowMs);
  if(expected==null) return false;
  const slack=2*3600*1000;
  if(nowMs<expected+slack) return false;
  if(isNaN(ts)) return true;
  return ts<expected-60*1000;
}
function tokyoServicePresentation(s){
  const kind=tokyoServiceKind(s);
  const running=tokyoServiceRunning(s);
  const since=s&&s.startedAt?tokyoTimeText(s.startedAt,true,true):"缺";
  const resultOk=tokyoResultIsSuccess(s);
  if(kind==="oneshot"){
    const exitRaw=s&&(s.execMainStatus!=null?s.execMainStatus:s.ExecMainStatus);
    const exitBad=exitRaw!=null&&exitRaw!==""&&Number(exitRaw)!==0;
    const timerOff=s&&s.timerActive===false;
    const backendFail=s&&s.status==="fail";
    const overdue=tokyoOneshotOverdue(s);
    if(resultOk===false||exitBad||timerOff||overdue||backendFail){
      const lbl=(resultOk===false||exitBad)?"失敗":(timerOff?"排程停用":(overdue?"逾期":((s&&s.statusLabel)||"失敗")));
      return {status:lbl,cls:"stopped",shape:"square",timeLabel:"最近執行",value:since,bad:true};
    }
    if(s&&(s.nextRunAt||s.status==="ok"||resultOk===true)){
      let okLbl="";
      if(s.statusLabel&&String(s.statusLabel).startsWith("已完成")) okLbl=String(s.statusLabel);
      else if(s.nextRunAt) okLbl="已完成（下次 "+tokyoTimeCompact(s.nextRunAt)+"）";
      else okLbl="已完成";
      return {status:okLbl,cls:"running",shape:"dot",timeLabel:"下次排程",value:okLbl,bad:false};
    }
    if(since==="缺"){
      return {status:"缺",cls:"not-started",shape:"dash",timeLabel:"最近執行",value:"缺",bad:false};
    }
    return {status:"已執行",cls:"executed",shape:"bar",timeLabel:"最近執行",value:since,bad:false};
  }
  if(running===true) return {status:"在跑",cls:"running",shape:"dot",timeLabel:null,value:since,bad:false};
  if(running===false) return {status:"未在跑",cls:"stopped",shape:"square",timeLabel:null,value:since,bad:true};
  return {status:"缺",cls:"not-started",shape:"dash",timeLabel:null,value:since,bad:false};
}
function tokyoOpsCard(key,label,value,opts){
  opts=opts||{};
  const kind=opts.kind||"text";
  const tone=opts.tone||"";
  const bad=!!opts.bad;
  const khtml=opts.rawLabel?label:esc(label);
  const vcls=["v"].concat(tone?[tone]:[]).concat(bad?["is-bad"]:[]);
  const sub=opts.sub?`<span class="tokyo-ops-sub">${esc(opts.sub)}</span>`:"";
  return `<div class="tokyo-perf-item tokyo-ops-item${bad?" is-bad":""}" data-key="${esc(key)}" data-kind="${esc(kind)}" data-target="${esc(value)}"><span class="k">${khtml}</span><span class="${vcls.join(" ")}">${esc(value)}</span>${sub}</div>`;
}
function tokyoDlRow(key,label,value,opts){
  opts=opts||{};
  const kind=opts.kind||"text";
  const tone=opts.tone||"";
  const bad=!!opts.bad;
  const vcls=["v"].concat(tone?[tone]:[]).concat(bad?["is-bad"]:[]);
  const ddcls=[tone,bad?"is-bad":""].filter(Boolean).join(" ");
  const prefix=opts.prefix||"";
  return `<div><dt>${esc(label)}</dt><dd class="${ddcls}" data-key="${esc(key)}" data-kind="${esc(kind)}" data-target="${esc(value)}">${prefix}<span class="${vcls.join(" ")}">${esc(value)}</span></dd></div>`;
}
function tokyoOpsMkt(id,title,status,rows,note){
  const st=status?`<span class="tokyo-state ${status.cls}"><i data-shape="${status.shape}" aria-hidden="true"></i>${esc(status.label)}</span>`:"";
  const foot=note?`<p class="tokyo-ops-note">${esc(note)}</p>`:"";
  return `<article class="tokyo-mkt${status?" "+status.cls:""}" data-ops="${esc(id)}"><header class="tokyo-mkt-hd"><span class="tokyo-mkt-name">${esc(title)}</span>${st}</header><dl class="tokyo-dl">${rows}</dl>${foot}</article>`;
}
function tokyoStateMark(view){
  return `<span class="tokyo-state ${view.cls}"><i data-shape="${view.shape}" aria-hidden="true"></i></span>`;
}
function tokyoOpsHTML(){
  const t=(D&&D.trade&&D.trade.tokyo)||{};
  const host=t.host||{};
  const v=t.version||{};
  const exp=t.exposure||{};
  const bak=t.backup||{};
  const hostRows=[
    tokyoDlRow("memory","記憶體",tokyoMemoryText(host.memory),{kind:"num"}),
    tokyoDlRow("uptime","已開機",tokyoUptimeText(host.uptimeSec),{kind:"num"}),
    tokyoDlRow("version","程式版本",v.tokyoCommit||"缺",{kind:"text"})
  ];
  const match=v.label||"缺";
  if(v.match===false){
    hostRows.push(tokyoDlRow("match","與本機",match,{kind:"text",tone:"warn"}));
  }else{
    hostRows.push(tokyoDlRow("match","與本機",match,{kind:"text",tone:v.match===true?"up":""}));
  }
  const hostNote=v.match===false?"本機主線與主機部署不同":"";
  const svcs=tokyoPublicServices(t.services);
  const residents=svcs.filter(s=>tokyoServiceKind(s)==="resident");
  const oneshots=svcs.filter(s=>tokyoServiceKind(s)!=="resident");
  const resViews=residents.map((s,i)=>{
    const view=tokyoServicePresentation(s);
    const time=s.startedAt?tokyoTimeCompact(s.startedAt):(view.value&&view.value!=="缺"?tokyoTimeCompact(s.startedAt):"缺");
    const key="svc-"+i+"-"+(s.label||i);
    return {s,view,row:tokyoDlRow(key,s.label||"程式",time,{kind:"time",bad:view.bad,prefix:tokyoStateMark(view)})};
  });
  const anyStopped=resViews.some(x=>x.view.bad||x.view.cls==="stopped");
  const allRunning=resViews.length && resViews.every(x=>x.view.cls==="running");
  const resStatus=anyStopped?{cls:"stopped",shape:"square",label:"未在跑"}:(allRunning?{cls:"running",shape:"dot",label:"在跑"}:{cls:"unknown",shape:"bar",label:"缺"});
  const oneViews=oneshots.map((s,i)=>{
    const view=tokyoServicePresentation(s);
    const time=s.startedAt?tokyoTimeCompact(s.startedAt):(view.value||"缺");
    const compact=time.includes(":")||time==="缺"?time:tokyoTimeCompact(s.startedAt);
    const key="oneshot-"+i+"-"+(s.label||i);
    if(view.cls==="running"){
      return {s,view,row:tokyoDlRow(key,s.label||"程式",view.status,{kind:"text",bad:false,prefix:tokyoStateMark(view)})};
    }
    if(view.bad){
      const errTxt=compact!=="缺"?(view.status+"（"+compact+"）"):view.status;
      return {s,view,row:tokyoDlRow(key,s.label||"程式",errTxt,{kind:"text",bad:true,prefix:tokyoStateMark(view)})};
    }
    return {s,view,row:tokyoDlRow(key,s.label||"程式",compact,{kind:"time",bad:view.bad})};
  });
  const anySchedBad=oneViews.some(x=>x.view.bad);
  const hasRichOneshot=oneViews.some(x=>x.s&&(x.s.nextRunAt||x.s.status==="ok"));
  const schedStatus=anySchedBad?{cls:"stopped",shape:"square",label:oneViews.some(x=>x.view.status==="失敗")?"失敗":(oneViews.some(x=>x.view.status==="排程停用")?"排程停用":"逾期")}:(hasRichOneshot?{cls:"running",shape:"dot",label:"正常"}:{cls:"executed",shape:"bar",label:"已執行"});
  const count=exp.count==null?"缺":(String(exp.count)+" 筆");
  const twUse=exp.twUsagePct==null?"缺":tokyoPctText(exp.twUsagePct);
  const crUse=exp.cryptoUsagePct==null?"缺":tokyoPctText(exp.cryptoUsagePct);
  const fill=t.lastFillAt?tokyoTimeCompact(t.lastFillAt):"缺";
  const acctRows=[
    tokyoDlRow("positions","持倉",count,{kind:exp.count==null?"text":"num"}),
    tokyoDlRow("capital-tw","台股資金",twUse,{kind:twUse==="缺"?"text":"num"}),
    tokyoDlRow("capital-crypto","幣圈資金",crUse,{kind:crUse==="缺"?"text":"num"}),
    tokyoDlRow("fill","最近成交",fill,{kind:"time"}),
    tokyoDlRow("sync","同步",bak.syncLabel||"缺",{kind:"text"}),
    tokyoDlRow("backup","備份",bak.backupLabel||"缺",{kind:"text",bad:bak.backupOk===false})
  ];
  const cards=[
    tokyoOpsMkt("host","主機",null,hostRows.join(""),hostNote),
    tokyoOpsMkt("residents","常駐服務",resStatus,resViews.map(x=>x.row).join("")),
    tokyoOpsMkt("schedule","排程",schedStatus,oneViews.map(x=>x.row).join("")),
    tokyoOpsMkt("accounts","帳務",null,acctRows.join(""),bak.backupDetail||"")
  ].join("");
  const pending=[];
  if(v.note) pending.push(v.note);
  if(t.servicesNote) pending.push(t.servicesNote);
  let pendingText="";
  if(pending.length===2 && pending[0].includes("等部署後") && pending[1].includes("等部署後"))
    pendingText="版本與各程式重啟時間待主機回報（等部署後）";
  else pendingText=pending.join("；");
  const pendingNote=pendingText?`<p class="tokyo-ops-note">${esc(pendingText)}</p>`:"";
  const staleNow=typeof tokyoAsOfStale==="function"?tokyoAsOfStale(t):false;
  const fallback=(staleNow&&t.fallbackNote)?`<p class="tokyo-ops-note">${esc(t.fallbackNote)}</p>`:"";
  return `<div class="tokyo-markets tokyo-ops-cards">${cards}</div>${pendingNote}${fallback}`;
}

function tokyoPrivateEntryHTML(){
  const t=(D&&D.trade&&D.trade.tokyo)||{};
  const p=t.privatePage||{};
  const url=p.url||"";
  const label=p.label||"打開私人頁（需 Tailscale）";
  if(!url) return `<div class="tokyo-private" role="note"><span>${esc(label)}</span></div>`;
  return `<a class="tokyo-private" href="${esc(url)}" rel="noopener noreferrer"><span>${esc(label)}</span></a>`;
}
function tokyoPanelHTML(){
  const t=(D&&D.trade&&D.trade.tokyo)||{};
  const host=t.host||{};
  const markets=t.markets||{};
  const order=["tw","us","mtx","crypto"];
  const cards=order.map(id=>tokyoMarketCard(markets[id]||{id,name:({tw:"台股",us:"美股",mtx:"台指期",crypto:"幣圈"})[id],state:"not_started",stateLabel:"尚未開始"})).join("");
  const stale=typeof tokyoAsOfStale==="function"?tokyoAsOfStale(t):(()=>{const ts=typeof parseTPSec==="function"?parseTPSec(t.asOf):parseTP(t.asOf);if(isNaN(ts))return true;return (Date.now()-ts)>7*60*1000;})();
  // #333 V8：過期時一律帶日期（備援檔曾停在 11/12 卻只顯示時間）
  const asOf=tokyoTimeText(t.asOf||host.heartbeatAt, true, stale);
  const mode=host.mode==="live"?"正式運行":"影子模擬中，尚未切換發訊";
  const avail=t.available!==false && (t.asOf||host.heartbeatAt);
  const built=(typeof D!=="undefined"&&D&&(D.updatedAt||D.builtAt))||"";
  const builtTxt=(stale&&built)?(" · 頁面建置 "+String(built)):"";
  const dataLine=avail?(stale?("資料過期 · 資料時間 "+asOf+builtTxt):("更新時間 "+asOf)):("主機資料缺");
  return `<div class="tokyo-host">
      <div class="tokyo-host-top">
        <div class="tokyo-host-title"><b>東京主機</b><span class="tokyo-mode">${esc(mode)}</span></div>
        <div class="tokyo-host-meta">${esc(dataLine)}</div>
      </div>
      ${tokyoOpsHTML()}
      ${tokyoPrivateEntryHTML()}
    </div>
    <div class="tokyo-markets">${cards}</div>
    <p class="tokyo-note">模擬結果，非投資建議。尚未在主機上即時跑的市場顯示「尚未開始」；台指期是本機日K模擬，東京沒有盤中版；台股、台指期遇週末、國定假日或颱風停止交易顯示「休市」。績效看下方「交易室」。時間為台北時間。</p>`;
}
function renderTokyoPanel(){
  const el=document.getElementById("tokyo-panel");
  if(!el) return;
  el.innerHTML=tokyoPanelHTML();
  if(typeof animateTokyoValues==="function") animateTokyoValues(el);
}

function renderFloors(){for(const f of FLOORS){const F=floorsEl[f.id],s=floorState(f);
  if(f.id==="trade"){ if(typeof renderTokyoPanel==="function") renderTokyoPanel(); continue; }
  const b=F.el.querySelector(".bubble");
  if(b){b.querySelector(".dot").className="dot "+s.cat;b.querySelector("b").textContent=s.label;b.querySelector(".t").textContent=noemo(s.text);}
  const fv=F.el.querySelector(".fviz"); if(fv) fv.innerHTML=D?floorVizHTML(f.id):"";
  if(f.id==="director"&&D){const a=usageAlert();F.el.classList.toggle("usage-alert",a.level==="red");F.el.classList.toggle("usage-warn",a.level==="yellow");F.el.classList.toggle("usage-stale",a.level==="gray");}}
  if(D&&D.game) document.querySelectorAll(".play-link").forEach(a=>{a.href=D.game.url;a.textContent="玩 "+(D.game.name||"RO Survivors");});
  if(typeof renderDeskSigns==="function") renderDeskSigns();
  for(const id in chars){const t=chars[id].btn.querySelector(".stale-tag");if(t){const st=staleOf(id);t.hidden=!st;chars[id].btn.classList.toggle("stale",!!st);if(st)t.title=staleText(st);}}
}
function chipOf(s){
  if(s.chip)return s.chip;
  if(s.who==="council")return"會議";
  if(s.who==="zhiya")return /補跑/.test(s.what||"")?"智雅補跑":"智雅建版";
  return SHORT[s.who]||NAMES[s.who]||"排程";
}
function auditForDisplay(s){
  const a=s.audit||{state:"缺",detail:"今天狀態尚未稽核。",kind:"unknown"};
  // 資料已帶排定+15分＋約30分執行窗；過窗不自動宣稱成功，須重新稽核。
  return nowMin()<=mm(s.waitUntil||s.from)&&["upcoming","unknown","waiting"].includes(a.kind)
    ? {...a,state:"時間窗內／等待中",kind:"waiting"} : a;
}
function scheduleAuditHTML(s){const a=auditForDisplay(s);
  return `<span class="schedule-state ${esc(a.kind||"unknown")}">${esc(a.state||"缺")}</span><span class="schedule-detail">${esc(a.detail||"")}</span>`;}
function timelineHTML(){
  const min=nowMin();
  const items=(D.schedule||[]).map(s=>{
    const a=mm(s.from),b=Math.max(mm(s.to),a+1);
    const soft=!!s.soft||/補跑|若尚未|若進度/.test(s.what||"");
    return{...s,a,b,soft,chip:chipOf(s)};
  }).sort((x,y)=>x.a-y.a||x.b-y.b);
  const S=6*60;
  let E=17*60;
  if(items.length) E=Math.max(E, Math.min(21*60, Math.max(...items.map(x=>x.b))+30));
  const span=E-S,pct=m=>((m-S)/span*100).toFixed(2)+"%";
  // 時間重疊或短 slot（min-width）視覺會撞時，分到不同 lane
  const minGap=Math.ceil(span*96/360);
  const laneEnds=[];
  items.forEach(it=>{
    const visEnd=Math.max(it.b,it.a+minGap);
    let lane=0;
    while(lane<laneEnds.length&&laneEnds[lane]>it.a)lane++;
    it.lane=lane;
    laneEnds[lane]=visEnd;
  });
  const nLane=Math.max(1,laneEnds.length);
  const rowH=30,baseTop=36,axisY=baseTop+11;
  const hTl=baseTop+nLane*rowH+22;
  let h=`<div class="tl" style="height:${hTl}px"><div class="axis" style="top:${axisY}px"></div>`;
  items.forEach(s=>{
    const cls=(min>=s.b?"past":(min>=s.a?"cur":""))+(s.soft?" soft":"");
    const top=baseTop+s.lane*rowH;
    const wPct=((s.b-s.a)/span*100);
    h+=`<div class="seg ${s.who} ${cls}" style="left:${pct(s.a)};width:max(${wPct.toFixed(2)}%,96px);top:${top}px;z-index:${3+s.lane}" title="${esc(s.from+"–"+s.to+" "+s.what)}"><span class="tm">${s.from}</span><span class="sg">${esc(s.chip)}</span></div>`;
  });
  if(min>=S&&min<=E)h+=`<div class="now${min>E-120?" r":""}" style="left:${pct(min)}"><span>現在 ${hm(tpNow())}</span></div>`;
  h+="</div>";
  h+=`<div class="schedule-audit-asof">色帶表示工作時段，不是執行證明；左右滑可看整日。今天狀態（人工稽核）：${esc((D.scheduleAudit||{}).asOf||"缺")}</div>`;
  const cur=items.filter(s=>min>=s.a&&min<s.b);
  const liveWork=Object.keys(SHORT).filter(i=>{const st=memberState(i);return st.live&&(st.cat==="work"||st.cat==="meet");});
  const names=[...new Set([...cur.map(s=>s.who==="council"?"全員會議（智雅主持）":(s.soft?s.chip:NAMES[s.who])),...liveWork.map(i=>NAMES[i])])];
  h+=`<div class="working">現在：${names.length?esc(names.join("、")):"無進行中時段（非失敗）"}</div>`;
  const fullList=`<ol class="schedule-status">${items.map(s=>`<li class="${esc(auditForDisplay(s).kind||"unknown")}"><span class="schedule-time">${esc(s.from)}</span><span><b>${esc(s.chip)}</b><span class="schedule-what">${esc(s.what)}</span>${scheduleAuditHTML(s)}</span></li>`).join("")}</ol>`
    +scheduleMissingHTML()
    +((D.scheduleAudit||{}).method?`<div class="schedule-audit-method muted">${esc(D.scheduleAudit.method)}</div>`:"")
    +(D.scheduleNote?`<div class="muted sched-note" style="margin-top:6px;font-size:11.5px;line-height:1.4">${esc(D.scheduleNote)}</div>`:"");
  h+=`<details class="list-more"><summary>全日行程（${items.length}）</summary>${fullList}</details>`;
  return h;}
function roadmapHTML(){return '<div class="rm">'+D.roadmap.map(r=>`<div class="tr"><div class="hd"><span class="n">${r.n}</span>${esc(r.name)}<span class="st ${r.state}">${{doing:"進行中",todo:"未開始",blocked:"卡住"}[r.state]}</span></div><dl><dt>已完成</dt><dd>${esc(r.done)}</dd><dt>下一步</dt><dd>${esc(r.next)}</dd>${r.needYou?`<dt>${r.state==="blocked"?"卡在":"等你"}</dt><dd class="need">${esc(r.needYou.replace(/^無（(.*)）$/,"$1"))}</dd>`:""}</dl></div>`).join("")+"</div>";}
function progressHTML(){const b=D.backlog;const p=Math.round(b.done/b.total*100);return `<div class="bar"><i style="width:${p}%"></i></div><div class="barlbl"><span>已完成 ${b.done} 項（${p}%）</span><span>還剩 ${b.open} 項</span></div>${tiersHTML()}`;}
function tiersHTML(){const t=(D.backlog||{}).tiers;if(!t)return"";return `<div class="tiers"><span class="chip ok">本週目標 ${t.weekDone}/${t.week}</span><span class="chip mid">排隊中 ${t.queue}</span><span class="chip">長期 ${t.long}</span><span class="chip">已關閉 ${t.closed}</span></div>`;}
function ownerChip(o){return o?`<span class="own ${o==="工程"?"eng":"zy"}">${esc(o)}</span>`:"";}
function weekHTML(filter){const w=(D.backlog.week||[]).filter(x=>!filter||x.owner===filter);if(!w.length)return '<div class="muted">本週沒有指派的項目</div>';
  return `<ol class="wk">${w.map(x=>`<li class="${x.done?"dn":""}">${ownerChip(x.owner)}<b>${esc(x.text)}</b>${x.done?' <span class="chip ok">完成</span>':""}<div class="muted">${esc(x.detail)}</div></li>`).join("")}</ol>`;}
function queueHTML(filter,max){const q=(D.backlog.queue||[]).filter(x=>!filter||x.owner===filter);const sh=q.slice(0,max||99);
  return `<ul class="qu">${sh.map(x=>`<li>${ownerChip(x.owner)}${x.sev?`<span class="sev ${x.sev==="🔴"?"s1":x.sev==="🟠"?"s2":"s3"}"><i></i></span>`:""}${esc(x.text)}</li>`).join("")}</ul>${q.length>sh.length?`<div class="muted">還有 ${q.length-sh.length} 項</div>`:""}`;}
function deptToneLabel(tone){
  return tone==="red"?"紅":tone==="yellow"?"黃":"綠";
}
function ringHTML(done, total){
  if(done==null||total==null||total==="缺"||done==="缺"||!(+total)){
    return `<div class="meter-card"><div class="meter-k">布告欄</div><div class="meter-v">缺</div></div>`;
  }
  const d=+done, n=+total, p=Math.round(d/n*100);
  const ang=Math.max(0,Math.min(100,p))*3.6;
  return `<div class="meter-card meter-ring-wrap"><div class="meter-k">布告欄</div><div class="ring" style="--ang:${ang}deg" aria-label="布告欄完成率 ${p}%"><span class="ring-num">${p}%</span></div><div class="meter-sub">${d}/${n} 已完成</div></div>`;
}
function usageBarsHTML(){
  const wall=(D&&D.deptWall)||{};
  const prefer=["提案","會議","遊戲提交"];
  const all=wall.usageBars||[];
  const bars=prefer.map(l=>all.find(b=>b.label===l)).filter(Boolean);
  const show=bars.length?bars:all.slice(0,3);
  if(!show.length) return `<div class="meter-card"><div class="meter-k">用量</div><div class="meter-v">缺</div></div>`;
  return `<div class="meter-card"><div class="meter-k">用量</div>${show.map(b=>{
    const cap=+b.cap||0, used=+b.used||0, pct=cap?Math.min(100,Math.round(used/cap*100)):0;
    const tone=pct>=90?"red":pct>=70?"yellow":"green";
    return `<div class="ubar tone-${tone}"><span class="ubar-l">${esc(b.label)} ${used}/${cap}</span><span class="ubar-track" aria-hidden="true"><i style="width:${pct}%"></i></span></div>`;
  }).join("")}</div>`;
}
function skillsTotalHTML(){
  const n=((D&&D.deptWall)||{}).skillTotal;
  const v=(n==null||n==="缺")?"缺":String(n);
  return `<button type="button" class="meter-card meter-skills" id="open-skills" aria-label="查看全部 ${esc(v)} 個技能"><div class="meter-k">技能</div><div class="meter-v">${esc(v)}</div><div class="meter-sub">點進去看內容</div></button>`;
}

function weeklySkillsHTML(deptFilter){
  const root=(D&&D.weeklySkills)||{};
  const all=root.depts||[];
  let names=null;
  if(deptFilter!=null&&deptFilter!==""){
    names=Array.isArray(deptFilter)?deptFilter.slice():[deptFilter];
  }
  const depts=names?all.filter(d=>names.includes(d.name)):all;
  const shown=depts.filter(d=>((d.items||[]).length)||d.opsCount);
  const quiet=depts.filter(d=>!((d.items||[]).length)&&!d.opsCount).map(d=>d.name);
  const win=root.windowStart&&root.windowEnd
    ? `${String(root.windowStart).slice(5).replace("-","/")}–${String(root.windowEnd).slice(5).replace("-","/")}`
    :"近 7 天";
  const itemHTML=it=>{
    const st=it.status||"";
    const cls=st==="已上線"?"live":(st==="等東京部署才生效"?"wait":"");
    const det=it.detail||{};
    const bits=[
      det.id!=null?`工單 #${det.id}`:"",
      det.title||"",
      det.done?`完成日 ${det.done}`:""
    ].filter(Boolean);
    const fold=bits.length?detailFoldHTML("詳細", `<div class="skill-detail">${bits.map(x=>`<div>${esc(x)}</div>`).join("")}</div>`):"";
    return `<div class="skill-item"><p>${esc(it.plain||"")}</p>${st?`<span class="skill-status ${cls}"><i class="skill-mark" aria-hidden="true"></i>${esc(st)}</span>`:""}${fold}</div>`;
  };
  const body=shown.map(d=>{
    const items=(d.items||[]).map(itemHTML).join("");
    const ops=d.opsLine?`<p class="skill-ops">${esc(d.opsLine)}</p>`:"";
    const title=(names&&names.length===1)?"":`<h3>${esc(d.name)}</h3>`;
    return `<section class="skill-dept">${title}${items}${ops}</section>`;
  }).join("");
  const quietLine=(!names&&quiet.length)?`<p class="skill-empty">${esc(quiet.join("、"))}這週沒有新的看得見本事</p>`:"";
  if(!shown.length){
    return `<aside class="skill-memo" aria-label="這週新本事"><h2>這週新本事</h2><p class="skill-memo-sub">近 7 天做好、你會感覺到的改變（${esc(win)}）</p><p class="skill-empty">這週沒有新的看得見本事</p></aside>`;
  }
  return `<aside class="skill-memo" aria-label="這週新本事"><h2>這週新本事</h2><p class="skill-memo-sub">近 7 天做好、你會感覺到的改變（${esc(win)}）</p>${body}${quietLine}</aside>`;
}
function deptBlocksHTML(){
  const depts=((D&&D.deptWall)||{}).depts||[];
  if(!depts.length) return `<div class="muted">部門積木缺</div>`;
  return `<div class="dept-wall" id="dept-wall">${depts.map(d=>{
    const open=(d.open==null||d.open==="缺")?"缺":String(d.open);
    const sk=(d.skills==null||d.skills==="缺")?"缺":String(d.skills);
    const ck=d.checkin||"缺";
    const why=(d.tone&&d.tone!=="green"&&d.reason)?String(d.reason):"";
    const foot=why?`<span class="dw">${esc(why)}</span>`:`<span class="di">技能 ${esc(sk)}・${esc(ck)}</span>`;
    const whyAria=why?`，${esc(why)}`:"";
    return `<button type="button" class="dblk tone-${esc(d.tone||"green")}" data-dept="${esc(d.name)}" aria-expanded="false" aria-label="${esc(d.name)} 未完成 ${open}，${deptToneLabel(d.tone)}燈${whyAria}，技能 ${sk}，點名 ${ck}">
      <span class="dtop"><span class="dn">${esc(d.name)}</span><span class="dv">${esc(open)}</span></span>
      ${foot}
    </button>`;
  }).join("")}</div><div class="dept-panel" id="dept-panel" hidden></div>`;
}
function deptPanelHTML(d){
  if(!d) return "";
  const items=d.items||[];
  const sched=d.schedule||[];
  const skills=d.skillList||[];
  const board=items.length
    ? items.map(it=>`<div class="pline"><span class="pstat ${it.status==="卡住"||it.status==="逾期"?"no":"mid"}">${esc(it.status||"")}</span><span class="pid">#${esc(String(it.id||""))}</span><span class="ptask">${esc(it.task||"缺")}${it.due?` <span class="pdue">期限 ${esc(it.due)}</span>`:""}</span></div>`).join("")
    : `<div class="muted">沒有未完成事項</div>`;
  const trips=sched.length
    ? sched.map(s=>`<div class="pline"><span class="ptime">${esc(s.from||"")}–${esc(s.to||"")}</span><span class="ptask">${esc(s.what||"缺")}${s.soft?"（略過）":""}</span></div>`).join("")
    : `<div class="muted">今日無行程</div>`;
  const sk=skills.length
    ? skills.map(it=>skillRowHTML(it)).join("")
    : `<div class="muted skempty">尚無技能</div>`;
  const wait=d.waitWei?`<div class="pflag">等偉翔決定</div>`:"";
  const fatal=d.fatal?`<div class="pflag red">有致命紅燈</div>`:"";
  return `<div class="panel-hd"><div><b>${esc(d.name)}</b><span class="tone-tag tone-${esc(d.tone||"green")}">${deptToneLabel(d.tone)}燈 · 未完成 ${d.open==null?"缺":d.open}</span></div><button type="button" class="panel-close" id="dept-panel-close" aria-label="收合">收合</button></div>${wait}${fatal}${weeklySkillsHTML(d.name)}<h3>布告欄</h3>${board}<h3>今日行程</h3>${trips}<h3>技能（${skills.length}）</h3><div class="skills-list">${sk}</div>`;
}
function bindDeptWall(root){
  const wall=(root||document).querySelector("#dept-wall");
  const panel=(root||document).querySelector("#dept-panel");
  if(!wall||!panel) return;
  const depts=(((D&&D.deptWall)||{}).depts)||[];
  const by={}; depts.forEach(d=>{by[d.name]=d;});
  const close=()=>{
    panel.hidden=true; panel.innerHTML="";
    wall.querySelectorAll(".dblk").forEach(b=>{b.classList.remove("on"); b.setAttribute("aria-expanded","false");});
  };
  const open=name=>{
    const d=by[name]; if(!d) return;
    const already=wall.querySelector(`.dblk[data-dept="${CSS.escape(name)}"]`);
    if(already&&already.classList.contains("on")){ close(); return; }
    wall.querySelectorAll(".dblk").forEach(b=>{
      const on=b.dataset.dept===name;
      b.classList.toggle("on",on);
      b.setAttribute("aria-expanded", on?"true":"false");
    });
    panel.hidden=false;
    panel.innerHTML=deptPanelHTML(d);
    const c=$("#dept-panel-close"); if(c) c.onclick=e=>{e.preventDefault(); close();};
    panel.scrollIntoView({block:"nearest"});
  };
  wall.querySelectorAll(".dblk").forEach(b=>{
    b.onclick=()=>open(b.dataset.dept);
  });
}

function skillMeta(it){
  const bits=[];
  if(it&&it.dept) bits.push(it.dept);
  const used=(it&&it.used!=null)?it.used:0;
  const missed=(it&&it.missed!=null)?it.missed:0;
  bits.push("回報用過 "+used+" 次");
  bits.push("可能漏用 "+missed+" 次");
  return bits.join(" · ");
}
function skillRowHTML(it, body){
  it=it||{};
  const meta=skillMeta(it);
  const inner=body?`<div class="skbody">${esc(body)}</div>`:(it.body?`<div class="skbody">${esc(it.body)}</div>`:`<div class="skbody muted" data-sid="${esc(it.id||"")}">點開後載入完整內容</div>`);
  return `<details class="skitem" data-sid="${esc(it.id||"")}"><summary><span class="skname">${esc(it.name||"缺")}</span><span class="skwhen">${esc(it.when||"缺")}</span><span class="skmeta">${esc(meta)}</span></summary>${inner}</details>`;
}
let skillsCatalogCache=null;
function loadSkillsCatalog(){
  if(skillsCatalogCache) return Promise.resolve(skillsCatalogCache);
  return fetch("skills_catalog.json?t="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{skillsCatalogCache=j;return j;}).catch(()=>null);
}
function fillSkillBodies(root, cat){
  if(!root||!cat) return;
  const by={};
  (cat.skills||[]).forEach(s=>{if(s.id) by[s.id]=s; if(s.name) by[s.name]=s;});
  root.querySelectorAll("details.skitem").forEach(el=>{
    const sid=el.dataset.sid||"";
    const name=(el.querySelector(".skname")||{}).textContent||"";
    const hit=by[sid]||by[name];
    const box=el.querySelector(".skbody");
    if(hit&&box){ box.classList.remove("muted"); box.textContent=hit.body||"內文缺"; }
    if(hit){
      const meta=el.querySelector(".skmeta");
      if(meta) meta.textContent=skillMeta(hit);
    }
  });
}
function skillsCatalogHTML(cat){
  const skills=(cat&&cat.skills)||[];
  const gen=(cat&&cat.generatedAt)||"缺";
  const tz=(cat&&cat.timezone)||"台北時間";
  const total=cat&&cat.total!=null?cat.total:skills.length;
  const head=`<div class="skills-asof">目錄最後重建：${esc(gen)}（${esc(tz)}） · 共 ${esc(String(total))} 項 · 點技能展開完整內容</div>`;
  if(!skills.length) return `${head}<div class="muted skempty">尚無技能</div>`;
  const groups={};
  skills.forEach(s=>{
    const d=s.dept||"共用";
    (groups[d]=groups[d]||[]).push(s);
  });
  const order=["智雅","工程","美術","音樂","數值","監管","交易","公關","財會","共用"];
  const names=Object.keys(groups).sort((a,c)=>(order.indexOf(a)+99)-(order.indexOf(c)+99)||a.localeCompare(c,"zh"));
  const blocks=names.map(d=>{
    const items=groups[d];
    const body=items.map(it=>skillRowHTML(it, it.body||"內文缺")).join("");
    return `<details class="list-more skills-dept" open><summary>${esc(d)}（${items.length}）</summary><div class="skills-list">${body}</div></details>`;
  }).join("");
  return `${head}${blocks}`;
}
function openSkillsCatalog(){
  try{history.replaceState(null,"", "#skills");}catch(e){}
  openSheet(`<div class="skills-panel skills-catalog"><h2>技能目錄</h2><div id="skills-catalog-body">${skillsHTML()}</div></div>`);
  const host=$("#skills-catalog-body");
  loadSkillsCatalog().then(cat=>{
    const el=$("#skills-catalog-body");
    if(!el) return;
    if(cat&&(cat.skills||[]).length){ el.innerHTML=skillsCatalogHTML(cat); }
    else { fillSkillBodies(el, cat); }
  });
}

function skillsHTML(){
  const s=(D&&D.skills)||{};
  const gen=s.generatedAt||"缺";
  const tz=s.timezone||"台北時間";
  const total=s.total;
  const groups=s.groups||[];
  const head=`<div class="skills-asof">目錄最後重建：${esc(gen)}（${esc(tz)}）${total!=null?` · 共 ${esc(String(total))} 項`:""}</div>`;
  if(!groups.length) return `<div class="skills-panel">${head}<div class="muted skempty">尚無技能</div></div>`;
  const blocks=groups.map(g=>{
    const n=g.count!=null?g.count:(g.skills||[]).length;
    const items=g.skills||[];
    const body=items.length
      ? items.map(it=>skillRowHTML(it)).join("")
      : `<div class="muted skempty">尚無技能</div>`;
    return `<details class="list-more skills-dept"><summary>${esc(g.dept||"缺")}（${n}）</summary><div class="skills-list">${body}</div></details>`;
  }).join("");
  return `<div class="skills-panel">${head}${blocks}</div>`;
}
function boardHTML(){
  const b=(D&&D.board)||{};
  const st=b.stats||{};
  const open=b.open||[];
  const done=b.doneRecent||[];
  const dec=b.decisions||[];
  const bl=D&&D.backlog||{};
  const rank=s=>s==="卡住"?0:s==="逾期"?1:2;
  const shown=open.slice().sort((a,c)=>rank(a.status)-rank(c.status)||((a.id||0)-(c.id||0)));
  const stuck=shown.filter(it=>it.status==="卡住"||it.status==="逾期");
  const rest=shown.filter(it=>it.status!=="卡住"&&it.status!=="逾期");
  const prog=(bl.total?`<span class="chip">待辦 ${bl.done||0}/${bl.total}</span>`:"");
  const chips=`<div class="chips" style="margin-bottom:6px"><span class="chip mid">未完成 ${st.open||0}</span>${st.stuck?`<span class="chip no">卡住 ${st.stuck}</span>`:""}${st.overdue?`<span class="chip no">逾期 ${st.overdue}</span>`:""}<span class="chip ok">已完成 ${st.done||0}</span>${prog}</div>`;
  const statusCls=s=>(s==="卡住"||s==="逾期")?"no":(s==="完成"?"ok":"mid");
  const row=it=>`<div class="brow"><span class="bstatus ${statusCls(it.status)}">${esc(it.status||"")}</span><span class="bid">#${esc(String(it.id||""))}</span><span class="bdept">${esc(it.dept||"")}</span><span class="btask">${esc(it.task||"")}</span>${it.due?`<span class="bdue muted">期限 ${esc(it.due)}</span>`:""}</div>`;
  const block=(title,items)=>items.length?`<div class="feed-mhd" style="margin:2px 0 4px">${title}</div>${items.map(row).join("")}`:"";
  const openBlock=shown.length?(block("卡住／逾期",stuck)+block("未完成",rest)):`<div class="muted">目前沒有未完成事項</div>`;
  const doneBlock=done.length?`<details class="list-more"><summary>最近完成（${done.length}）</summary>${done.map(row).join("")}</details>`:"";
  const decBlock=dec.length?`<details class="list-more"><summary>最新裁決（${dec.length}）</summary>${dec.map(d=>`<div class="brow"><span class="bdue muted">${esc(d.at||"")}</span><span class="btask">${esc(d.text||"")}</span></div>`).join("")}</details>`:"";
  return `<div class="board-panel">${chips}${openBlock}${doneBlock}${decBlock}<div class="feed-disc">來源：布告欄（去敏摘要；不含路徑／金鑰）</div></div>`;
}
function renderBoard(){
  const a=usageAlert();
  const board=$("#board"); if(!board) return;
  board.hidden = view==="room";
  if(view==="room") return;
  const decN=decisionsList().length;
  const decHint = decN
    ? `<button type="button" class="hint-card" id="hint-decisions"><span class="hint-ico">📋</span><span>今天有 <b>${decN}</b> 項決定，掛在負責人桌上</span><span class="hint-go">看大樓</span></button>`
    : "";
  const usageHint = a.level==="red"||a.level==="yellow"
    ? `<button type="button" class="hint-card warn" id="hint-usage"><span class="hint-ico">⚡</span><span>${esc(a.short||"用量需要留意")}</span><span class="hint-go">9F</span></button>`
    : a.level==="gray"
    ? `<button type="button" class="hint-card muted" id="hint-usage"><span class="hint-ico">⚡</span><span>${esc(a.short||"網站資料停更")}</span><span class="hint-go">9F</span></button>`
    : "";
  const g=(D&&D.game)||{};
  const playLine=`<div class="play-line"><span>版本 <b>${esc(g.version||"—")}</b></span>${g.url?`<a class="btn play-mini" target="_blank" rel="noopener" href="${esc(g.url)}">玩 ${esc(g.name||"RO Survivors")}</a>`:""}</div>`;
  const wall=(D&&D.deptWall)||{};
  const br=wall.board||{};
  board.innerHTML=`${decHint}${usageHint}
  ${playLine}
  <div class="meters" id="home-meters">${ringHTML(br.done, br.total)}${usageBarsHTML()}${skillsTotalHTML()}</div>
  <div class="card wall-card"><h2>部門積木</h2>${deptBlocksHTML()}</div>
  ${weeklySkillsHTML()}`;
  bindDeptWall(board);
  const sko=$("#open-skills"); if(sko) sko.onclick=()=>openSkillsCatalog();
  const hd=$("#hint-decisions"); if(hd) hd.onclick=()=>{setView("tower");};
  const hu=$("#hint-usage"); if(hu) hu.onclick=()=>{setView("room","director"); openFloor("director");};
}
function renderFeed(){$("#feed").innerHTML=D.feed.map(e=>`<li><time>${esc(fmtAt(e.at))}<small>${esc(e.at.slice(0,10)===todayStr()?"今天":"")}</small></time><div><span class="k ${esc(e.kind)}">${esc(e.kind)}</span>${esc(noemo(e.text))}</div></li>`).join("");
  const ws=Object.keys(SHORT).map(i=>[i,memberState(i)]).filter(x=>x[1].cat==="work"||x[1].cat==="meet");
  $("#nowline").textContent="台北 "+hm(tpNow())+" · "+(ws.length?ws.map(x=>SHORT[x[0]]+CAT[x[1].cat]).join("、"):"目前沒人在趕工");}
function shortStamp(s){return (s||"").slice(5).replace("-","/");}
function renderAll(){if(!D)return;const U=D.updatedAt||D.builtAt;const LA=D.lastActivity||"";
  const u=shortStamp(U); let meta="更新 "+u;
  if(LA){const la=shortStamp(LA); meta+=" · 進度 "+(u.slice(0,5)===la.slice(0,5)?la.slice(6):la);}
  if(D.notice) meta+=" · "+D.notice;
  $("#updated").textContent=meta;$("#foot-upd").textContent="資料更新時間 "+U+"（台北時間）";
  const cap=document.querySelector(".city-caption");
  if(cap){const n=decisionsList().length; cap.textContent=n?(`點大樓進入 · 今天有 ${n} 項決定會掛在負責人桌上 · 遊戲／交易／總裁`):"點大樓進入 · 遊戲事業部 · 交易事業部（模擬）· 總裁辦公室";}
  renderFloors();renderBoard();renderFeed();renderUsageBanner();if(view==="room")renderRoomDash();if(view==="tower")renderBands();}
function tick(){$("#clock").textContent=hm(tpNow());if(D){renderFloors();renderFeed();const tl=document.querySelector("#board .tl");if(tl)tl.parentNode.innerHTML='<h2>'+iconSVG('schedule')+'每日行程</h2>'+timelineHTML();}}

// ---- 細節面板 ----
function openSheet(html){$("#sheetbody").innerHTML=html;$("#sheet").hidden=false;$("#sheetbg").hidden=false;$("#sheet").scrollTop=0;$("#sheetbody").scrollTop=0;$("#close").focus();}
function closeSheet(){$("#sheet").hidden=true;$("#sheetbg").hidden=true;}
$("#close").onclick=closeSheet;$("#sheetbg").onclick=closeSheet;document.addEventListener("keydown",e=>{if(e.key==="Escape")closeSheet();});
function sevHTML(c){const L=[["🔴","s1","致命"],["🟠","s2","重要"],["🟡","s3","次要"]];return L.map(([k,cl,n])=>`<span class="sev ${cl}"><i></i>${n} ${typeof c[k]==="object"?c[k].new+" 新 / "+c[k].old+" 舊":c[k]}</span>`).join("");}
function tradeHead(){
  const legacy=isLegacyTrade();
  const av=legacy?36:22;
  const sub=legacy?"青鋒交易 · 紙上模擬":"紙上模擬";
  return `<div class="who trade-who trade-brand"><img class="ava ava-trade" width="${av}" height="${av}" alt="" src="${avatarURL("trade",true)}"><div class="trade-brand-txt"><div class="trade-wm" aria-label="AgentX+">AgentX+</div><div class="trade-sub">${sub}</div></div></div>`;
}
function memberBtn(id){return `<div class="mbtn"><button data-m="${id}" class="mbtn-ava"><img class="mava" src="${avatarURL(id)}" alt="" width="28" height="28">看 ${esc(NAMES[id])} 在想什麼</button></div>`;}
function head(f,extra){const s=floorState(f);return `<h3>${iconSVG(f.id)}<span class="no">${f.no}</span> ${f.name}</h3><div class="muted"><span class="dot ${s.cat}"></span> ${esc(s.label)} · ${esc(noemo(s.text))}${extra||""}</div>`;}
function openFloor(id,opt){opt=opt||{};const f=FLOORS.find(x=>x.id===id);let h=head(f);
  if(id==="director"){const d=D.director; const need=d.needYou||[]; const fb=d.feedback||[];
    h+=floorBriefHTML("這層是偉翔看全局與用量的地方。"+(need.length?("布告欄有 "+need.length+" 件等你本人決定。"):"布告欄目前沒有等你決定的事。"));
    h+=keyCardsHTML([
      {v:need.length,l:"等你決定",note:need.length?"點下面看細節":"目前沒有卡住的事"},
      {v:(D.backlog.tiers?`${D.backlog.tiers.weekDone}/${D.backlog.tiers.week}`:"—"),l:"本週目標",note:"每週一會議挑選"},
      {v:(D.backlog.tiers&&D.backlog.tiers.queue)||0,l:"排隊中",note:"新建議先排這裡"},
    ]);
    h+=weeklySkillsHTML();
    h+=`<h4>等你決定／開通</h4>`+(need.length?`<ul class="plain-list">${listTopHTML(need,3,x=>`<li><b>${esc(x.track)}</b>：${esc(x.what)}</li>`)}</ul>`:emptySoon("沒有等你決定的事項","有新需求時會出現在這裡"));
    if(D.backlog.tiers){
      h+=`<h4>本週目標（${D.backlog.tiers.weekDone}/${D.backlog.tiers.week}）</h4>${weekHTML()}`;
      h+=detailFoldHTML("排隊中詳細（"+D.backlog.tiers.queue+" 項）", `<div class="muted">新建議先排在這裡，週一會議再挑進本週。</div>${queueHTML(null,8)}<div class="tiers"><span class="chip">長期／上架前 ${D.backlog.tiers.long}</span><span class="chip">已關閉 ${D.backlog.tiers.closed}</span></div>`);
    }
    h+=`<h4>你的回饋</h4>`+(fb.length?`<ul class="plain-list">${listTopHTML(fb,3,x=>`<li>${x.done?'<span class="chip ok">已處理</span>':'<span class="chip mid">處理中</span>'} ${esc(x.text)} <span class="muted">（${esc(x.from)}）</span></li>`)}</ul>`:emptySoon("還沒有回饋紀錄","試玩後的意見會出現在這裡"));
    h+=opt.usage?`<details class="detail-fold usage-fold" open><summary>用量與額度詳細</summary><div class="detail-body">${usagePanelHTML()}</div></details>`:detailFoldHTML("用量與額度詳細", usagePanelHTML());
    h+=memberBtn("weixiang");
  }
  if(id==="council"){const c=D.council;if(c){const dec=c.decisions||[]; const ver=c.verdicts||[];
    const adopt=(c.counts&& (c.counts["採納"]||0)+(c.counts["縮小後採納"]||0))||0;
    const reject=(c.counts&&c.counts["不採納"])||0;
    h+=floorBriefHTML("這層開每日決策會。今天採納 "+adopt+" 項、不採納 "+reject+" 項；完整列表在這裡，負責人桌上也有標示。");
    h+=keyCardsHTML([
      {v:dec.length,l:"今日決定",note:dec.length?"已掛到負責人桌":"會議後會出現"},
      {v:adopt,l:"採納",note:"會開始做"},
      {v:reject,l:"不採納",note:"先不做"},
    ]);
    h+=`<h4 class="mtitle">${esc(c.title||"今日會議")}</h4><div class="muted">${esc(fmtAt(c.at))} · ${esc(c.attend||"")}</div>`;
    h+=`<h4>今日決定</h4>${decisionBoardHTML()}`;
    if(ver.length){
      h+=`<h4>最新裁決</h4><div class="plain-list">`+listTopHTML(ver,3,v=>{
        const line=plainDecisionSentence(v);
        const why=v.why?`<div class="muted why">${esc(v.why)}</div>`:"";
        return `<div class="vcard"><div class="ditem">${esc(line)}</div>${why}</div>`;
      })+`</div>`;
    }
    h+=detailFoldHTML("會議排行榜／立場／共同意見／grill",
      ((c.shortlist||[]).length?`<h4>會議排行榜</h4><ol>${c.shortlist.map(x=>`<li>${esc(x)}</li>`).join("")}</ol>`:"")+
      ((c.stances||[]).length?`<h4>各成員立場</h4><ul>${c.stances.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:"")+
      ((c.common||[]).length?`<h4>共同意見</h4><ul>${c.common.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:"")+
      ((c.grill||[]).length?`<h4>提案檢視摘要</h4><ul>${c.grill.map(g=>`<li><b>${esc(g.item)}</b>：${esc(g.verdict)} · 依據 ${esc(g.evidence)} · 風險 ${esc(g.risk)}</li>`).join("")}</ul>`:"")
    );
  } else h+=emptySoon("今天還沒有會議紀錄","每日會議後會寫進來");}
  if(id==="dev"){const v=D.dev,t=v.tests;
    const pass=t?`${t.suitesPass}/${t.suites}`:"—";
    h+=floorBriefHTML("這層負責寫程式與發版。目前版本 "+(v.version||"—")+"，測試組通過 "+pass+"。");
    h+=keyCardsHTML([
      {v:v.version||"—",l:"目前版本"},
      {v:pass,l:"測試組通過",note:t&&t.suitesPass===t.suites?"全部過了":"還有沒過的"},
      {v:t?`${t.itemsPass}/${t.items}`:"—",l:"測試項目"},
      {v:D.backlog.open,l:"待辦剩餘"},
    ]);
    h+=`<h4>發布管線</h4>${pipeHTML(v.pipeline)}`;
    h+=`<h4>今天修了什麼</h4>`+((v.changes||[]).length?`<ul class="plain-list">${listTopHTML(v.changes,3,x=>`<li>${esc(x)}</li>`)}</ul>`:emptySoon("今天還沒記變更","發版後會寫進來"));
    h+=detailFoldHTML("版本紀錄", `<table>${(v.releases||[]).map(r=>`<tr><td><b>${esc(r.ver)}</b></td><td class="muted">${esc(fmtAt(r.at))}</td><td>${esc(r.msg)}</td></tr>`).join("")}</table>`);
    h+=weeklySkillsHTML("智雅");
    h+=`<h4>待辦進度</h4>${progressHTML()}`+memberBtn("zhiya");
  }
  if(id==="trade"){h+=tradeSummaryHTML();h+=weeklySkillsHTML("交易");}
  if(id==="art"){const a=D.art;if(a){
    h+=floorBriefHTML("這層做美術交件。今天交了 "+(a.todayCount||0)+" 張"+(a.integrated?"，已整合進遊戲":"，還在等整合")+"。");
    h+=keyCardsHTML([
      {v:a.todayCount||0,l:"今日交件",note:(a.todayCount||0)?"有新圖":"今天還沒交"},
      {v:a.baseCount||a.files||0,l:"最新批次"},
      {v:a.integrated?"已整合":"待整合",l:"整合狀態"},
    ]);
    h+=`<div class="spark-wrap" style="margin-top:10px">${artTrendSVG(a.trend)}<span class="muted">近 7 日交件量</span></div>`;
    h+=`<h4>最新交件：${esc(a.batch||"")} 批次</h4>`;
    const groups=a.groups||[];
    h+=(groups.length?`<ul class="plain-list">${listTopHTML(groups,3,g=>`<li><b>${esc(g.name)}</b>：${esc(g.desc)}</li>`)}</ul>`:emptySoon("還沒有分組說明","下次交件會寫進來"));
    h+=detailFoldHTML("已整合批次", `<div class="chips"><span class="chip">${esc((a.integratedBatches||[]).join("、")||"尚無")}</span></div><div class="muted">交件時間 ${esc(fmtAt(a.at))}</div>`);
    h+=weeklySkillsHTML(["美術","音樂"]);
    h+=memberBtn("art");
  } else h+=emptySoon("尚無美術交件","有新批次時會出現");
    h+=musicCardHTML()+memberBtn("music");}
  if(id==="num"){const n=D.numbers;if(n){const ser=n.series||[]; const st=n.stats||[]; const sug=n.suggestions||[];
    h+=floorBriefHTML("這層跑數值模擬與建議。建議 "+sug.length+" 條，已採納 "+(n.adopted||0)+"、未採納 "+(n.declined||0)+"。");
    h+=keyCardsHTML([
      {v:sug.length,l:"建議"},
      {v:n.adopted||0,l:"已採納",note:"會進遊戲"},
      {v:n.declined||0,l:"未採納"},
    ]);
    h+=`<h4>模擬曲線（${esc(n.date||"")}）</h4>${ser.length>=2?`<div class="spark-wrap">${sparkSVG(ser,"free")}<span class="muted">免費戰力</span>${sparkSVG(ser,"v10")}<span class="muted">V10 戰力</span></div>`:(st.length?"":emptySoon("今天尚無模擬資料","數值跑完會出現曲線"))}`;
    if(st.length) h+=`<div class="chips" style="margin-top:8px">${st.map(s=>`<span class="chip">${esc(s.label)} <b>${esc(s.value)}</b></span>`).join("")}</div>`;
    const hl=n.highlights||[];
    h+=`<h4>報告重點</h4>`+(hl.length?`<ul class="plain-list">${listTopHTML(hl,3,x=>`<li>${esc(x)}</li>`)}</ul>`:emptySoon("尚無報告重點","報告寫完會出現"));
    h+=`<h4>建議與採納</h4>`+(sug.length?`<div class="plain-list">${listTopHTML(sug,3,s=>`<div class="vcard"><b>${esc(s.title||s.id)}</b> <span class="chip ${s.state==="已採納"?"ok":s.state==="未採納"?"no":"mid"}">${esc(s.state)}</span>${detailFoldHTML("詳細代號", `<code class="id-muted">${esc(s.id||"")}</code>`)}</div>`)}</div>`:emptySoon("尚無建議","數值提出後會列在這裡"));
    h+=weeklySkillsHTML("數值");
    h+=memberBtn("num");
  } else h+=emptySoon("尚無數值報告","每日模擬後會出現");}
  if(id==="qa"){const q=D.qa,b=D.backlog;
    const imp=(q?((q.important||0)+(q.openImportant||0)):0);
    const min=(q?((q.minor||0)+(q.openMinor||0)):0);
    h+=floorBriefHTML("這層盯品質燈號。重要 "+imp+"、次要 "+min+(q&&q.fatal?("、致命新 "+q.fatal):"")+"。");
    h+=keyCardsHTML([
      {v:imp,l:"重要",note:imp?"要先修":"沒有重要未修"},
      {v:min,l:"次要"},
      {v:q&&q.fatal||0,l:"致命新",note:(q&&q.fatal)?"立刻看":"沒有"},
    ]);
    h+=`<h4>今日燈號</h4>${q?lightHTML(q.light):emptySoon("尚無 QA 報告","巡檢後會亮燈")}`;
    h+=`<h4>待辦中未修的回報</h4><div>${sevHTML(b.qaOpen)}</div>`;
    const openItems=b.qaOpenItems||[];
    h+=(openItems.length?`<ul class="plain-list">${listTopHTML(openItems,3,x=>`<li><span class="sev ${x.sev==="🔴"?"s1":x.sev==="🟠"?"s2":"s3"}"><i></i></span>${esc(x.text)}</li>`)}</ul>`:emptySoon("沒有未修回報","有新 bug 會列在這裡"));
    if(q){
      h+=detailFoldHTML((q.title||"今日報告")+" 詳細", `<div class="muted">${esc(fmtAt(q.at))} · ${esc(noemo(q.tests||""))}</div><div style="margin-top:6px">${sevHTML(q.counts)}</div><ul>${(q.items||[]).map(x=>`<li><span class="sev ${x.sev==="🔴"?"s1":x.sev==="🟠"?"s2":"s3"}"><i></i><span class="id-muted">${esc(x.id)}</span></span>${esc(x.text)}</li>`).join("")}</ul>`);
    }
    h+=weeklySkillsHTML("監管");
    h+=memberBtn("qa");
  }
  if(id==="eng"){const t=D.backlog.tiers||{};
    const weekN=(D.backlog.week||[]).filter(x=>x.owner==="工程"&&!x.done).length;
    const qN=(t.queueBy||{})["工程"]||0;
    const openQa=Object.values(D.backlog.qaOpen||{}).reduce((a,b)=>a+b,0);
    h+=floorBriefHTML("這層修 bug 與介面打磨。本週負責 "+weekN+" 項，排隊 "+qN+" 項，未修回報 "+openQa+"。");
    h+=keyCardsHTML([
      {v:weekN,l:"本週負責",note:weekN?"進行中":"本週沒事"},
      {v:qN,l:"排隊中"},
      {v:openQa,l:"未修回報",note:openQa?"先清這些":"已清完"},
    ]);
    h+=`<h4>發布管線</h4>${pipeHTML((D.dev||{}).pipeline)}`;
    h+=`<h4>本週負責</h4>${weekHTML("工程")}`;
    h+=detailFoldHTML("排隊中（工程）與工作方式", `${queueHTML("工程")}<h4>工作方式</h4><ul class="plain-list"><li>每天約 15:00–16:30 修 QA 回報、介面打磨，發布修補版熱修</li><li>在自己的修復分支工作，時段內才併回主線；動手前先登記「誰、何時、做什麼」，做完解除</li><li>每個修正都附回歸測試，存檔保持相容</li></ul>`);
    h+=weeklySkillsHTML("工程");
    h+=memberBtn("eng");
  }
  if(id==="mz"){
    h+=floorBriefHTML("這層是夾層・公關／財會。左邊沈沐禾負責遊戲公關（商店上架、IG／脆小編，只起草不上傳）；右邊蒲小棠負責財會（用量與花費、模擬帳核對）。財會："+(RM.fin?RM.fin.routine:"")+"；公關："+(RM.pr?RM.pr.routine:"")+"。");
    h+=keyCardsHTML([
      {v:"沈沐禾",l:"青鋒公關",note:"只起草，不上傳"},
      {v:"蒲小棠",l:"青鋒財會",note:"用量／模擬帳"},
      {v:memberState("fin").cat==="work"?"核對中":"待命",l:"狀態",note:"財會平日 18:00–18:30"},
    ]);
    h+=`<h4>兩位同事</h4><div class="plain-list">
      <div class="vcard"><b>沈沐禾 · 青鋒公關</b><div class="muted">遊戲公關：商店上架文案、IG／脆貼文——只起草，不上傳；等你拍板。</div>${memberBtn("pr")}</div>
      <div class="vcard"><b>蒲小棠 · 青鋒財會</b><div class="muted">財會：核對用量與花費、對齊模擬帳；有異常會標在桌上。</div>${memberBtn("fin")}</div>
    </div>`;
    {const sc=(D.schedule||[]).filter(x=>x.who==="pr"||x.who==="fin");
    h+=`<h4>今日排程</h4><ul class="plain-list">${sc.map(x=>`<li>${esc(x.from)} ${esc(x.what)}</li>`).join("")}${(D.scheduleMissing||[]).filter(x=>x.who==="pr"||x.who==="fin").map(x=>`<li>缺 ${esc(x.what)}</li>`).join("")}</ul><div class="muted">時間約略，前後 15 分鐘內開始。</div>`;}
    h+=weeklySkillsHTML(["公關","財會"]);
  }
  if(id==="lobby"){
    const b=D.backlog||{}; const p=b.total?Math.round(b.done/b.total*100):0;
    h+=floorBriefHTML("這層是遊戲入口與進度總覽。目前版本 "+((D.game&&D.game.version)||"—")+"，待辦完成 "+p+"%。");
    h+=keyCardsHTML([
      {v:(D.game&&D.game.version)||"—",l:"遊戲版本"},
      {v:p+"%",l:"待辦完成",note:`還剩 ${b.open||0} 項`},
      {v:(D.schedule||[]).length,l:"今日排程段"},
    ]);
    h+=`<div style="margin-top:10px">${playEntranceHTML({btn:false})}</div>`;
    h+=`<h4>布告欄</h4>${boardHTML()}`;
    h+=`<h4>每日行程</h4>${timelineHTML()}`;
    h+=weeklySkillsHTML();
    h+=detailFoldHTML("技能目錄", skillsHTML());
    h+=detailFoldHTML("上架路線圖（7 條）", roadmapHTML());
  }
  openSheet(h);document.querySelectorAll("#sheetbody [data-m]").forEach(b=>b.onclick=()=>openMember(b.dataset.m));bindUsageDetails($("#sheetbody"));bindStrategyFilters($("#sheetbody"));bindTradeApp($("#sheetbody"));
}
function openMember(id){let s=memberState(id);const ch=chars[id];if(ch&&ch.state)s=ch.state;const c=D.cards[id]||{},m=(D.office&&D.office.members[id])||{role:ROLES[id]};
  const desk=((typeof decisionsByFloor==="function"?decisionsByFloor():{})[SPOT[id]?SPOT[id].f:""]||[]).filter(x=>(x.mids||[]).includes(id));
  const deskHint=desk.length?`<div class="floor-brief" style="margin-top:10px">桌上決定：${esc(plainDecisionSentence(desk[0].d))}${desk.length>1?`（還有 ${desk.length-1} 項）`:""}</div>`:"";
  const busy=noemo((ch&&ch.beh&&ch.beh.detail)||s.full||s.text);
  openSheet(`<div class="who"><img id="ava" class="ava" width="96" height="96" alt="${esc(NAMES[id])}" src="${avatarURL(id,true)}" data-id="${id}"><div><div class="nm">${esc(NAMES[id])}</div><div class="rl">${esc(m.role||"")}</div><div class="stl"><span class="dot ${s.cat}"></span>${CAT[s.cat]} · <span class="muted">${s.live?esc(agoText(s.updatedAt)):"依每日排程"}</span></div>${staleOf(id)?`<div class="stale-badge">stale · ${esc(staleText(staleOf(id)))}</div>`:""}</div></div>
  <div class="thought">${esc(thoughtOf(id))}</div>
  ${deskHint}
  <div class="rows"><div class="r"><b>正在忙</b>${esc(busy)}</div><div class="r"><b>剛完成</b>${esc(noemo(c.recent)||"—")}</div><div class="r"><b>下一步</b>${esc(noemo(nextStep(id))||"目前沒寫下一步，有排程時會出現")}</div></div>
  <div class="mbtn"><button id="poke">打招呼</button><button id="tofloor">看這層樓</button></div>`);
  const ava=$("#ava");
  $("#poke").onclick=()=>{ava.classList.remove("hop");void ava.offsetWidth;ava.classList.add("hop");react(id);};
  $("#tofloor").onclick=()=>{setView("room",SPOT[id].f);openFloor(SPOT[id].f);};}

// ---- 資料 ----

// ---- 開發歷程（永久紀錄；月檔用到才載入） ----
let HI=null, HM={}, histTab=false;
const WD="日一二三四五六";
async function hjson(u){const r=await fetch(u+"?t="+Date.now(),{cache:"no-store"});if(!r.ok)throw new Error(r.status);return r.json();}
function ensureMonth(m){if(!HM[m])HM[m]=hjson("history/"+m+".json").then(j=>{const hid=new Set(HI&&HI.hidden||[]),by={};(j.events||[]).forEach(e=>{if(hid.has(e.id))return;(by[e.at.slice(0,10)]=by[e.at.slice(0,10)]||[]).push(e);});return by;}).catch(e=>{delete HM[m];throw e;});return HM[m];}
function fillDay(det){const d=det.dataset.d,ol=det.querySelector("ol");ensureMonth(d.slice(0,7)).then(by=>{const L=(by[d]||[]).slice().sort((a,b)=>a.at<b.at?1:-1);
  ol.innerHTML=L.map(e=>`<li><time>${esc(e.at.slice(11,16))}</time><div><span class="k ${esc(e.kind)}">${esc(e.kind)}</span>${esc(noemo(e.text))}</div></li>`).join("")||'<li class="muted">這天沒有紀錄</li>';}).catch(()=>{ol.innerHTML='<li class="muted">暫時讀不到，稍後再點一次</li>';});}
function renderHist(){const el=$("#hist");if(!HI){el.innerHTML='<p class="hmeta">載入中…</p>';return;}
  const open=new Set([...el.querySelectorAll("details[open]")].map(x=>x.dataset.d));if(!el.querySelector("details")&&HI.days[0])open.add(HI.days[0].d);
  el.innerHTML=`<p class="hmeta">從 ${esc(HI.start)} 開工至今 · ${HI.days.length} 天 · 共 ${HI.total} 則（只增不刪）· 點日期展開</p>`+HI.days.map(x=>{const t=parseTP(x.d+" 12:00"),w=isNaN(t)?"":"週"+WD[new Date(t+8*3600e3).getUTCDay()];
    return `<details data-d="${esc(x.d)}"${open.has(x.d)?" open":""}><summary><div class="dh"><b>${esc(x.d.slice(5).replace("-","/"))}</b><span class="wd">${w}${x.d===todayStr()?" · 今天":""}</span><span class="n">${x.n} 則</span></div><div class="sum">${esc(x.sum||"")}</div></summary><ol class="feed"><li class="muted">載入中…</li></ol></details>`;}).join("");
  el.querySelectorAll("details").forEach(det=>{if(det.open)fillDay(det);det.addEventListener("toggle",()=>{if(det.open)fillDay(det);});});}
async function loadHist(){try{const j=await hjson("history/index.json");const changed=!HI||j.total!==HI.total||JSON.stringify(j.days[0])!==JSON.stringify(HI.days[0]);if(changed){if(HI&&j.months[0])delete HM[j.months[0].m];HI=j;renderHist();}}catch(e){if(!HI)$("#hist").innerHTML='<p class="hmeta">歷程暫時讀不到，稍後重試</p>';}}
function showTab(t){histTab=t==="hist";document.querySelectorAll(".tab").forEach(b=>{const on=b.dataset.tab===t;b.classList.toggle("on",on);b.setAttribute("aria-selected",on);});
  $("#feed").hidden=histTab;$("#nowline").hidden=histTab;$("#hist").hidden=!histTab;if(histTab){renderHist();loadHist();}}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{showTab(b.dataset.tab);history.replaceState(null,"",b.dataset.tab==="hist"?"#history":location.pathname+location.search);}));
if(location.hash==="#history")showTab("hist");
function tokyoLiveLooksDirty(obj){
  try{return /sk-[a-zA-Z0-9]|BEGIN [A-Z ]*PRIVATE KEY|cash_twd|equity_twd|"qty"\s*:/i.test(JSON.stringify(obj));}
  catch(e){return true;}
}
// T-147：raw.githubusercontent 若一直不回應（手機網路卡住），沒有時限的 fetch 會讓 load() 永遠等下去，
// 頁首停在「更新 --」、交易室停在建置時烘進去的舊備援（12/25 06:58 截圖：資料停在 03:27）。每個網址最多等 TOKYO_LIVE_FETCH_MS。
const TOKYO_LIVE_FETCH_MS=8000;
async function fetchTokyoLiveJson(path){
  const rawBase="https://raw.githubusercontent.com/cccute866/qingfeng-studio/refs/heads/tokyo-live/";
  // raw 逾時或失敗時改走 GitHub API 的 raw 內容（同樣是 tokyo-live 分支、允許跨站讀取、不快取 7 天），最後才退回本站 live/ 舊檔。
  const apiBase="https://api.github.com/repos/cccute866/qingfeng-studio/contents/";
  const urls=[rawBase+path+"?t="+Date.now(), apiBase+path+"?ref=tokyo-live&t="+Date.now(), path+"?t="+Date.now()];
  for(const url of urls){
    const ctl=(typeof AbortController==="function")?new AbortController():null;
    const timer=ctl?setTimeout(()=>ctl.abort(),TOKYO_LIVE_FETCH_MS):null;
    try{
      const opt=ctl?{cache:"no-store",signal:ctl.signal}:{cache:"no-store"};
      if(url.startsWith(apiBase)) opt.headers={Accept:"application/vnd.github.raw"};
      const r=await fetch(url,opt);
      if(!r.ok) continue;
      const data=await r.json();
      if(!data||typeof data!=="object"||tokyoLiveLooksDirty(data)) continue;
      return data;
    }catch(e){}
    finally{if(timer)clearTimeout(timer);}
  }
  return null;
}
function pickTokyoOps(src){
  const keys=["version","services","servicesNote","exposure","lastFillAt","backup","privatePage"];
  const out={};
  if(!src||typeof src!=="object") return out;
  for(const k of keys) if(src[k]!=null) out[k]=src[k];
  return out;
}
function mergeTokyoLive(status, positions){
  if(!D) return false;
  D.trade=D.trade||{};
  let changed=false;
  if(status&&status.asOf){
    const baked=((D.trade.tokyo)||{}).asOf;
    const liveTs=parseTPSec(status.asOf), bakedTs=parseTPSec(baked||"");
    if(isNaN(bakedTs)||(!isNaN(liveTs)&&liveTs>=bakedTs)){
      const prev=D.trade.tokyo||{};
      const fromLive=pickTokyoOps(status);
      D.trade.tokyo=Object.assign({}, prev, {
        available:true,
        asOf:status.asOf,
        host:status.host||{},
        markets:status.markets||{},
        disclaimer:status.disclaimer||"模擬結果，非投資建議",
        timezone:status.timezone||"Asia/Taipei",
        source:"tokyo_direct"
      }, fromLive);
      changed=true;
    }
  }
  // #205：公開頁不合併逐檔持倉／價格；持倉明細改走私網（#176）
  void positions;
  return changed;
}
async function loadTokyoLive(){
  try{
    const status=await fetchTokyoLiveJson("live/tokyo_status.json");
    return mergeTokyoLive(status, null);
  }catch(e){return false;}
}
function tokyoPositionsSig(list){
  return (list||[]).map(x=>(x.symbol||"")+"|"+(x.market||"")+"|"+(x.strategyZh||"")).sort().join(";");
}
async function loadTokyoLiveAndPatch(){
  const changed=await loadTokyoLive();
  if(!changed) return;
  if(typeof renderTokyoPanel==="function") renderTokyoPanel();
  const dash=document.getElementById("room-dash");
  if(dash && typeof activeFloor==="string" && activeFloor==="trade" && typeof publicTradeHTML==="function"){
    dash.innerHTML=publicTradeHTML();
    if(typeof animateTokyoValues==="function") animateTokyoValues(dash);
  }
}
async function load(){try{const r=await fetch("data.json?t="+Date.now(),{cache:"no-store"});if(!r.ok)return;D=await r.json();renderAll();const tokyoChanged=await loadTokyoLive();if(tokyoChanged)renderAll();if(histTab)loadHist();if((location.hash||"")==="#skills")openSkillsCatalog();}catch(e){console.warn("資料暫時讀不到，稍後重試");}}
buildTower();tick();load().then(()=>requestAnimationFrame(loop));
setInterval(load,60000);setInterval(tick,30000);setInterval(()=>{if(!document.hidden&&typeof loadTokyoLiveAndPatch==="function")loadTokyoLiveAndPatch();},30000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)load();});
})();
