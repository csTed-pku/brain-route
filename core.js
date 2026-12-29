(function(){
const {G,ICON,DOM}=window.BRG;
const W=window.BRW,WM=W.MODES,WDK=Object.keys(W.DIMS);
const hidden=id=>(S.set.hide||[]).includes(id);
const GM=Object.fromEntries(G.map(g=>[g.id,g]));
const DKEYS=Object.keys(DOM);
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>ymd(new Date());
const addD=(s,n)=>{const [y,m,d]=s.split('-').map(Number);return ymd(new Date(y,m-1,d+n))};
const dow=s=>{const [y,m,d]=s.split('-').map(Number);return(new Date(y,m-1,d).getDay()+6)%7};
const hash=s=>{let h=2166136261;for(const ch of s){h^=ch.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0};
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const cl=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
const icon=(id,cls='')=>`<svg viewBox="0 0 24 24" class="${cls}"><path d="${ICON[id]}"/></svg>`;
const dcol=g=>DOM[g.dom][1];

/* ========== 数据 ========== */
const LK='brain2.v1';
let S={days:{},set:{sound:true,buzz:true,size:5},seen:null};
try{const x=JSON.parse(localStorage.getItem(LK)||'null');if(x&&x.days)S=Object.assign(S,x,{set:Object.assign(S.set,x.set||{})})}catch(e){}
const saveLocal=()=>{try{localStorage.setItem(LK,JSON.stringify(S))}catch(e){}};
const day=k=>S.days[k]||(S.days[k]={k,plan:null,r:[]});

let CDB=null,cloud='local';
const col=()=>CDB.col;
async function pushDay(k){cloudPush(k);if(!CDB)return;try{const d=S.days[k];await CDB.col.doc('d'+k.replace(/-/g,'')).set({k:d.k,plan:d.plan||null,r:d.r,ch:d.ch||null,w:d.w||[],wp:d.wp||null})}catch(e){}}
async function pushSet(){cloudPush('settings');if(!CDB)return;try{await CDB.col.doc('settings').set({type:'settings',set:S.set})}catch(e){}}
function mergeDoc(x){
 if(!x)return false;
 if(x.type==='settings'&&x.set){S.set=Object.assign(S.set,x.set);return false}
 if(!x.k)return false;
 const d=day(x.k);const ids=new Set(d.r.map(r=>r.id));let localOnly=d.r.some(r=>!(x.r||[]).some(y=>y.id===r.id));
 (x.r||[]).forEach(r=>{if(!ids.has(r.id))d.r.push(r);else{const i=d.r.findIndex(y=>y.id===r.id);if(r.ai&&!d.r[i].ai)d.r[i]=r}});
 d.r.sort((a,b)=>a.t-b.t);
 const take=(f,mf)=>{if(!x[f])return;if(!d[f]){d[f]=x[f];d[mf]=x[mf]||null;return}if(JSON.stringify(d[f])===JSON.stringify(x[f])){if(x[mf]&&!d[mf])d[mf]=x[mf];return}
  const lm=d[mf]||{},rm=x[mf]||{},le=lm.e||0,re=rm.e||0,lc=lm.c||9e15,rc=rm.c||9e15;
  if(re>le||(re===le&&(rc<lc||(rc===lc&&JSON.stringify(x[f])<JSON.stringify(d[f]))))){d[f]=x[f];d[mf]=x[mf]||null}else localOnly=true};
 take('plan','pm');take('ch','cm');take('wp','wm');if(d.plan&&!x.plan)localOnly=true;
 if(x.w&&x.w.length){d.w=d.w||[];x.w.forEach(w=>{const i=d.w.findIndex(y=>y.id===w.id);if(i<0)d.w.push(w);else if(w.fu&&!d.w[i].fu)d.w[i]=w});d.w.sort((a,b)=>a.t-b.t)}
 if((d.w||[]).some(w=>!(x.w||[]).some(y=>y.id===w.id)))localOnly=true;
 return localOnly;
}
async function initCloud(){
 if(!window.claude||!window.claude.use)return;
 try{
  cloud='loading';renderSync();
  const timer=setTimeout(()=>{if(cloud==='loading'){cloud='local';renderSync()}},10000);
  const [db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);
  if(!db||!user){clearTimeout(timer);cloud='local';renderSync();return}
  const uid=await user.id();if(!uid){clearTimeout(timer);cloud='local';renderSync();return}
  CDB={col:db.collection('data/users/'+uid)};
  let first=true;
  CDB.col.onSnapshot(snap=>{
   clearTimeout(timer);
   const fromCache=snap.metadata&&snap.metadata.fromCache;
   const remote=new Set();const dirty=[];
   snap.docs.forEach(doc=>{const x=doc.data();if(x&&x.k)remote.add(x.k);if(mergeDoc(x))dirty.push(x.k)});
   if(!fromCache){cloud='cloud';
    if(first){first=false;Object.keys(S.days).forEach(k=>{if(!remote.has(k)&&(S.days[k].r.length||(S.days[k].w||[]).length))dirty.push(k)});[...new Set(dirty)].forEach(pushDay);if(!snap.docs.some(d=>d.data()?.type==='settings'))pushSet()}}
   markSeenSilently();saveLocal();renderAll();
  },()=>{clearTimeout(timer);cloud='local';renderSync()});
 }catch(e){cloud='local';renderSync()}
}

/* ========== 云端同步（Supabase，同步码方式） ========== */
const CF=window.BR_CLOUD||{};
const cloudOK=()=>!!(CF.url&&CF.key&&S.sync&&S.sync.code);
const normCode=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const fmtCode=c=>(normCode(c).match(/.{1,4}/g)||[]).join('-');
function newCode(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',b=new Uint8Array(24);crypto.getRandomValues(b);return[...b].map(x=>A[x%32]).join('')}
let syncSt='';
function mergeWC(rw){const lw=S.wc=S.wc||{};let localNewer=false;const old=Date.now()-7*864e5;
 new Set([...Object.keys(lw),...Object.keys(rw)]).forEach(k=>{const a=lw[k],b=rw[k],ta=(a&&a._t)||0,tb=(b&&b._t)||0;
  if(tb>ta)lw[k]=b;else if(ta>tb)localNewer=true;if(lw[k]&&lw[k]._del&&lw[k]._t<old)delete lw[k]});
 return localNewer}
async function deriveCode(user,pass){const enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveBits']);
 const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode('brain-route/v1/'+user),iterations:150000},key,256));
 const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';return 'U'+[...bits].map(x=>A[x%32]).join('')}
const normUser=u=>String(u||'').trim().toLowerCase();
async function rpc(fn,body){const r=await fetch(CF.url.replace(/\/$/,'')+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:CF.key,Authorization:'Bearer '+CF.key,'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw new Error('HTTP '+r.status);const t=await r.text();return t?JSON.parse(t):null}
const pushQ=new Set();let pushT=null;
function cloudPush(k){if(!cloudOK())return;pushQ.add(k);clearTimeout(pushT);pushT=setTimeout(flushPush,600)}
async function flushPush(){const ks=[...pushQ];pushQ.clear();
 for(const k of ks){try{const d=S.days[k];await rpc('brain_push',{p_code:S.sync.code,p_k:k,p_data:k==='settings'?{set:S.set,wc:S.wc||{}}:{k,plan:d.plan||null,r:d.r,ch:d.ch||null,w:d.w||[],wp:d.wp||null,pm:d.pm||null,wm:d.wm||null,cm:d.cm||null}});S.sync.last=Date.now();syncSt='ok'}catch(e){syncSt='err';pushQ.add(k)}}
 saveLocal();renderSync()}
let pulling=null,lastPull=0;
function cloudPull(force){if(!cloudOK())return Promise.resolve();if(pulling)return pulling;if(!force&&Date.now()-lastPull<30000)return Promise.resolve();
 pulling=(async()=>{syncSt='busy';renderSync();
  try{const rows=await rpc('brain_pull',{p_code:S.sync.code})||[];const remote={};
   rows.forEach(row=>{if(row.k==='settings'){const x=row.data||{};if(x.set)S.set=Object.assign(S.set,x.set);if(mergeWC(x.wc||{}))pushQ.add('settings');return}remote[row.k]=((row.data&&row.data.r)||[]).length+((row.data&&row.data.w)||[]).length;if(mergeDoc(Object.assign({},row.data,{k:row.k})))pushQ.add(row.k)});
   Object.keys(S.days).forEach(k=>{const d=S.days[k],n=d.r.length+(d.w||[]).length;if(n&&(remote[k]==null||remote[k]<n))pushQ.add(k)});
   if(!rows.some(r=>r.k==='settings'))pushQ.add('settings');
   lastPull=Date.now();S.sync.last=lastPull;syncSt='ok';markSeenSilently();saveLocal();renderAll();if(pushQ.size)await flushPush()}
  catch(e){syncSt='err';renderSync()}finally{pulling=null}})();
 return pulling}
function cloudStatus(){if(!S.sync)return'未登录：记录只在这台设备上';if(syncSt==='busy')return'正在同步…';if(syncSt==='err')return'这次没连上，联网后会自动重试';
 return S.sync.last?'已同步 · '+new Date(S.sync.last).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'已开启'}
function loginForm(box,legacy){
 box.innerHTML=`<p class="mut" style="margin:6px 0 0;font-size:14px">${legacy?'你现在用的是同步码。建议改成账号密码，以后在任何设备上登录同一个账号就能看到全部记录；这台设备上的记录会自动并入账号。':'登录后，所有记录、思考档案和没写完的题都会存到云端。手机、电脑登录同一个账号，内容就是同一份。'}</p>
  <input id="ac-u" class="acin" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="账号（自己起个名字，如 ted）" aria-label="账号">
  <input id="ac-p" class="acin" type="password" autocomplete="current-password" placeholder="密码（至少 6 位）" aria-label="密码">
  <input id="ac-p2" class="acin" type="password" autocomplete="new-password" placeholder="再输一次密码" aria-label="确认密码" hidden>
  <div class="duo2"><button class="big" id="ac-in">登录</button><button class="big ghost" id="ac-reg">注册新账号</button></div>
  <p class="mut" style="margin:8px 0 0;font-size:13px">没有找回密码功能，请记住密码。${legacy?'':'<a href="#" id="cs-have">我有旧同步码</a>'}</p><div id="cs-in"></div>`;
 let reg=false;
 const go=async(mode)=>{const u=normUser($('ac-u').value),p=$('ac-p').value;
  if(u.length<2){toast('账号至少 2 个字');return}if(p.length<6){toast('密码至少 6 位');return}
  if(mode==='reg'&&!reg){reg=true;$('ac-p2').hidden=false;$('ac-p').autocomplete='new-password';$('ac-reg').textContent='确认注册';$('ac-p2').focus();return}
  if(mode==='reg'&&$('ac-p2').value!==p){toast('两次密码不一样');return}
  const btn=$(mode==='reg'?'ac-reg':'ac-in'),t0=btn.textContent;btn.disabled=true;btn.textContent='正在连接…';
  try{const code=await deriveCode(u,p);const rows=await rpc('brain_pull',{p_code:code})||[];
   if(mode==='in'&&!rows.length){toast('账号或密码不对。第一次使用请点“注册新账号”');btn.disabled=false;btn.textContent=t0;return}
   if(mode==='reg'&&rows.length)toast('这个账号已经注册过，已直接登录');
   S.sync={code,user:u};lastPull=0;saveLocal();Object.keys(S.days).forEach(k=>pushQ.add(k));pushQ.add('settings');renderCloudBox();
   await cloudPull(true);toast(syncSt==='ok'?(mode==='reg'?'注册成功，记录已保存到云端':'登录成功，记录已合并'):'暂时没连上，联网后会自动重试')}
  catch(e){toast('没连上，检查一下网络再试');btn.disabled=false;btn.textContent=t0}};
 $('ac-in').onclick=()=>go('in');$('ac-reg').onclick=()=>go('reg');
 $('ac-p').onkeydown=e=>{if(e.key==='Enter')go(reg?'reg':'in')};
 const h=$('cs-have');if(h)h.onclick=e=>{e.preventDefault();$('cs-in').innerHTML='<input id="cs-inp" class="codein" autocomplete="off" autocapitalize="characters" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" aria-label="同步码"><button class="big" id="cs-go">用同步码连接</button>';
  $('cs-go').onclick=()=>{const c=normCode($('cs-inp').value);if(c.length!==24){toast('同步码应该是 24 位字母和数字');return}S.sync={code:c};saveLocal();renderCloudBox();cloudPull(true).then(()=>toast(syncSt==='ok'?'已连接，记录已合并':'暂时没连上，联网后会自动重试'))}}}
function renderCloudBox(){const box=$('cs');if(!box)return;
 if(S.sync&&S.sync.user){box.innerHTML=`<p style="margin:8px 0 0">已登录账号：<b id="ac-name"></b></p><p class="mut" style="margin:4px 0 0;font-size:14px">在其他手机或电脑上打开网站，登录同一个账号，内容就会同步过去。</p><div class="duo2"><button class="big ghost" id="cs-now">立即同步</button><button class="big ghost" id="cs-off">退出登录</button></div>`;
  $('ac-name').textContent=S.sync.user}
 else if(S.sync){box.innerHTML=`<div id="ac-f"></div><details style="margin-top:8px"><summary class="mut" style="font-size:14px">继续用同步码</summary><div class="code" id="cs-code"></div><div class="duo2"><button class="big ghost" id="cs-copy">复制同步码</button><button class="big ghost" id="cs-now">立即同步</button></div><button class="big ghost" id="cs-off" style="margin-top:8px">在这台设备上关闭同步</button></details>`;
  loginForm($('ac-f'),true);$('cs-code').textContent=fmtCode(S.sync.code);
  $('cs-copy').onclick=async()=>{try{await navigator.clipboard.writeText(fmtCode(S.sync.code));toast('已复制同步码')}catch(e){toast('请长按同步码手动复制')}}}
 else{loginForm(box,false);renderSync();return}
 $('cs-now').onclick=()=>cloudPull(true).then(()=>toast(syncSt==='ok'?'同步完成':'同步失败，检查一下网络'));
 let arm=0;$('cs-off').onclick=()=>{if(Date.now()-arm>3000){arm=Date.now();toast('再点一次确认；本机记录会保留，云端数据不删');return}S.sync=null;syncSt='';saveLocal();renderCloudBox();renderSync();toast('已退出，本机记录还在')};
 renderSync()}

let SAMPLE=null;
if(window.claude&&window.claude.use){window.claude.use('sample').then(s=>{SAMPLE=s}).catch(()=>{})}

/* ========== 推导：等级、能力、连续、成就 ========== */
const allR=(until)=>Object.values(S.days).flatMap(d=>d.r||[]).filter(r=>until==null||r.t<=until).sort((a,b)=>a.t-b.t);
const rating=r=>{const g=GM[r.g];if(!g)return 0;return g.max>1?((r.lv-1)/(g.max-1))*75+r.p*.25:r.p};
const xpOf=r=>10+Math.round(r.p*.3)+r.lv*2+(r.ch&&r.p>=60?40:0);
const xpW=w=>w.sk?0:15+Math.round(w.sc*.4)+(w.fu?10:0);
const allW=()=>Object.values(S.days).flatMap(d=>d.w||[]).sort((a,b)=>a.t-b.t);
function tdims(ws){const o={};WDK.forEach(k=>{const v=ws.filter(w=>w.dims&&w.dims[k]!=null).slice(-5).map(w=>w.dims[k]*10);o[k]=v.length?v.reduce((a,b)=>a+b,0)/v.length:0});return o}
const mOf=x=>(x.d||0)/60;
function lvOf(id,rs){for(let i=rs.length-1;i>=0;i--)if(rs[i].g===id)return rs[i].nl||rs[i].lv||1;return 1}
function gameRating(id,rs){const x=rs.filter(r=>r.g===id).slice(-3);return x.length?x.reduce((a,r)=>a+rating(r),0)/x.length:null}
function domains(rs){const o={};DKEYS.forEach(k=>{const v=G.filter(g=>g.dom===k).map(g=>gameRating(g.id,rs)).filter(v=>v!=null);o[k]=v.length?v.reduce((a,b)=>a+b,0)/v.length:0});return o}
const bpiOf=dm=>Math.round(DKEYS.reduce((a,k)=>a+dm[k],0)/DKEYS.length*10);
const planSize=()=>S.set.size===3?3:5;
function complete(k){const d=S.days[k];if(!d||!d.r.length)return false;const got=new Set(d.r.map(r=>r.g));
 if(d.plan&&d.plan.length)return d.plan.every(id=>got.has(id));return got.size>=planSize()}
function streak(){
 const ks=Object.keys(S.days).filter(k=>S.days[k].r.length).sort();const t=today();
 const o={cur:0,best:0,fz:0,frozen:new Set(),bonus:0,used:0,done:0,weekend:false};
 if(!ks.length)return o;
 for(let k=ks[0];k<=t;k=addD(k,1)){
  if(complete(k)){o.cur++;o.done++;if(o.cur%7===0)o.fz=Math.min(2,o.fz+1);o.best=Math.max(o.best,o.cur);o.bonus+=60+5*Math.min(o.cur,10);
   if(dow(k)===6&&complete(addD(k,-1)))o.weekend=true}
  else if(k!==t){if(o.fz>0&&o.cur>0){o.fz--;o.used++;o.frozen.add(k)}else o.cur=0}
 }
 return o;
}
function levelOf(x){let L=1,need=100;while(x>=need){x-=need;L++;need=100+(L-1)*25}return{L,into:x,need}}
const TITLES=[[1,'迷雾'],[5,'微光'],[10,'苏醒'],[15,'清晰'],[20,'敏锐'],[30,'锋利'],[40,'澄明'],[60,'洞见'],[80,'通达']];
const titleOf=L=>TITLES.filter(t=>L>=t[0]).pop()[1];

function derive(){
 const rs=allR(),st=streak(),dm=domains(rs);
 const ws=allW(),xp=rs.reduce((a,r)=>a+xpOf(r),0)+ws.reduce((a,w)=>a+xpW(w),0)+st.bonus;const lv=levelOf(xp);
 const maxLv={},bestP={},plays={};G.forEach(g=>{maxLv[g.id]=0;bestP[g.id]=0;plays[g.id]=0});
 let perfect=0,ideaT=0,ideaMax=0,full=0,early=false,late=false,ai=0,mins=0,fal=0,chWin=0,chN=0;
 rs.forEach(r=>{if(!(r.g in maxLv))return;maxLv[r.g]=Math.max(maxLv[r.g],r.lv);bestP[r.g]=Math.max(bestP[r.g],r.p);plays[r.g]++;mins+=(r.d||0)/60;
  if(r.g==='tower')perfect+=(r.detail&&r.detail.perfect)||0;
  if(r.g==='idea'){ideaT+=r.s;ideaMax=Math.max(ideaMax,r.s);if(r.ai)ai++}
  if(r.g==='fallacy')fal+=(r.detail&&r.detail.ok)||0;if(r.ch){chN++;if(r.p>=60)chWin++}
  if(r.p>=100)full++;const h=new Date(r.t).getHours();if(h<7&&h>=4)early=true;if(h>=23||h<3)late=true});
 const allTen=Object.values(S.days).some(d=>new Set(d.r.map(r=>r.g)).size>=10);
 const played=G.filter(g=>plays[g.id]).length;
 const wModes=new Set(ws.map(w=>w.m)),wDays=[...new Set(ws.map(w=>ymd(new Date(w.t))))].sort();let wRun=0,wBest=0,prev=null;wDays.forEach(k=>{wRun=prev&&addD(prev,1)===k?wRun+1:1;wBest=Math.max(wBest,wRun);prev=k});
 const wTop=ws.reduce((a,w)=>Math.max(a,w.sc),0),wDeb=ws.filter(w=>w.m==='debate'&&w.sc>=80).length,wFu=ws.filter(w=>w.fu).length,wMin=ws.reduce((a,w)=>a+mOf(w),0);mins+=wMin;
 return{rs,st,dm,bpi:bpiOf(dm),xp,lv,maxLv,bestP,plays,perfect,ideaT,ideaMax,full,early,late,ai,mins,allTen,played,fal,chWin,chN,minDom:Math.min(...DKEYS.map(k=>dm[k])),ws,td:tdims(ws),wModes:wModes.size,wBest,wTop,wDeb,wFu,wDays:wDays.length};
}

/* 成就 */
const ACH=[
 ['起步','#2747f5',[
  ['first','第一步','完成第一局训练','1',D=>[D.rs.length,1]],
  ['tour','全馆体验','所有游戏都玩过一遍','全',D=>[D.played,G.length]],
  ['ch1','初次越级','完成一次越级挑战','↑',D=>[D.chN,1]],
  ['day1','完整一天','完成一次每日训练','✓',D=>[D.st.done,1]]]],
 ['坚持','#ff5b3a',[
  ['s3','三日火种','连续完成 3 天','3',D=>[D.st.best,3]],
  ['s7','一周不断','连续完成 7 天','7',D=>[D.st.best,7]],
  ['s14','两周习惯','连续完成 14 天','14',D=>[D.st.best,14]],
  ['s30','月度坚持','连续完成 30 天','30',D=>[D.st.best,30]],
  ['s60','双月长跑','连续完成 60 天','60',D=>[D.st.best,60]],
  ['s100','百日筑基','连续完成 100 天','100',D=>[D.st.best,100]],
  ['d30','三十个早晨','累计完成 30 天每日训练','30d',D=>[D.st.done,30]],
  ['d100','一百个早晨','累计完成 100 天每日训练','100d',D=>[D.st.done,100]],
  ['wknd','周末不掉线','同一个周末两天都完成','末',D=>[D.st.weekend?1:0,1]],
  ['frz','失而复得','冻结卡保住了一次连续','冰',D=>[D.st.used,1]]]],
 ['积累','#ffaa1d',[
  ['g20','二十局','累计 20 局','20',D=>[D.rs.length,20]],
  ['g100','一百局','累计 100 局','100',D=>[D.rs.length,100]],
  ['g500','五百局','累计 500 局','500',D=>[D.rs.length,500]],
  ['m60','一小时','累计训练 60 分钟','1h',D=>[Math.floor(D.mins),60]],
  ['m300','五小时','累计训练 300 分钟','5h',D=>[Math.floor(D.mins),300]],
  ['m1200','二十小时','累计训练 1200 分钟','20h',D=>[Math.floor(D.mins),1200]]]],
 ['成长','#12b886',[
  ['l5','微光','达到 5 级','5',D=>[D.lv.L,5]],
  ['l10','苏醒','达到 10 级','10',D=>[D.lv.L,10]],
  ['l20','敏锐','达到 20 级','20',D=>[D.lv.L,20]],
  ['l40','澄明','达到 40 级','40',D=>[D.lv.L,40]],
  ['b300','脑力 300','脑力值达到 300','300',D=>[D.bpi,300]],
  ['b500','脑力 500','脑力值达到 500','500',D=>[D.bpi,500]],
  ['b700','脑力 700','脑力值达到 700','700',D=>[D.bpi,700]],
  ['hept','十项全能','十个维度都达到 30','十',D=>[Math.floor(D.minDom),30]],
  ['ch5','挑战者','越级挑战成功 5 次','5↑',D=>[D.chWin,5]],
  ['ch30','越级者','越级挑战成功 30 次','30↑',D=>[D.chWin,30]]]],
 ['专精','#8a6bff',[
  ['n3','三步之遥','信号追踪达到 N=3','N3',D=>[D.maxLv.nback,3]],
  ['n5','五步之遥','信号追踪达到 N=5','N5',D=>[D.maxLv.nback,5]],
  ['n7','超级记忆','信号追踪达到 N=7','N7',D=>[D.maxLv.nback,7]],
  ['ch8','人肉计算器','心算链达到 8 步一串','8',D=>[D.maxLv.chain+2,8]],
  ['co8','星图大师','星图记忆达到 8 颗星','8★',D=>[D.maxLv.corsi+2,8]],
  ['tw10','运筹者','三柱塔累计完美 10 题','10',D=>[D.perfect,10]],
  ['tw50','棋手','三柱塔累计完美 50 题','50',D=>[D.perfect,50]],
  ['se8','火眼金睛','找不同字达到 Lv 8','L8',D=>[D.maxLv.search,8]],
  ['ro7','任意角度','镜像判断达到 Lv 7','L7',D=>[D.maxLv.rotate,7]],
  ['wc6','老侦探','规则侦探达到 Lv 6','L6',D=>[D.maxLv.wcst,6]],
  ['mx7','图阵行家','图阵推理达到 Lv 7','L7',D=>[D.maxLv.matrix,7]],
  ['fl8','逆流而上','逆流达到 Lv 8','L8',D=>[D.maxLv.flank,8]],
  ['cp6','识字达人','汉字拼合达到 Lv 6','字',D=>[D.maxLv.compose,6]],
  ['br5','联想桥梁','词语桥达到 Lv 5','桥',D=>[D.maxLv.bridge,5]],
  ['dt8','数感敏锐','一眼估数达到 Lv 8','估',D=>[D.maxLv.dots,8]],
  ['tm6','人形时钟','心里数秒达到 Lv 6','秒',D=>[D.maxLv.timer,6]],
  ['sm8','凑数高手','凑数达到 Lv 8','Σ',D=>[D.maxLv.sum,8]],
  ['sy6','逻辑学徒','逻辑判断达到 Lv 6','证',D=>[D.maxLv.syllog,6]],
  ['fa30','漏洞猎人','找漏洞累计答对 30 题','30',D=>[D.fal,30]],
  ['cd5','解码员','密码破译达到 Lv 5','密',D=>[D.maxLv.code,5]],
  ['sh6','过目不忘','购物清单达到 Lv 6','单',D=>[D.maxLv.shop,6]],
  ['sw8','切换自如','上下切换达到 Lv 8','切',D=>[D.maxLv.switch,8]],
  ['sb8','译码机器','符号译码达到 Lv 8','码',D=>[D.maxLv.symbol,8]]]],
 ['思考','#d9480f',[
  ['w1','开动脑筋','完成第一道思考工坊题','思',D=>[D.ws.length,1]],
  ['w10','十次深想','思考工坊累计 10 题','10',D=>[D.ws.length,10]],
  ['w50','思考者','思考工坊累计 50 题','50',D=>[D.ws.length,50]],
  ['w200','思想家','思考工坊累计 200 题','200',D=>[D.ws.length,200]],
  ['wall','十八般武艺','思考工坊十种题型都做过','全',D=>[D.wModes,10]],
  ['w85','惊艳','思考题拿到 85 分以上','85',D=>[D.wTop,85]],
  ['w95','教练服了','思考题拿到 95 分以上','95',D=>[D.wTop,95]],
  ['wdb','辩才','观点交锋拿到 80 分以上 3 次','辩',D=>[D.wDeb,3]],
  ['wfu','追根究底','回答追问 20 次','追',D=>[D.wFu,20]],
  ['ws7','一周深想','连续 7 天都做思考题','7',D=>[D.wBest,7]],
  ['wd30','三十天思考','累计 30 天做过思考题','30',D=>[D.wDays,30]]]],
 ['特别','#ff4fa3',[
  ['full','满分','任意一局表现 100','100',D=>[D.full,1]],
  ['ten','全能日','一天之内玩 10 款不同的游戏','10',D=>[D.allTen?1:0,1]],
  ['early','早起的大脑','早上 7 点前完成一局','晨',D=>[D.early?1:0,1]],
  ['late','夜猫子','晚上 11 点后完成一局','夜',D=>[D.late?1:0,1]],
  ['i15','点子井喷','一局写出 15 条点子','15',D=>[D.ideaMax,15]],
  ['i300','点子银行','累计写下 300 条点子','300',D=>[D.ideaT,300]],
  ['ai5','虚心求教','请 Claude 点评 5 次','问',D=>[D.ai,5]]]]
];
const ACHL=ACH.flatMap(([grp,c,list])=>list.map(a=>({id:a[0],n:a[1],d:a[2],b:a[3],f:a[4],c,grp})));
const unlocked=D=>new Set(ACHL.filter(a=>{const [x,t]=a.f(D);return x>=t}).map(a=>a.id));
function markSeenSilently(){const u=unlocked(derive());S.seen=[...new Set([...(S.seen||[]),...u])]}
if(S.seen===null)markSeenSilently();
function medal(a,lock){return `<svg viewBox="0 0 60 60"><path d="M18 40 12 58l9-4 5 6 4-16M42 40l6 18-9-4-5 6-4-16" fill="${a.c}" opacity=".55"/><circle cx="30" cy="27" r="22" fill="${a.c}"/><circle cx="30" cy="27" r="16.5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/><path d="M14 20a17 17 0 0 1 20-10" stroke="#fff" stroke-opacity=".45" stroke-width="3" fill="none" stroke-linecap="round"/><text x="30" y="32.5" text-anchor="middle" font-family="Outfit,Noto Sans SC,sans-serif" font-weight="800" font-size="${a.b.length>3?11:a.b.length>2?13:16}" fill="#fff">${esc(a.b)}</text></svg>`}

/* ========== 每日计划 ========== */
function ensurePlan(D){
 const k=today(),d=day(k);if(d.plan&&d.plan.length)return d.plan;
 const r=mul(hash(k+'plan')),rs=D.rs;
 const last=id=>{for(let i=rs.length-1;i>=0;i--)if(rs[i].g===id)return rs[i].t;return 0};
 const doms=DKEYS.filter(x=>x!=='cre').sort((a,b)=>(D.dm[a]-D.dm[b])||(r()-.5));
 const pick=[];const okG=G.filter(g=>!hidden(g.id));const weak=okG.filter(g=>g.id!=='idea').sort((a,b)=>(D.dm[a.dom]-D.dm[b.dom])||(last(a.id)-last(b.id)))[0];pick.push(weak.id);
 const others=okG.filter(g=>g.id!=='idea'&&g.id!==weak.id).sort(()=>r()-.5);const used=new Set([weak.dom]);
 for(const g of others){if(pick.length>=planSize()-1)break;if(!used.has(g.dom)){pick.push(g.id);used.add(g.dom)}}
 for(const g of others){if(pick.length>=planSize()-1)break;if(!pick.includes(g.id))pick.push(g.id)}
  if(hidden('idea')){for(const g of others){if(pick.length>=planSize())break;if(!pick.includes(g.id))pick.push(g.id)}d.plan=pick}else d.plan=[...pick,'idea'];d.pm={c:Date.now(),e:0};saveLocal();pushDay(k);return d.plan;
}
const CHN=4;
const chList=()=>{const c=(S.days[today()]||{}).ch;return !c?[]:Array.isArray(c)?c:[c]};
function ensureCh(D){const k=today(),d=day(k);let L=chList();if(L.length>=CHN)return L;
 const plan=d.plan||[],r=mul(hash(k+'ch'+L.length)),pool=G.filter(g=>g.max>1&&!plan.includes(g.id)&&!hidden(g.id)&&!L.some(c=>c.g===g.id));
 while(L.length<CHN&&pool.length){const g=pool.splice(Math.floor(r()*pool.length),1)[0],base=lvOf(g.id,D.rs);L.push({g:g.id,lv:Math.min(g.max,base+2),base})}
 d.cm={c:(d.cm&&d.cm.c)||Date.now(),e:d.ch?Date.now():0};d.ch=L;saveLocal();pushDay(k);return L}
function skipGame(id){const k=today(),d=day(k),D=derive();if(!d.plan||!d.plan.includes(id))return null;const g0=GM[id];
 const cand=G.filter(g=>!hidden(g.id)&&g.id!=='idea'&&!d.plan.includes(g.id)&&!doneToday(g.id));if(!cand.length)return null;
 const same=cand.filter(g=>g.dom===g0.dom),nx=(same.length?same:cand)[Math.floor(Math.random()*(same.length?same:cand).length)];
 d.plan=d.plan.map(x=>x===id?nx.id:x);d.pm={c:(d.pm&&d.pm.c)||Date.now(),e:Date.now()};saveLocal();pushDay(k);return nx}
function setHidden(id,on){const h=new Set(S.set.hide||[]);on?h.add(id):h.delete(id);S.set.hide=[...h];saveLocal();pushSet()}
/* 思考工坊每日两项 */
const wDoneToday=id=>(S.days[today()]?.w||[]).some(w=>w.m===id);
const WN=4;
function ensureWPlan(D){const k=today(),d=day(k);if(d.wp&&d.wp.length>=WN)return d.wp;
 const r=mul(hash(k+'wp')),ok=Object.keys(WM).filter(id=>!hidden('w:'+id));if(!ok.length)return d.wp||[];
 const weakDim=WDK.slice().sort((a,b)=>(D.td[a]-D.td[b])||(r()-.5))[0];
 const lastW=id=>{for(let i=D.ws.length-1;i>=0;i--)if(D.ws[i].m===id)return D.ws[i].t;return 0};
 const wp=(d.wp||[]).filter(id=>WM[id]);
 if(!wp.length)wp.push(ok.filter(id=>WM[id].dims.includes(weakDim)).sort((a,b)=>lastW(a)-lastW(b))[0]||ok[0]);
 while(wp.length<Math.min(WN,ok.length)){const used=new Set(wp.map(x=>WM[x].b));const left=ok.filter(id=>!wp.includes(id)).sort((a,b)=>((used.has(WM[a].b)?1:0)-(used.has(WM[b].b)?1:0))||(lastW(a)-lastW(b))||(r()-.5));if(!left.length)break;wp.push(left[0])}
 d.wm={c:(d.wm&&d.wm.c)||Date.now(),e:d.wp&&d.wp.length?Date.now():0};d.wp=wp;saveLocal();pushDay(k);return d.wp}
function skipWork(id){const k=today(),d=day(k);if(!d.wp||!d.wp.includes(id))return null;
 const cand=Object.keys(WM).filter(x=>!hidden('w:'+x)&&!d.wp.includes(x)&&!wDoneToday(x));if(!cand.length)return null;const nx=cand[Math.floor(Math.random()*cand.length)];
 d.wp=d.wp.map(x=>x===id?nx:x);d.wm={c:(d.wm&&d.wm.c)||Date.now(),e:Date.now()};saveLocal();pushDay(k);return nx}
const chDone=g=>(S.days[today()]?.r||[]).find(r=>r.ch&&r.g===g);
const doneToday=id=>(S.days[today()]?.r||[]).some(r=>r.g===id);

/* ========== 渲染 ========== */
const HABITS=['问 AI 之前，先用 1 分钟写下你自己的答案，再去对照差异。','今天读一篇长文，不看摘要，读完用三句话复述。','开会时手写笔记，不录音转文字，强迫自己边听边提炼。','做一个小决定时，列出至少三个选项和各自代价，再选。','今天找一件事，坚持 25 分钟不碰手机也不问 AI。','睡前回想今天学到的一件事，讲给自己听一遍。','走路时不戴耳机，让大脑自由联想 10 分钟。','遇到不会的问题，先猜一个答案并写下理由，再去查。','今天用心算代替计算器至少三次。','把今天最重要的工作写成一句话，不超过 20 个字。','和一个人讨论一个观点，试着先完整复述对方的说法。','运动 20 分钟以上，有氧运动对注意力的帮助比任何游戏都直接。','今晚提前 30 分钟上床，睡眠不足是脑雾最常见的原因。','读完一段 AI 生成的内容后，找出其中至少一处你不同意的地方。'];

function renderSync(){const z=$('cs-st');if(z)z.textContent=cloudStatus();const tip=$('cloud-tip');if(tip)tip.hidden=!(CF.url&&!S.sync);
 const el=$('sync-st');if(el)el.textContent=cloudOK()?(S.sync&&S.sync.user?'已登录 '+S.sync.user+'，换手机也能接着练':'已开启云同步，换手机也能接着练'):cloud==='cloud'?'已同步到你的 Claude 账号，换手机或电脑都能接着练':cloud==='loading'?'正在连接云端…':'目前只保存在这台设备的浏览器里'}

function flower(D){
 const n=DKEYS.length;let petals='',labels='';
 DKEYS.forEach((k,i)=>{const v=D.dm[k],l=72+v*.85,w=l*.32,a=i*360/n;
  petals+=`<g transform="rotate(${a})"><path d="M0 0C${w} ${-l*.28} ${w*.9} ${-l*.82} 0 ${-l}C${-w*.9} ${-l*.82} ${-w} ${-l*.28} 0 0Z" fill="${DOM[k][2]}"/><path d="M0 -8C${w*.35} ${-l*.35} ${w*.3} ${-l*.75} 0 ${-l*.92}" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
  const rr=Math.max(l+16,78),rad=(a-90)*Math.PI/180,x=Math.cos(rad)*rr,y=Math.sin(rad)*rr;
  labels+=`<text class="lab" x="${x.toFixed(1)}" y="${(y+4).toFixed(1)}" text-anchor="middle">${DOM[k][0]} ${Math.round(v)}</text>`});
 return `<svg viewBox="-185 -175 370 350" role="img" aria-label="十维能力花，脑力值 ${D.bpi}"><circle r="160" fill="none" stroke="#ffffff22" stroke-dasharray="2 6"/><circle r="105" fill="none" stroke="#ffffff1a"/>${petals}<circle r="54" fill="#fff"/><text y="8" text-anchor="middle" font-family="Outfit,sans-serif" font-weight="800" font-size="40" fill="#2747f5">${D.bpi}</text><text y="30" text-anchor="middle" font-size="12" fill="#62657a" font-family="Noto Sans SC,sans-serif">脑力值</text>${labels}</svg>`;
}

function renderHome(D){
 const h=new Date().getHours();$('hi').textContent=(h<5?'夜深了':h<11?'早上好':h<14?'中午好':h<18?'下午好':'晚上好')+'，今天也让大脑转起来';
 $('rank').textContent=`Lv ${D.lv.L} · ${titleOf(D.lv.L)}`;
 $('flower').innerHTML=flower(D);
 $('xpbar').style.width=(D.lv.into/D.lv.need*100)+'%';$('xptx').textContent=`${D.lv.into} / ${D.lv.need} XP · 下一级 Lv ${D.lv.L+1}`;
 $('k-streak').textContent=D.st.cur;$('k-freeze').textContent=D.st.fz;
 const t=today(),mon=addD(t,-dow(t));let wm=0;[...D.rs,...D.ws].forEach(r=>{if(ymd(new Date(r.t))>=mon)wm+=(r.d||0)/60});$('k-week').textContent=Math.round(wm);
 // 计划
 const plan=ensurePlan(D),nd=plan.filter(doneToday).length,nx=plan.find(id=>!doneToday(id));
 const EST={idea:2,nback:2,fallacy:2.5,shop:2,code:2.5,matrix:2,tower:2,corsi:1.5,chain:1.5,timer:1.5};const mins=Math.round(plan.reduce((a,id)=>a+(EST[id]||1.2),0));
 $('plan').innerHTML=`<h3>今日训练<span>${nd} / ${plan.length} · 约 ${mins} 分钟</span></h3>
  ${!nx?`<div class="done-msg">今天的训练全部完成，连续 ${D.st.cur} 天。明天会根据你的弱项换一套。</div>`:''}
  <div class="pl">${plan.map(id=>{const g=GM[id];return `<button class="pli${doneToday(id)?' done':''}" data-g="${id}" style="--c:${dcol(g)}"><span class="gi">${icon(id)}</span><span><b>${g.n}</b><small>${DOM[g.dom][0]}${g.max>1?' · Lv '+lvOf(id,D.rs):''}${id===plan[0]&&id!=='idea'?' · 今日弱项':''}</small></span><span class="st"></span></button>`}).join('')}</div>
  ${nx?`<button class="big" id="go-plan">${nd?'继续：'+GM[nx].n:'开始今日训练'}</button>`:`<button class="big ghost" id="go-free">去训练馆加练</button>`}`;
 renderWCard(D,$('wplan'),true);
 // 越级挑战
 const chs=ensureCh(D),nOk=chs.filter(c=>{const x=chDone(c.g);return x&&x.p>=60}).length,nTry=chs.filter(c=>chDone(c.g)).length;
 $('chal').innerHTML=`<h3>今日越级挑战<span>${nTry} / ${chs.length} · 每个成功 +40 XP</span></h3><div class="pl">${chs.map(ch=>{const cg=GM[ch.g],chr=chDone(ch.g);return `<button class="pli${chr?' done':''}" data-ch="${ch.g}" style="--c:${dcol(cg)}"><span class="gi">${icon(cg.id)}</span><span><b>${cg.n}</b><small>${chr?(chr.p>=60?`成功 · 表现 ${chr.p}`:`表现 ${chr.p}，差一点`):`${DOM[cg.dom][0]} · 挑战 Lv ${ch.lv}（你现在 Lv ${ch.base}）`}</small></span><span class="st"></span></button>`}).join('')}</div><p class="mut" style="margin:10px 0 0;font-size:14px">表现达到 60 算成功，不影响平时的难度。每个挑战每天一次机会${nTry?`，今天已成功 ${nOk} 个`:''}。</p>`;
 // 本周
 const W='一二三四五六日';
 $('week').innerHTML=[...Array(7)].map((_,i)=>{const k=addD(mon,i),d=S.days[k];const cls=complete(k)?'full':D.st.frozen.has(k)?'frz':d&&d.r.length?'part':'';
  return `<div>${W[i]}<i class="${cls}${k===t?' today':''}">${+k.slice(8)}</i></div>`}).join('');
 // 快解锁
 const u=unlocked(D),near=ACHL.filter(a=>!u.has(a.id)).map(a=>{const [x,tg]=a.f(D);return{a,x:Math.max(0,x),tg,r:Math.max(0,x)/tg}}).sort((a,b)=>b.r-a.r).slice(0,3);
 $('near').innerHTML=near.map(o=>`<div class="near" style="--c:${o.a.c}">${medal(o.a)}<div><p><b>${o.a.n}</b> · ${o.a.d}</p><div class="bar"><i style="width:${o.r*100}%"></i></div><small class="num">${Math.min(o.x,o.tg)} / ${o.tg}</small></div></div>`).join('');
 $('habit').textContent=HABITS[hash(t+'h')%HABITS.length];
}

function renderGym(D){
 $('gym').innerHTML=DKEYS.map(k=>{const gs=G.filter(g=>g.dom===k);return `<div class="dom" style="--c:${DOM[k][1]}"><h3>${DOM[k][0]}<span>能力 ${Math.round(D.dm[k])}</span></h3><div class="gg">${gs.map(g=>{const lv=lvOf(g.id,D.rs),st=g.max>1?Math.ceil(lv/g.max*5):Math.min(5,Math.ceil(D.plays[g.id]/4));
  return `<button class="gc${hidden(g.id)?' hid':''}" data-g="${g.id}" style="--c:${dcol(g)}">${icon(g.id)}<b>${g.n}</b><small>${hidden(g.id)?'已隐藏 · ':''}${g.max>1?`Lv ${lv} / ${g.max}`:`${D.plays[g.id]} 局`} · 最佳 ${D.bestP[g.id]}</small><span class="stars">${[1,2,3,4,5].map(i=>`<i class="${i<=st?'on':''}"></i>`).join('')}</span></button>`}).join('')}</div></div>`}).join('');
}

const W_=new Map();
function sized(id,draw){const el=$(id);el._draw=draw;if(!W_.has(id)){const ro=new ResizeObserver(()=>el._draw&&el._draw(el.clientWidth));ro.observe(el);W_.set(id,ro)}draw(el.clientWidth)}

function renderGrow(D){
 const t=today();
 // 脑力值走势
 const pts=[...Array(30)].map((_,i)=>{const k=addD(t,i-29);const [y,m,d]=k.split('-').map(Number);const end=new Date(y,m-1,d,23,59,59).getTime();return{k,v:bpiOf(domains(allR(end)))}});
 sized('bpi-chart',w=>{w=Math.max(280,w);const h=170,pl=34,pr=12,pt=14,pb=24,mx=Math.max(100,Math.ceil(Math.max(...pts.map(p=>p.v))*1.15/100)*100);
  const X=i=>pl+i*(w-pl-pr)/29,Y=v=>pt+(1-v/mx)*(h-pt-pb);
  const grid=[0,.5,1].map(f=>`<line x1="${pl}" x2="${w-pr}" y1="${Y(mx*f)}" y2="${Y(mx*f)}" stroke="var(--line)"/><text x="${pl-6}" y="${Y(mx*f)+4}" text-anchor="end">${Math.round(mx*f)}</text>`).join('');
  const line=pts.map((p,i)=>`${i?'L':'M'}${X(i).toFixed(1)} ${Y(p.v).toFixed(1)}`).join('');
  const last=pts[29];
  $('bpi-chart').innerHTML=`<svg viewBox="0 0 ${w} ${h}">${grid}<path d="${line}L${X(29)} ${Y(0)}L${X(0)} ${Y(0)}Z" fill="var(--co)" opacity=".12"/><path d="${line}" fill="none" stroke="var(--co)" stroke-width="3" stroke-linejoin="round"/><circle cx="${X(29)}" cy="${Y(last.v)}" r="5" fill="var(--co)"/><text x="${X(0)}" y="${h-6}">${+pts[0].k.slice(5,7)}/${+pts[0].k.slice(8)}</text><text x="${X(29)}" y="${h-6}" text-anchor="end">今天 ${last.v}</text></svg>`});
 // 雷达
 const n=DKEYS.length,R=110,pt=(i,v)=>{const a=(i*360/n-90)*Math.PI/180;return[Math.cos(a)*R*v/100,Math.sin(a)*R*v/100]};
 const rings=[25,50,75,100].map(v=>`<polygon points="${DKEYS.map((_,i)=>pt(i,v).map(x=>x.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="var(--line)"/>`).join('');
 const shape=DKEYS.map((k,i)=>pt(i,Math.max(3,D.dm[k])).map(x=>x.toFixed(1)).join(',')).join(' ');
 $('radar').innerHTML=`<svg viewBox="-160 -140 320 280">${rings}${DKEYS.map((k,i)=>{const [x,y]=pt(i,100),[lx,ly]=pt(i,122);return `<line x1="0" y1="0" x2="${x}" y2="${y}" stroke="var(--line)"/><text x="${lx}" y="${ly+4}" text-anchor="middle">${DOM[k][0]}</text>`}).join('')}<polygon points="${shape}" fill="var(--co)" fill-opacity=".22" stroke="var(--co)" stroke-width="2.5"/>${DKEYS.map((k,i)=>{const [x,y]=pt(i,Math.max(3,D.dm[k]));return `<circle cx="${x}" cy="${y}" r="5" fill="${DOM[k][2]}"/>`}).join('')}</svg>
  <div class="rlist">${DKEYS.map(k=>`<div style="--c:${DOM[k][1]}"><span>${DOM[k][0]}</span><b>${Math.round(D.dm[k])}</b></div>`).join('')}</div>`;
 // 周报
 const mon=addD(t,-dow(t)),pmon=addD(mon,-7);
 const inW=(r,a,b)=>{const k=ymd(new Date(r.t));return k>=a&&k<b};
 const tw=D.rs.filter(r=>inW(r,mon,addD(mon,7))),lw=D.rs.filter(r=>inW(r,pmon,mon));
 const sm=a=>Math.round(a.reduce((x,r)=>x+(r.d||0)/60,0)),dd=a=>new Set(a.map(r=>ymd(new Date(r.t)))).size;
 const delta=(a,b)=>a===b?'<em class="mut">持平</em>':a>b?`<em class="up">↑ ${a-b}</em>`:`<em class="down">↓ ${b-a}</em>`;
 const [y0,m0,d0]=mon.split('-').map(Number);const bStart=bpiOf(domains(allR(new Date(y0,m0-1,d0).getTime()-1)));
 const best=tw.slice().sort((a,b)=>rating(b)-rating(a))[0];
 $('report').innerHTML=`<div class="rep"><div><b class="num">${sm(tw)}</b><span>分钟</span><br>${delta(sm(tw),sm(lw))}</div><div><b class="num">${tw.length}</b><span>局</span><br>${delta(tw.length,lw.length)}</div><div><b class="num">${dd(tw)}</b><span>天</span><br>${delta(dd(tw),dd(lw))}</div></div>
  <p class="repn">本周脑力值 ${bStart} → <b>${D.bpi}</b>${D.bpi>bStart?`，涨了 <b class="up">${D.bpi-bStart}</b>`:''}。${best?`本周最佳一局：${esc(GM[best.g].n)} Lv ${best.lv}，表现 ${best.p}。`:'这周还没开练。'}</p>`;
 // 热力图
 const start=addD(mon,-19*7);let cells='';
 for(let w=0;w<20;w++)for(let d=0;d<7;d++){const k=addD(start,w*7+d);if(k>t){cells+='<i class="fut"></i>';continue}
  const m=[...(S.days[k]?.r||[]),...(S.days[k]?.w||[])].reduce((a,r)=>a+(r.d||0)/60,0);cells+=`<i class="${m<=0?'':m<3?'l1':m<6?'l2':m<10?'l3':'l4'}" title="${k} · ${Math.round(m)} 分钟"></i>`}
 $('heat').innerHTML=`<div class="heat">${cells}</div><p class="mut" style="margin:8px 0 0;font-size:13px">每格一天，颜色越深练得越久。</p>`;
 // 累计
 const u=unlocked(D);
 $('tot').innerHTML=[[D.rs.length,'总局数'],[Math.round(D.mins),'总分钟'],[D.st.done,'完成天数'],[D.st.best,'最长连续'],[D.ideaT,'累计点子'],[`${u.size}/${ACHL.length}`,'成就']].map(([v,l])=>`<div><b class="num">${v}</b><span>${l}</span></div>`).join('');
 $('grow-sub').textContent=`Lv ${D.lv.L} ${titleOf(D.lv.L)} · 累计 ${D.xp} XP`;
 // 点子档案
 const ids=D.rs.filter(r=>r.g==='idea'&&r.ideas).slice(-30).reverse();
 $('ideas').innerHTML=ids.length?ids.map(r=>`<details class="idea-d"><summary>${esc(r.prompt)}<span>${esc(ymd(new Date(r.t)).slice(5))} · ${r.ideas.length} 条${r.ai?' · 原创 '+esc(r.ai.o):''}</span></summary><ul>${r.ideas.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>`).join(''):'<p class="mut" style="margin:0">玩一局“点子风暴”，你写下的点子会存在这里。</p>';
}

function renderAch(D){
 const u=unlocked(D);$('ach-sub').textContent=`${u.size} / ${ACHL.length} 已解锁`;
 $('medals').innerHTML=ACH.map(([grp])=>`<p class="mhead">${grp}</p>`+ACHL.filter(a=>a.grp===grp).map(a=>{const ok=u.has(a.id),[x,tg]=a.f(D);
  return `<div class="md${ok?'':' lock'}" style="--c:${a.c}">${medal(a)}<b>${a.n}</b><small>${a.d}</small>${ok?'':`<div class="bar"><i style="width:${Math.min(100,Math.max(0,x)/tg*100)}%"></i></div>`}</div>`}).join('')).join('');
}

let TAB='home';
function renderAll(){const D=derive();renderHome(D);if(TAB==='gym')renderGym(D);if(TAB==='think')renderThink(D);if(TAB==='grow')renderGrow(D);if(TAB==='ach')renderAch(D);renderSync()}
function showTab(s){TAB=s;document.querySelectorAll('.scr').forEach(x=>x.hidden=x.id!=='s-'+s);document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.s===s));window.scrollTo(0,0);renderAll()}

/* ========== 弹层 ========== */
function sheet(html){$('sheet').innerHTML=html;$('sheet').hidden=false;$('sheet-bg').hidden=false}
function closeSheet(){$('sheet').hidden=true;$('sheet-bg').hidden=true}
function gameSheet(id){
 const g=GM[id],D=derive(),rs=D.rs.filter(r=>r.g===id).slice(-20),lv=lvOf(id,D.rs),h=hidden(id),inPlan=(S.days[today()]?.plan||[]).includes(id)&&!doneToday(id);
 const sp=rs.length>1?(()=>{const w=300,h=60,mx=100;return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="${rs.map((r,i)=>`${i?'L':'M'}${(i*(w-8)/(rs.length-1)+4).toFixed(1)} ${(h-4-rating(r)/mx*(h-8)).toFixed(1)}`).join('')}" fill="none" stroke="${DOM[g.dom][2]}" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>`})():'';
 sheet(`<div class="sh-h" style="--c:${dcol(g)}"><span class="gi">${icon(id)}</span><div><h2>${g.n}</h2><p>${DOM[g.dom][0]} · ${g.max>1?`难度 Lv ${lv} / ${g.max}`:'无难度分级'}</p></div></div>
  <p class="d">${g.desc}</p><div class="sci">${g.sci}</div>
  <div class="gstat"><div><b class="num">${g.max>1?lv:'—'}</b><span>当前难度</span></div><div><b class="num">${D.bestP[id]}</b><span>最佳表现</span></div><div><b class="num">${D.plays[id]}</b><span>已玩局数</span></div></div>
  ${sp?`<div class="spark"><p class="mut" style="margin:0 0 4px;font-size:13px">最近 ${rs.length} 局的综合评分</p>${sp}</div>`:''}
  <button class="big" id="sh-go" style="background:${dcol(g)}">开始训练</button>
  <div class="duo3">${inPlan?'<button class="big ghost" id="sh-skip">今天跳过</button>':''}<button class="big ghost" id="sh-hide">${h?'恢复出现':'不再出现'}</button></div>`);
 $('sh-go').onclick=()=>{closeSheet();startGame(id,{plan:inPlan})};
 if($('sh-skip'))$('sh-skip').onclick=()=>{const nx=skipGame(id);closeSheet();renderAll();toast(nx?`已换成：${nx.n}`:'没有可以替换的游戏了')};
 $('sh-hide').onclick=()=>{setHidden(id,!h);if(!h&&inPlan)skipGame(id);closeSheet();renderAll();toast(h?'已恢复，会重新出现在每日计划里':'已隐藏，不会再排进每日计划。可在设置里恢复')};
}
function settingsSheet(){
 const seg=(k,opts)=>`<div class="seg" data-k="${k}">${opts.map(([v,l])=>`<button data-v="${v}" class="${S.set[k]===v?'on':''}">${l}</button>`).join('')}</div>`;
 sheet(`<h2 style="margin:0 0 6px;font-size:26px">设置</h2>
  <div class="set-row"><p>音效</p>${seg('sound',[[true,'开'],[false,'关']])}</div>
  <div class="set-row"><p>震动反馈<small>仅部分安卓手机支持</small></p>${seg('buzz',[[true,'开'],[false,'关']])}</div>
  <div class="set-row"><p>每日训练量<small>从明天的计划开始生效</small></p>${seg('size',[[5,'标准 5 项'],[3,'轻量 3 项']])}</div>
  <div class="set-row" style="display:block"><p>已隐藏的游戏和题型<small>点一下就恢复</small></p><div class="hidl" id="hidl"></div></div>
  <div class="set-row"><p>数据保存<small id="sync-st"></small></p></div>
  ${CF.url?'<div class="set-row" style="border:0;padding-bottom:0"><p>账号与同步<small id="cs-st"></small></p></div><div id="cs"></div>':''}
  <div class="set-row"><p>存档备份<small>换手机或清理浏览器前，先导出存档码保存好</small></p><div class="seg"><button id="ex-btn">导出</button><button id="im-btn">导入</button></div></div><div class="io" id="io"></div>
  <div class="sci" style="margin-top:16px">关于效果：研究显示脑力训练的进步主要体现在练过的任务上，它能让大脑每天“开机”，但不能替代睡眠、运动和不依赖 AI 的深度思考。脑雾长期不缓解，请去医院检查。</div>
  <button class="big alt" id="sh-close">完成</button>`);
 renderSync();renderCloudBox();
 const drawHid=()=>{const h=S.set.hide||[];$('hidl').innerHTML=h.length?h.map(x=>`<button data-h="${esc(x)}">${esc(x.startsWith('w:')?(WM[x.slice(2)]||{n:x}).n:(GM[x]||{n:x}).n)} ✕</button>`).join(''):'<span class="mut" style="font-size:14px">没有隐藏任何内容</span>'};drawHid();
 $('hidl').onclick=e=>{const b=e.target.closest('[data-h]');if(!b)return;setHidden(b.dataset.h,false);drawHid();renderAll();toast('已恢复')};
 $('sheet').querySelectorAll('.seg').forEach(s=>s.onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=s.dataset.k;let v=b.dataset.v;v=v==='true'?true:v==='false'?false:+v;S.set[k]=v;saveLocal();pushSet();s.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))});
 $('sh-close').onclick=closeSheet;
 $('ex-btn').onclick=()=>{let code='';try{code=btoa(unescape(encodeURIComponent(JSON.stringify({v:1,days:S.days,set:S.set}))))}catch(e){}
  $('io').innerHTML='<textarea id="io-t" readonly aria-label="存档码"></textarea><button class="big ghost" id="io-c">复制存档码</button>';$('io-t').value=code;
  $('io-c').onclick=async()=>{try{await navigator.clipboard.writeText(code);toast('已复制，粘贴到备忘录保存')}catch(e){$('io-t').select();toast('请长按文本框手动复制')}}};
 $('im-btn').onclick=()=>{$('io').innerHTML='<textarea id="io-t" placeholder="把之前导出的存档码粘贴到这里" aria-label="粘贴存档码"></textarea><button class="big" id="io-i">导入并合并</button>';
  $('io-i').onclick=()=>{try{const x=JSON.parse(decodeURIComponent(escape(atob($('io-t').value.trim()))));if(!x||!x.days)throw 0;let n=0;Object.values(x.days).forEach(d=>{if(d&&d.k){mergeDoc(d);n++;pushDay(d.k)}});markSeenSilently();saveLocal();renderAll();$('io').innerHTML='';toast(`已导入 ${n} 天的记录`)}catch(e){toast('存档码不对，检查一下是否复制完整')}}};
}

/* ========== 声音与特效 ========== */
let AC=null;
function sfx(k){if(!S.set.sound)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t=AC.currentTime,o=AC.createOscillator(),gn=AC.createGain();
 o.type=k==='bad'?'triangle':'sine';const f={ok:880,bad:200,tick:540,win:660}[k]||440;o.frequency.setValueAtTime(f,t);if(k==='win'){o.frequency.setValueAtTime(880,t+.12);o.frequency.setValueAtTime(1175,t+.24)}
 gn.gain.setValueAtTime(.0001,t);gn.gain.exponentialRampToValueAtTime(k==='tick'?.04:.1,t+.01);gn.gain.exponentialRampToValueAtTime(.0001,t+(k==='win'?.5:k==='bad'?.25:.14));
 o.connect(gn).connect(AC.destination);o.start(t);o.stop(t+.6)}catch(e){}}
const buzz=()=>{if(S.set.buzz&&navigator.vibrate)try{navigator.vibrate(30)}catch(e){}};
function confetti(n=140){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const cv=$('fx'),x=cv.getContext('2d'),dpr=devicePixelRatio||1;cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;x.scale(dpr,dpr);
 const C=['#ffd23f','#ff5b3a','#12b886','#22a8ff','#ff4fa3','#8a6bff','#fff'];
 const P=[...Array(n)].map(()=>({x:innerWidth/2+(Math.random()-.5)*80,y:innerHeight*.45,vx:(Math.random()-.5)*12,vy:-Math.random()*13-4,r:Math.random()*6+4,c:C[Math.floor(Math.random()*C.length)],a:Math.random()*6,va:(Math.random()-.5)*.3}));
 let f=0;(function step(){x.clearRect(0,0,innerWidth,innerHeight);P.forEach(p=>{p.vy+=.35;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.a+=p.va;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;x.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);x.restore()});
  if(++f<110)requestAnimationFrame(step);else x.clearRect(0,0,innerWidth,innerHeight)})();
}
function toast(t){const el=$('toast');el.textContent=t;el.hidden=false;clearTimeout(toast._t);toast._t=setTimeout(()=>el.hidden=true,2200)}

/* ========== 游戏运行 ========== */
let T={iv:[],to:[],keys:[],fn:[]},RUN=null;
function clearT(){T.iv.forEach(clearInterval);T.to.forEach(clearTimeout);T.keys.forEach(f=>removeEventListener('keydown',f));T.fn.forEach(f=>{try{f()}catch(e){}});T={iv:[],to:[],keys:[],fn:[]}}
function hud(a){$('ov-hud').innerHTML=a.map(s=>`<span>${esc(s)}</span>`).join('')}
function openOv(g){const ov=$('ov');ov.style.setProperty('--g',DOM[g.dom][2]);$('ov-name').textContent=g.n;hud([]);ov.hidden=false;document.body.style.overflow='hidden'}
function closeOv(){clearT();RUN=null;$('ov').hidden=true;$('ov').classList.remove('paper');$('ov-body').classList.remove('wkb');document.body.style.overflow='';renderAll()}

function startGame(id,opt={}){
 const g=GM[id],D=derive(),base=lvOf(id,D.rs),lv=opt.ch?opt.lv:base;
 clearT();$('ov').classList.remove('paper');$('ov-body').classList.remove('wkb');openOv(g);RUN={id,plan:!!opt.plan,ch:!!opt.ch,base,phase:'intro'};
 $('ov-body').innerHTML=`<div class="intro"><span class="gi">${icon(id)}</span><h2>${g.n}</h2>${g.max>1?`<span class="lvl">${opt.ch?'越级挑战 · ':'难度 '}Lv ${lv} / ${g.max}</span>`:''}<p>${g.how(lv)}</p><button class="gbtn" id="ov-go">开始</button></div>`;
 $('ov-go').onclick=()=>countdown(id,lv);
}
function countdown(id,lv){
 RUN.phase='cd';sfx('tick');let n=3;const b=$('ov-body');
 const tick=()=>{if(n===0){play(id,lv);return}b.innerHTML=`<div class="cd">${n}</div>`;sfx('tick');n--;T.to.push(setTimeout(tick,700))};tick();
}
function play(id,lv){
 const g=GM[id],practice=doneToday(id),k=today(),t0=performance.now();RUN.phase='play';
 const body=$('ov-body');body.innerHTML='';
 const c={el:body,lv,practice,rng:RUN.ch?mul(hash(k+id+'ch')):practice?Math.random:mul(hash(k+id)),hud,sfx,buzz,
  every:(f,ms)=>T.iv.push(setInterval(f,ms)),after:(f,ms)=>T.to.push(setTimeout(f,ms)),
  onKey:f=>{T.keys.push(f);addEventListener('keydown',f)},cleanup:f=>T.fn.push(f),
  done:res=>{if(RUN&&RUN.phase==='play'){RUN.phase='res';clearT();finish(g,lv,res,(performance.now()-t0)/1000)}}};
 g.run(c);
}
function finish(g,lv,res,secs){
 const k=today(),before=derive(),u0=new Set(S.seen||[]),wasDone=complete(k);
 const prevBest=before.rs.filter(r=>r.g===g.id).reduce((a,r)=>Math.max(a,g.id==='idea'?r.s:rating(r)),-1);
 const r={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),g:g.id,lv,nl:Math.max(1,Math.min(g.max,lv+(res.delta||0))),p:Math.round(res.p),s:res.s,u:res.u,d:Math.round(secs),t:Date.now()};
 if(res.detail)r.detail=res.detail;if(RUN&&RUN.ch){r.ch=1;r.nl=RUN.base}if(res.extra)Object.assign(r,res.extra);
 day(k).r.push(r);saveLocal();pushDay(k);
 const D=derive(),u1=unlocked(D),newA=ACHL.filter(a=>u1.has(a.id)&&!u0.has(a.id));S.seen=[...new Set([...(S.seen||[]),...u1])];saveLocal();
 const nowDone=!wasDone&&complete(k),gain=D.xp-before.xp,lvUp=D.lv.L>before.lv.L;
 const pb=prevBest>=0&&(g.id==='idea'?r.s:rating(r))>prevBest;
 const plan=S.days[k].plan||[],nx=RUN&&RUN.plan?plan.find(id=>!doneToday(id)):null;
 const C=2*Math.PI*70;
 $('ov-body').innerHTML=`<div class="res">
  <div class="ring"><svg viewBox="0 0 170 170"><circle cx="85" cy="85" r="70" stroke="#ffffff22"/><circle id="rg" cx="85" cy="85" r="70" stroke="${DOM[g.dom][2]}" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}" style="transition:stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)"/></svg><div><b>${r.p}</b><span>本局表现</span></div></div>
  <div class="rraw">${esc(r.s)} ${esc(r.u)}${res.detail&&res.detail.rt?` · 平均 ${res.detail.rt} 毫秒`:''}</div>
  <div class="chipsr">${r.ch?(r.p>=60?'<span class="hot">越级挑战成功 +40 XP</span>':'<span>没达到 60，难度不受影响</span>'):g.max>1?(r.nl>lv?`<span class="hot">难度升级 → Lv ${r.nl}</span>`:r.nl<lv?`<span>难度回调 → Lv ${r.nl}</span>`:`<span>难度保持 Lv ${lv}</span>`):''}${pb?'<span class="hot">个人新纪录</span>':''}${r.p>=100?'<span class="hot">满分</span>':''}${!r.ch&&RUN&&!RUN.plan&&doneToday(g.id)&&before.rs.some(x=>x.g===g.id&&ymd(new Date(x.t))===k)?'<span>今日加练</span>':''}</div>
  ${nowDone?`<div class="newach" style="background:var(--rea);color:#fff"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" fill="#fff"/><path d="M13 23l6 6 12-13" stroke="#12b886" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><p>今日训练完成！<small>连续 ${D.st.cur} 天 · 额外奖励已计入经验</small></p></div>`:''}
  <div class="rxp"><p><span>+${gain} XP</span><span>Lv ${D.lv.L} · ${titleOf(D.lv.L)}</span></p><div class="xpb"><i id="rxb" style="width:${lvUp?0:before.lv.into/before.lv.need*100}%"></i></div></div>
  ${newA.map(a=>`<div class="newach">${medal(a)}<p>解锁成就：${a.n}<small>${a.d}</small></p></div>`).join('')}
  ${g.id==='idea'&&r.ideas&&r.ideas.length&&SAMPLE?`<div class="ai" id="ai"><button class="gbtn w" id="ai-go">请 Claude 点评我的点子</button></div>`:''}
  ${nx?`<button class="gbtn" id="r-next">下一项：${GM[nx].n}</button>`:''}
  <div class="duo"><button id="r-again">再来一局</button><button id="r-back">${nx?'先休息':'完成'}</button></div>
 </div>`;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{const rg=$('rg');if(rg)rg.style.strokeDashoffset=C*(1-r.p/100);const xb=$('rxb');if(xb)xb.style.width=(D.lv.into/D.lv.need*100)+'%'}));
 sfx(r.p>=70?'win':'ok');
 if(nx)$('r-next').onclick=()=>startGame(nx,{plan:true});
 $('r-again').onclick=()=>startGame(g.id,{plan:false});
 $('r-back').onclick=closeOv;
 if($('ai-go'))$('ai-go').onclick=()=>review(r);
 if(newA.length||nowDone||pb)setTimeout(()=>confetti(newA.length||nowDone?160:80),350);
 if(lvUp)setTimeout(()=>{if(RUN&&RUN.phase!=='res'){toast(`升级到 Lv ${D.lv.L} · ${titleOf(D.lv.L)}`);return}levelUp(D.lv.L)},900);
}
function levelUp(L){
 const w=document.createElement('div');w.className='lvup';
 w.innerHTML=`<div><p style="margin:0;opacity:.85">升级</p><b>Lv ${L}</b><h2>${titleOf(L)}</h2><p>${L%5===0||TITLES.some(t=>t[0]===L)?'获得新称号！':'大脑又清醒了一点。'}</p><button class="gbtn w">继续</button></div>`;
 document.body.appendChild(w);confetti(200);sfx('win');w.querySelector('button').onclick=()=>w.remove();
}
async function review(r){
 const box=$('ai');box.innerHTML='<p style="margin:0">Claude 正在读你的点子…</p>';
 try{
  const v=await SAMPLE.json(`你是一位温和但专业的创造力教练。用户在 90 秒内、没有借助 AI，针对题目「${r.prompt}」写下了这些点子：\n${r.ideas.map((x,i)=>`${i+1}. ${x}`).join('\n')}\n\n请用简体中文评估，只返回 JSON：{"originality":0到100的整数，衡量点子整体的新颖程度,"categories":这些点子覆盖了几个明显不同的思路方向（整数）,"best":"最有原创性的一条，照抄原文","comment":"一到两句具体的评价和下次可以尝试的思路方向","more":["三条用户没有想到、方向各不相同的点子，每条不超过 25 字"]}`,{modelTier:'default'});
  const o=Math.max(0,Math.min(100,Math.round(+v.originality||0)));
  box.innerHTML='<h4></h4><p style="margin:0" id="ai-c"></p><p style="margin:8px 0 0" id="ai-b"></p><p style="margin:8px 0 0;opacity:.8">你可以再想想这些方向：</p><ul id="ai-m"></ul>';
  box.querySelector('h4').textContent=`原创性 ${o} · 覆盖 ${+v.categories||0} 个思路方向`;
  $('ai-c').textContent=v.comment||'';$('ai-b').textContent=v.best?`最亮的一条：${v.best}`:'';
  (v.more||[]).slice(0,3).forEach(x=>{const li=document.createElement('li');li.textContent=x;$('ai-m').appendChild(li)});
  const d=S.days[ymd(new Date(r.t))];const rr=d&&d.r.find(x=>x.id===r.id);if(rr){rr.ai={o,c:+v.categories||0};saveLocal();pushDay(d.k)}
  const D=derive(),u1=unlocked(D),na=ACHL.filter(a=>u1.has(a.id)&&!(S.seen||[]).includes(a.id));if(na.length){S.seen=[...new Set([...(S.seen||[]),...u1])];saveLocal();na.forEach(a=>toast('解锁成就：'+a.n));confetti(120)}
 }catch(e){box.innerHTML='<p style="margin:0">暂时没能拿到点评，稍后可以在下一局再试。</p>'}
}


/* ========== 思考工坊 ========== */
const wIcon=id=>`<svg viewBox="0 0 24 24"><path d="${W.P[id]}"/></svg>`;
const wBest=(id,D)=>D.ws.filter(w=>w.m===id).reduce((a,w)=>Math.max(a,w.sc),0);
const wCount=(id,D)=>D.ws.filter(w=>w.m===id).length;
function renderWCard(D,el,home){if(!el)return;
 const wp=ensureWPlan(D),nd=wp.filter(wDoneToday).length,nx=wp.find(id=>!wDoneToday(id));
 el.innerHTML=`<h3>思考工坊<span>${nd} / ${wp.length} · 约 ${wp.reduce((a,id)=>a+WM[id].mins,0)} 分钟</span></h3>
  ${!wp.length?'<p class="mut" style="margin:0">所有题型都被你隐藏了，去设置里恢复几个吧。</p>':''}
  ${wp.length&&!nx?'<div class="done-msg">今天的深度思考完成了。想多练可以去工坊随便挑。</div>':''}
  <div class="pl">${wp.map(id=>{const m=WM[id];return `<button class="pli${wDoneToday(id)?' done':''}" data-w="${id}" style="--c:${m.c}"><span class="gi">${wIcon(id)}</span><span><b>${m.n}</b><small>${m.bn} · ${m.dims.map(d=>W.DIMS[d][0]).join(' ')}</small></span><span class="st"></span></button>`}).join('')}</div>
  ${nx?`<button class="big" id="${home?'go-w':'go-w2'}" style="background:${WM[nx].c}">${nd?'继续：'+WM[nx].n:'开始今日思考'}</button>`:home?'<button class="big ghost" id="go-think">去思考工坊</button>':''}`;
}
function renderThink(D){
 renderWCard(D,$('wplan2'),false);
 const td=D.td,avg=Math.round(WDK.reduce((a,k)=>a+td[k],0)/WDK.length);
 $('tdims').innerHTML=`<p class="mut" style="margin:0 0 10px;font-size:13px">每个能力取最近 5 次相关题目的平均分。思考力 ${avg}</p>`+WDK.map(k=>`<div class="tdim"><span>${W.DIMS[k][0]}<small>${W.DIMS[k][1]}</small></span><i><em style="width:${td[k]}%"></em></i><b class="num">${Math.round(td[k])}</b></div>`).join('');
 $('boards').innerHTML=W.BOARDS.map(([bid,bn,bd,c,ids])=>`<div class="dom" style="--c:${c}"><h3>${bn}<span>${bd}</span></h3><div class="gg">${ids.map(id=>{const m=WM[id],h=hidden('w:'+id),n=wCount(id,D);
  return `<button class="gc wc${h?' hid':''}" data-wm="${id}" style="--c:${c}">${wIcon(id)}<b>${m.n}</b><small>${h?'已隐藏':n?`${n} 次 · 最佳 ${wBest(id,D)}`:'还没做过'}</small><span class="tags">${m.dims.map(d=>`<i>${W.DIMS[d][0]}</i>`).join('')}</span></button>`}).join('')}</div></div>`).join('');
 const recent=D.ws.slice(-20).reverse();
 $('whist').innerHTML=recent.length?recent.map(w=>{const m=WM[w.m]||{n:w.m,c:'#888'};return `<details class="idea-d"><summary>${esc(w.q)}<span>${esc(ymd(new Date(w.t)).slice(5))} · ${esc(m.n)} · ${w.sk?'跳过 · 0 分':w.sc+' 分'}${w.fu?' · 已答追问':''}</span></summary><p class="wh-a">${esc(w.a)}</p>${w.fb?`<p class="wh-f"><b>做得好</b>${esc(w.fb.good)}</p><p class="wh-f"><b>改进</b>${esc(w.fb.fix)}</p>${w.fb.x?`<p class="wh-f"><b>参考</b>${esc(w.fb.x)}</p>`:''}`:''}${w.fu?`<p class="wh-f"><b>追问</b>${esc(w.fb.follow)}<br>${esc(w.fu.a)}<br><i>${esc(w.fu.r)}</i></p>`:''}</details>`}).join(''):'<p class="mut" style="margin:0">做完的题目和 AI 点评都会存在这里，随时回看。</p>';
 $('think-sub').textContent=`已完成 ${D.ws.length} 题 · ${Object.keys(WM).length} 种题型 · AI 出题和点评`;
}
function workSheet(id){
 const m=WM[id],D=derive(),h=hidden('w:'+id),inPlan=(S.days[today()]?.wp||[]).includes(id)&&!wDoneToday(id);
 sheet(`<div class="sh-h" style="--c:${m.c}"><span class="gi">${wIcon(id)}</span><div><h2>${m.n}</h2><p>${m.bn} · 约 ${m.mins} 分钟</p></div></div>
  <p class="d">${m.desc}</p>
  <div class="sci"><b>训练的能力</b><br>${m.dims.map(d=>`${W.DIMS[d][0]}：${W.DIMS[d][1]}`).join('<br>')}</div>
  <div class="gstat"><div><b class="num">${wCount(id,D)}</b><span>已做次数</span></div><div><b class="num">${wBest(id,D)}</b><span>最高分</span></div><div><b class="num">${m.dims.map(d=>Math.round(D.td[d])).join('/')}</b><span>相关能力</span></div></div>
  <button class="big" id="sh-go" style="background:${m.c}">开始</button>
  <div class="duo3">${inPlan?'<button class="big ghost" id="sh-skip">跳过 · 记 0 分</button>':''}<button class="big ghost" id="sh-hide">${h?'恢复出现':'不再出现'}</button></div>`);
 $('sh-go').onclick=()=>{closeSheet();startWork(id,inPlan)};
 if($('sh-skip'))$('sh-skip').onclick=()=>{const k=today(),d=day(k),dims={};WM[id].dims.forEach(x=>dims[x]=0);(d.w=d.w||[]).push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),t:Date.now(),m:id,q:WM[id].n,a:'（跳过）',sc:0,dims,sk:1,d:0,fb:{good:'',fix:'',better:'',follow:'',x:''}});(S.wc=S.wc||{})[id]={_del:1,_t:Date.now()};cloudPush('settings');saveLocal();pushDay(k);closeSheet();renderAll();toast('已跳过，这题记 0 分')};
 $('sh-hide').onclick=()=>{setHidden('w:'+id,!h);if(!h){const d=S.days[today()];if(d&&d.wp&&d.wp.includes(id)&&!wDoneToday(id))skipWork(id)}closeSheet();renderAll();toast(h?'已恢复，会重新出现在每日计划里':'已隐藏，不会再排进每日计划。可在设置里恢复')};
}
let NEWS=null;
async function aiCall(tier,messages,max_tokens,temperature){
 const r=await fetch(CF.url.replace(/\/$/,'')+'/functions/v1/ai',{method:'POST',headers:{apikey:CF.key,Authorization:'Bearer '+CF.key,'Content-Type':'application/json'},body:JSON.stringify({op:'chat',tier,messages,max_tokens,temperature}),signal:AbortSignal.timeout(120000)});
 const d=await r.json();if(!r.ok||d.error)throw new Error(d.error||'HTTP '+r.status);return d.text||''}
async function getNews(){if(NEWS&&NEWS.k===today())return NEWS.items;
 const r=await fetch(CF.url.replace(/\/$/,'')+'/functions/v1/ai',{method:'POST',headers:{apikey:CF.key,Authorization:'Bearer '+CF.key,'Content-Type':'application/json'},body:JSON.stringify({op:'news'}),signal:AbortSignal.timeout(30000)});
 const d=await r.json();const items=(d.items||[]).filter(x=>!/死亡|遇难|身亡|爆炸|袭击|丧生/.test(x.title));NEWS={k:today(),items};return items}
function startWork(id,plan){
 const m=WM[id];if(!CF.url){toast('思考工坊需要联网的 AI，当前版本没有配置');return}
 clearT();const ov=$('ov');ov.classList.add('paper');ov.style.setProperty('--g',m.c);$('ov-name').textContent='思考工坊 · '+m.n;hud([]);ov.hidden=false;document.body.style.overflow='hidden';
 RUN={id:'w:'+id,work:true,plan:!!plan,phase:'intro'};
 const body=$('ov-body');body.classList.add('wkb');
 const api={body,toast,sfx,confetti:()=>confetti(140),cleanup:f=>T.fn.push(f),dirty:()=>{if(RUN)RUN.phase='play'},
  ai:aiCall,news:getNews,close:closeOv,start:(nid,pl)=>startWork(nid,pl),
  mem:()=>{S.wc=S.wc||{};let o=S.wc[id];if(!o||o._del)o=S.wc[id]={};return o},memSave:o=>{o._t=Date.now();(S.wc=S.wc||{})[id]=o;saveLocal();cloudPush('settings')},memClear:()=>{(S.wc=S.wc||{})[id]={_del:1,_t:Date.now()};saveLocal();cloudPush('settings')},
  save:rec=>{const k=today(),before=derive(),u0=new Set(S.seen||[]);rec.id=Date.now().toString(36)+Math.random().toString(36).slice(2,6);rec.t=Date.now();
   const d=day(k);(d.w=d.w||[]).push(rec);saveLocal();pushDay(k);
   const D=derive(),u1=unlocked(D),newA=ACHL.filter(a=>u1.has(a.id)&&!u0.has(a.id));S.seen=[...new Set([...(S.seen||[]),...u1])];saveLocal();if(RUN)RUN.phase='res';
   const nxId=RUN&&RUN.plan?(d.wp||[]).find(x=>!wDoneToday(x)):null;
   if(D.lv.L>before.lv.L)setTimeout(()=>toast(`升级到 Lv ${D.lv.L} · ${titleOf(D.lv.L)}`),1200);
   return{gain:D.xp-before.xp,L:D.lv.L,lvUp:D.lv.L>before.lv.L,newA,next:nxId?WM[nxId]:null}},
  followUp:(rid,a,r)=>{for(const d of Object.values(S.days)){const w=(d.w||[]).find(x=>x.id===rid);if(w){if(!w.fu){w.fu={a:a.slice(0,3000),r:r.slice(0,1500)};saveLocal();pushDay(d.k);return 10}return 0}}return 0}};
 if(cloudOK()){body.innerHTML='<div class="wk-load"><div class="dots"><i></i><i></i><i></i></div><p>正在同步你在其他设备上的进度…</p></div>';const r0=RUN;
  Promise.race([cloudPull(true),new Promise(r=>setTimeout(r,3500))]).then(()=>{if(RUN===r0&&!$('ov').hidden)W.run(id,api)})}
 else W.run(id,api);
}

/* ========== 事件 ========== */
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b)showTab(b.dataset.s)};
document.addEventListener('click',e=>{
 const chb=e.target.closest('[data-ch]');if(chb){const g=chb.dataset.ch;if(chDone(g)){toast('这个挑战今天已经用过了，试试别的');return}const ch=chList().find(c=>c.g===g);if(ch)startGame(ch.g,{ch:true,lv:ch.lv});return}
 const wp=e.target.closest('[data-w]');if(wp){if(wDoneToday(wp.dataset.w))startWork(wp.dataset.w,false);else workSheet(wp.dataset.w);return}
 const wm=e.target.closest('[data-wm]');if(wm){workSheet(wm.dataset.wm);return}
 if(e.target.closest('#go-w')||e.target.closest('#go-w2')){const nx=(day(today()).wp||[]).find(x=>!wDoneToday(x));if(nx)startWork(nx,true);return}
 if(e.target.closest('#go-think')){showTab('think');return}
 const p=e.target.closest('.pli');if(p){gameSheet(p.dataset.g);return}
 const gc=e.target.closest('.gc');if(gc){gameSheet(gc.dataset.g);return}
 if(e.target.closest('#go-plan')){const plan=day(today()).plan||[];const nx=plan.find(id=>!doneToday(id));if(nx)startGame(nx,{plan:true});return}
 if(e.target.closest('#go-free')){showTab('gym');return}
});
$('btn-set').onclick=settingsSheet;
$('sheet-bg').onclick=closeSheet;
let exitArm=0;
$('ov-x').onclick=()=>{if(!RUN||RUN.phase==='intro'||RUN.phase==='res'){closeOv();return}
 if(Date.now()-exitArm<2500){closeOv();return}exitArm=Date.now();toast(RUN.work?'再点一次退出，写的内容不会保存':'再点一次退出，本局不保存')};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){renderAll();cloudPull()}});
addEventListener('online',()=>cloudPull(true));
if($('cloud-tip'))$('cloud-tip').querySelector('button').onclick=settingsSheet;

if(cloudOK()){Promise.race([cloudPull(true),new Promise(r=>setTimeout(r,3000))]).then(renderAll)}else renderAll();
initCloud();
})();
