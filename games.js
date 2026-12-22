/* 十款游戏。每款 run(c) 接收上下文 c：
   c.el 容器, c.lv 当前难度, c.rng 随机数, c.hud(数组), c.every/c.after/c.onKey 计时与按键,
   c.sfx(类型), c.buzz(), c.practice, c.done({p 表现0-100, s 原始成绩, u 单位, delta 难度变化, detail, extra}) */
(function(){
const ri=(r,n)=>Math.floor(r()*n);
const shuf=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=ri(r,i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const cl=(v,a=0,b=100)=>Math.max(a,Math.min(b,Math.round(v)));
const q=(c,id)=>c.el.querySelector('#'+id);
const flash=(el,cls)=>{el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)};

// 通用图形
function poly(pts,col,out){return `<polygon points="${pts.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ')}" ${out?`fill="none" stroke="${col}" stroke-width="5" stroke-linejoin="round"`:`fill="${col}"`}/>`}
function shp(k,x,y,r,col,out){
 const f=out?`fill="none" stroke="${col}" stroke-width="5"`:`fill="${col}"`;
 if(k==='circle')return `<circle cx="${x}" cy="${y}" r="${r}" ${f}/>`;
 if(k==='square')return `<rect x="${x-r*.88}" y="${y-r*.88}" width="${r*1.76}" height="${r*1.76}" rx="${r*.2}" ${f}/>`;
 if(k==='tri')return poly([[x,y-r],[x+r*1.02,y+r*.78],[x-r*1.02,y+r*.78]],col,out);
 if(k==='diamond')return poly([[x,y-r*1.1],[x+r*.9,y],[x,y+r*1.1],[x-r*.9,y]],col,out);
 if(k==='hex')return poly([0,1,2,3,4,5].map(i=>[x+r*Math.cos(i*Math.PI/3),y+r*Math.sin(i*Math.PI/3)]),col,out);
 if(k==='star')return poly([...Array(10)].map((_,i)=>{const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r*1.05;return[x+rr*Math.cos(a),y+rr*Math.sin(a)]}),col,out);
 if(k==='cross'){const a=r*.36;return poly([[x-a,y-r],[x+a,y-r],[x+a,y-a],[x+r,y-a],[x+r,y+a],[x+a,y+a],[x+a,y+r],[x-a,y+r],[x-a,y+a],[x-r,y+a],[x-r,y-a],[x-a,y-a]],col,out)}
 return '';
}
const PAL=['#ff5b3a','#12b886','#f5a000','#2747f5'];

const PROMPTS=['一把雨伞，除了挡雨还能拿来做什么？','如果人类再也不需要睡觉，社会会发生哪些变化？','一个空矿泉水瓶有哪些用途？','一家开了 30 年的小面馆突然排起长队，可能是什么原因？','如果手机明天全部消失，你的一天会怎么过？','一块砖头可以有哪些用途？','怎样让一场两小时的会议变得有意思？','如果每个人头顶都显示此刻的心情，会发生什么？','一根回形针有哪些用途？','给一家只卖白开水的店想卖点和广告词。','如果城市里所有汽车都换成了马，会出现哪些新职业？','一张 A4 纸可以变成什么？','不花钱，怎样让同一栋楼的邻居认识彼此？','如果 AI 突然只能说真话，世界会怎样？','如果你能和一只猫对话一小时，你要问什么？','一只旧袜子还能拿来干什么？','如果一周只有四天，社会要怎样调整？','不看任何钟表，有哪些办法知道现在大概几点？','为什么有人宁愿排队一小时也要买一杯奶茶？','一条围巾能怎么用？','如果天上下的雨是甜的，城市会变成什么样？','设计一个让人愿意早起的产品，有哪些点子？','怎样让老人和年轻人在一个社区里互相帮忙？','一个纸箱子能变成什么？','如果你的影子会自己行动，会发生哪些事？','办公室里一把椅子，有哪些不是坐人的用法？','如果所有考试都允许用 AI，学校应该考什么？','一面镜子除了照人还能做什么？','如果地球自转突然慢了一半，会带来哪些后果？','只有 100 元，怎样过一个难忘的周末？','一个人在荒岛上只能带三样东西，有哪些不寻常的组合？','如何用一首歌让陌生人在电梯里聊起来？','如果宠物能投票，城市会怎样改变？','一根绳子能解决哪些问题？','如果记忆可以买卖，会出现哪些生意？','给“下雨天”想出尽可能多的好处。','如果书会根据读者的心情改变结局，会发生什么？','一个空的易拉罐可以做什么？','怎样让排队这件事变得不无聊？','如果你突然只能用左手生活一周，会遇到哪些问题，怎么解决？'];

const PAIRS=[['大','太'],['王','玉'],['白','自'],['人','入'],['刀','力'],['木','本'],['土','士'],['今','令'],['贝','见'],['乌','鸟'],['天','夭'],['免','兔'],['未','末'],['己','已'],['戊','戌'],['日','曰'],['候','侯'],['辩','辨'],['券','卷'],['析','折'],['拔','拨'],['崇','祟'],['汩','汨'],['巳','已'],['戍','戌']];

function keypad(okLabel){return `<div class="keys" id="kp">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-k="${n}">${n}</button>`).join('')}<button class="s" data-k="del">删除</button><button data-k="0">0</button><button class="s ok" data-k="ok">${okLabel}</button></div>`}

const G=[
// ———— 记忆 ————
{id:'nback',n:'信号追踪',dom:'mem',max:8,min:2,
 desc:'格子一个接一个亮起，每次都带一个字。判断当前的位置、字符，是否和 N 步之前相同。',
 sci:'双通道 N-back 是工作记忆研究里最常用的任务之一，要求同时保持、更新和比较两路信息。',
 how:lv=>`本局 N = ${lv}。每 2.5 秒出现一个信号。若当前<strong>位置</strong>和 ${lv} 步前相同，按左键；若当前<strong>字符</strong>和 ${lv} 步前相同，按右键；两者都同就都按。电脑可用 A / L 键。`,
 run(c){
  const N=c.lv,total=20+N*2,L='甲乙丙丁戊己庚辛'.split(''),pos=[],let_=[];
  for(let i=0;i<total;i++){
   if(i>=N&&c.rng()<.3)pos.push(pos[i-N]);else{let p;do p=ri(c.rng,9);while(i>=N&&p===pos[i-N]);pos.push(p)}
   if(i>=N&&c.rng()<.3)let_.push(let_[i-N]);else{let p;do p=ri(c.rng,8);while(i>=N&&p===let_[i-N]);let_.push(p)}
  }
  c.el.innerHTML=`<div class="gp"><div class="msg" id="m">把现在和 ${N} 步之前比</div><div class="g9" id="g">${'<i></i>'.repeat(9)}</div><div class="duo"><button id="bp">位置相同<small>A</small></button><button id="bl">字符相同<small>L</small></button></div></div>`;
  const cells=[...q(c,'g').children],bp=q(c,'bp'),bl=q(c,'bl');
  let i=-1,pr=[false,false];const st={h:0,m:0,f:0};
  const press=k=>{if(i<0||pr[k])return;pr[k]=true;const b=k?bl:bp;
   if(i<N){b.classList.add('pressed');return}
   const m=k?let_[i]===let_[i-N]:pos[i]===pos[i-N];
   if(m){st.h++;b.classList.add('good');c.sfx('ok')}else{st.f++;b.classList.add('bad');c.sfx('bad');c.buzz()}};
  bp.onclick=()=>press(0);bl.onclick=()=>press(1);
  c.onKey(e=>{const k=e.key.toLowerCase();if(k==='a'||k==='arrowleft')press(0);if(k==='l'||k==='arrowright')press(1)});
  const step=()=>{
   if(i>=N){[[pos[i]===pos[i-N],0],[let_[i]===let_[i-N],1]].forEach(([m,k])=>{if(m&&!pr[k]){st.m++;const b=k?bl:bp;b.classList.add('bad')}})}
   c.after(()=>{bp.className='';bl.className='';
    i++;pr=[false,false];
    if(i>=total){const d=st.h+st.m+st.f;const p=d?cl(st.h/d*100):0;c.done({p,s:p,u:'% 准确',delta:p>=80?1:p<50?-1:0,detail:{N}});return}
    cells.forEach(x=>{x.className='';x.textContent=''});
    const cell=cells[pos[i]];cell.className='on';cell.textContent=L[let_[i]];c.sfx('tick');
    c.after(()=>{cell.className='';cell.textContent=''},1500);
    c.hud([`N=${N}`,`${i+1}/${total}`]);
    c.after(step,2500);
   },i<0?0:250);
  };
  step();
 }},
{id:'chain',n:'心算链',dom:'mem',max:10,min:2,
 desc:'一个起始数字之后，加减乘除一步步闪过。全部在脑中算完，最后写出结果。',
 sci:'边记边算同时消耗工作记忆和计算资源，是把“外包给计算器”的能力拿回来的直接练习。',
 how:lv=>`本局每串 ${lv+2} 步运算，共 4 串。每张卡片只停留片刻，不能回看。算完后用数字键输入结果。`,
 run(c){
  const len=c.lv+2,ms=Math.max(1100,2100-c.lv*90),R=4;let k=0,ok=0;
  c.el.innerHTML=`<div class="gp"><div class="msg" id="m"></div><div class="opcard" id="cd"></div><div id="in"></div></div>`;
  const m=q(c,'m'),cd=q(c,'cd'),inp=q(c,'in');
  const mk=()=>{let v=1+ri(c.rng,9);const s=v,ops=[];
   for(let j=0;j<len;j++){const cand=['+'];if(v>3)cand.push('−');if(v<=20)cand.push('×');if(v%2===0&&v>0)cand.push('÷');
    const o=cand[ri(c.rng,cand.length)];let n;
    if(o==='+'){n=1+ri(c.rng,9);v+=n}else if(o==='−'){n=1+ri(c.rng,Math.min(9,v-1));v-=n}else if(o==='×'){n=v<=10?2+ri(c.rng,2):2;v*=n}else{n=2;v/=2}
    ops.push(o+' '+n)}
   return{s,ops,a:v}};
  const round=()=>{
   if(k>=R){c.done({p:cl(ok/R*100),s:ok,u:`/ ${R} 串`,delta:ok===R?1:ok<=1?-1:0,detail:{len}});return}
   const x=mk();k++;c.hud([`${len} 步`,`${k}/${R}`]);inp.innerHTML='';
   m.textContent='起始数字';cd.textContent=x.s;c.sfx('tick');
   x.ops.forEach((o,j)=>c.after(()=>{m.textContent=`第 ${j+1} 步`;cd.textContent=o;flash(cd,'flash-ok');c.sfx('tick')},ms*(j+1)));
   c.after(()=>ask(x),ms*(len+1));
  };
  const ask=x=>{
   m.textContent='结果是？';cd.innerHTML='<div class="ansbox" id="ab"></div>';inp.innerHTML=keypad('确定');
   let v='';const ab=q(c,'ab');let lock=false;
   const key=t=>{if(lock)return;
    if(t==='ok'){if(!v)return;lock=true;
     if(+v===x.a){ok++;m.textContent='✓ 正确';c.sfx('ok')}else{m.textContent=`✗ 正确答案是 ${x.a}`;c.sfx('bad');c.buzz();flash(ab,'shake')}
     c.after(round,1300);return}
    if(t==='del')v=v.slice(0,-1);else if(v.length<5)v+=t;ab.textContent=v};
   q(c,'kp').onclick=e=>{const b=e.target.closest('button');if(b)key(b.dataset.k)};
   c.onKey(e=>{if(/^\d$/.test(e.key))key(e.key);else if(e.key==='Backspace')key('del');else if(e.key==='Enter')key('ok')});
  };
  round();
 }},
// ———— 专注 ————
{id:'flank',n:'逆流',dom:'foc',max:10,min:2,
 desc:'一排鱼里只看中间那条，判断它游的方向。中间那条变成珊瑚色时，要反着按。',
 sci:'改编自侧翼干扰任务，同时练习选择性注意和对习惯反应的抑制。',
 how:lv=>`40 秒。只看<strong>中间</strong>那条鱼：白色时按它游的方向；<strong>珊瑚色</strong>时按相反方向。每条限时 ${(Math.max(650,1700-lv*100)/1000).toFixed(1)} 秒。电脑可用左右方向键。`,
 run(c){
  const dur=40000,lim=Math.max(650,1700-c.lv*100),prev=Math.min(.42,.1+c.lv*.032),side=c.lv>=6?3:2;
  const F=(d,col)=>`<svg viewBox="0 0 44 26" style="transform:scaleX(${d})"><path fill="${col}" d="M42 13C36 3 22 2 12 13C22 24 36 23 42 13ZM13 13 2 4v18Z"/><circle cx="35" cy="11" r="2.3" fill="#0b0d18"/></svg>`;
  c.el.innerHTML=`<div class="gp"><div class="msg" id="m">白色顺着按，珊瑚色反着按</div><div class="fish" id="f"></div><div class="duo"><button id="l">◀ 左</button><button id="r">右 ▶</button></div></div>`;
  const f=q(c,'f'),bl=q(c,'l'),br=q(c,'r');
  let ok=0,bad=0,rts=[],ans=0,t0=0,live=false,to=null;const end=performance.now()+dur;
  const next=()=>{if(performance.now()>=end)return;
   const d=c.rng()<.5?1:-1,cong=c.rng()<.45,rev=c.rng()<prev;ans=rev?-d:d;
   const fl=cong?d:-d,fc='#ffffff80';
   f.innerHTML=[...Array(side)].map(()=>F(fl,fc)).join('')+F(d,rev?'#ff5b3a':'#ffffff')+[...Array(side)].map(()=>F(fl,fc)).join('');
   t0=performance.now();live=true;
   clearTimeout(to);to=setTimeout(()=>{if(live){live=false;bad++;c.sfx('bad');f.innerHTML='';flash(f,'shake');c.after(next,300)}},lim);
  };
  const go=d=>{if(!live)return;live=false;clearTimeout(to);const b=d>0?br:bl;
   if(d===ans){ok++;rts.push(performance.now()-t0);b.className='good';c.sfx('ok')}else{bad++;b.className='bad';c.sfx('bad');c.buzz()}
   f.innerHTML='';c.after(()=>b.className='',180);c.after(next,220)};
  bl.onclick=()=>go(-1);br.onclick=()=>go(1);
  c.onKey(e=>{if(e.key==='ArrowLeft')go(-1);if(e.key==='ArrowRight')go(1)});
  c.every(()=>{const rm=end-performance.now();c.hud([`${Math.max(0,Math.ceil(rm/1000))} 秒`,`✓ ${ok}`]);
   if(rm<=0){live=false;clearTimeout(to);const n=ok+bad,acc=n?ok/n:0,rt=rts.length?rts.reduce((a,b)=>a+b,0)/rts.length:0;
    c.done({p:cl(acc*100),s:ok,u:'条正确',delta:acc>=.9&&n>=20?1:acc<.72?-1:0,detail:{rt:Math.round(rt),acc:Math.round(acc*100)}})}},200);
  c.cleanup(()=>clearTimeout(to));
  next();
 }},
// ———— 速度 ————
{id:'search',n:'找不同字',dom:'spd',max:10,min:2,
 desc:'满屏几乎一样的汉字里藏着一个不同的，尽快把它找出来。',
 sci:'视觉搜索考验加工速度和细节辨别，用形近字让它更贴近日常阅读。',
 how:lv=>`45 秒，能找几个找几个。方阵 ${Math.min(8,3+Math.ceil(lv/2))}×${Math.min(8,3+Math.ceil(lv/2))}，越往后字越像。点错会扣 2 秒。`,
 run(c){
  const n=Math.min(8,3+Math.ceil(c.lv/2)),st=Math.min(PAIRS.length-8,Math.floor((c.lv-1)*1.9)),pool=PAIRS.slice(st,st+8);
  c.el.innerHTML=`<div class="gp"><div class="msg">找出和别人不一样的那个字</div><div class="searchg" id="g" style="grid-template-columns:repeat(${n},minmax(0,1fr));font-size:min(${(72/n).toFixed(1)}vw,${Math.floor(300/n)}px)"></div></div>`;
  const g=q(c,'g');let found=0,odd=0,end=performance.now()+45000;
  const board=()=>{let [a,b]=pool[ri(c.rng,pool.length)];if(c.rng()<.5)[a,b]=[b,a];odd=ri(c.rng,n*n);
   g.innerHTML=[...Array(n*n)].map((_,i)=>`<button data-i="${i}">${i===odd?b:a}</button>`).join('')};
  g.onclick=e=>{const b=e.target.closest('button');if(!b)return;
   if(+b.dataset.i===odd){found++;b.classList.add('hit');c.sfx('ok');c.after(board,140)}else{end-=2000;flash(g,'shake');c.sfx('bad');c.buzz()}};
  c.every(()=>{const rm=end-performance.now();c.hud([`${Math.max(0,Math.ceil(rm/1000))} 秒`,`找到 ${found}`]);
   if(rm<=0)c.done({p:cl(found/14*100),s:found,u:'个',delta:found>=13?1:found<7?-1:0,detail:{n}})},200);
  board();
 }},
// ———— 推理 ————
{id:'wcst',n:'规则侦探',dom:'rea',max:8,min:2,
 desc:'把卡片归到上面四张中的一张。规则不告诉你，只告诉你对错，而且规则会悄悄改变。',
 sci:'改编自威斯康星卡片分类测验，考察假设检验和认知灵活性：发现规则失效后能否及时换思路。',
 how:lv=>`60 秒。卡片可以按颜色、形状或数量归类，规则不告诉你，靠对错反馈去猜。连续答对 ${Math.max(4,9-lv)} 次后规则会偷偷换掉。`,
 run(c){
  const SH=['tri','star','cross','circle'],need=Math.max(4,9-c.lv),dims=['color','shape','count'];
  const card=(s,col,n)=>{const ys=[...Array(n)].map((_,k)=>80/(n+1)*(k+1));return `<svg viewBox="0 0 60 80">${ys.map(y=>shp(SH[s],30,y,n>3?8:10,PAL[col])).join('')}</svg>`};
  c.el.innerHTML=`<div class="gp"><div class="wref" id="rf">${[0,1,2,3].map(i=>`<button data-i="${i}" aria-label="第 ${i+1} 张">${card(i,i,i+1)}</button>`).join('')}</div><div class="fb" id="fb">把下面的卡片归到上面某一张</div><div class="wcard" id="cd"></div></div>`;
  const fb=q(c,'fb'),cd=q(c,'cd');let rule=dims[ri(c.rng,3)],cur,streak=0,cats=0,ok=0,bad=0;const end=performance.now()+60000;
  const next=()=>{cur={s:ri(c.rng,4),c:ri(c.rng,4),n:ri(c.rng,4)};cd.innerHTML=card(cur.s,cur.c,cur.n+1);flash(cd,'flash-ok')};
  q(c,'rf').onclick=e=>{const b=e.target.closest('button');if(!b)return;const j=+b.dataset.i;
   const m=rule==='color'?cur.c===j:rule==='shape'?cur.s===j:cur.n===j;
   if(m){ok++;streak++;fb.textContent='✓ 对';fb.className='fb ok';c.sfx('ok');
    if(streak>=need){cats++;streak=0;let r2;do r2=dims[ri(c.rng,3)];while(r2===rule);rule=r2}}
   else{bad++;streak=0;fb.textContent='✗ 不对';fb.className='fb no';c.sfx('bad');c.buzz()}
   next()};
  c.every(()=>{const rm=end-performance.now();c.hud([`${Math.max(0,Math.ceil(rm/1000))} 秒`,`破解 ${cats}`]);
   if(rm<=0){const n=ok+bad,acc=n?ok/n:0,p=cl(acc*60+Math.min(cats,6)/6*40);c.done({p,s:cats,u:'条规则',delta:p>=80?1:p<55?-1:0,detail:{acc:Math.round(acc*100)}})}},200);
  next();
 }},
{id:'matrix',n:'图阵推理',dom:'rea',max:8,min:2,
 desc:'九宫格里的图形按某些规律排列，右下角缺了一格。找出能补上的那一个。',
 sci:'仿照瑞文推理测验的结构，程序每次现生成题目，用来练习抽象归纳，也就是流体智力。',
 how:lv=>`共 5 题，每题 45 秒。规律可能藏在形状、颜色、数量、空心或实心里，同时变化的维度会随等级增加（本局 ${Math.min(4,1+Math.floor(lv/2))} 个）。`,
 run(c){
  const KS=['circle','square','tri','diamond','hex'],POS={1:[[50,50]],2:[[30,50],[70,50]],3:[[50,30],[29,68],[71,68]],4:[[30,30],[70,30],[30,70],[70,70]]};
  const nOpt=c.lv>=4?6:c.lv>=2?5:4;let k=0,ok=0;
  const draw=o=>`<svg viewBox="0 0 100 100">${POS[o.count].map(([x,y])=>shp(KS[o.shape],x,y,o.count===1?24:o.count===2?16:13,PAL[o.color],o.fill)).join('')}</svg>`;
  const gen=()=>{
   const V=Math.min(4,1+Math.floor(c.lv/2)),vary=shuf(['shape','color','count','fill'],c.rng).slice(0,V),rule={},vals={};
   const base={shape:ri(c.rng,5),color:ri(c.rng,4),count:1+ri(c.rng,3),fill:ri(c.rng,2)};
   vary.forEach(a=>{
    if(a==='fill'){rule[a]='alt';return}
    const opts=a==='count'?['row','col','perm','prog']:['row','col','perm'];rule[a]=opts[ri(c.rng,opts.length)];
    if(a==='count')vals[a]=rule[a]==='prog'?[1+ri(c.rng,2),1+ri(c.rng,2),1+ri(c.rng,2)]:shuf([1,2,3],c.rng);
    else vals[a]=shuf([...Array(a==='shape'?5:4).keys()],c.rng).slice(0,3)});
   const cell=(r,cc)=>{const o={...base};vary.forEach(a=>{const R=rule[a],v=vals[a];
    o[a]=R==='alt'?(r+cc+base.fill)%2:R==='row'?v[r]:R==='col'?v[cc]:R==='perm'?v[(r+cc)%3]:v[r]+cc});return o};
   const cells=[];for(let r=0;r<3;r++)for(let cc=0;cc<3;cc++)cells.push(cell(r,cc));
   const ans=cells[8],key=o=>[o.shape,o.color,o.count,o.fill].join(),opts=[ans],seen=new Set([key(ans)]);
   let guard=0;while(opts.length<nOpt&&guard++<200){const o={...ans};const a=c.rng()<.75?vary[ri(c.rng,vary.length)]:['shape','color','count','fill'][ri(c.rng,4)];
    const range={shape:5,color:4,count:4,fill:2}[a];let v;do v=(a==='count'?1:0)+ri(c.rng,range);while(v===ans[a]);o[a]=v;
    if(guard>40){const b=['shape','color','count','fill'][ri(c.rng,4)];const rb={shape:5,color:4,count:4,fill:2}[b];o[b]=(b==='count'?1:0)+ri(c.rng,rb)}
    if(!seen.has(key(o))){seen.add(key(o));opts.push(o)}}
   return{cells,opts:shuf(opts,c.rng),ans:key(ans),key}};
  c.el.innerHTML=`<div class="gp"><div class="mx" id="mx"></div><div class="msg" id="m">哪一个能补上问号？</div><div class="mo" id="mo"></div></div>`;
  let t=0,cur,lock=false;
  const next=()=>{if(k>=5){c.done({p:ok*20,s:ok,u:'/ 5 题',delta:ok>=4?1:ok<=2?-1:0});return}
   cur=gen();k++;lock=false;t=performance.now()+45000;q(c,'m').textContent='哪一个能补上问号？';
   q(c,'mx').innerHTML=cur.cells.map((o,i)=>i===8?'<div class="q">?</div>':`<div>${draw(o)}</div>`).join('');
   q(c,'mo').innerHTML=cur.opts.map((o,i)=>`<button data-i="${i}" aria-label="选项 ${i+1}">${draw(o)}</button>`).join('')};
  const pick=i=>{if(lock)return;lock=true;const bs=q(c,'mo').children;
   cur.opts.forEach((o,j)=>{if(cur.key(o)===cur.ans)bs[j].classList.add('good')});
   if(i>=0&&cur.key(cur.opts[i])===cur.ans){ok++;c.sfx('ok');q(c,'m').textContent='✓ 正确'}else{if(i>=0)bs[i].classList.add('bad');c.sfx('bad');c.buzz();q(c,'m').textContent=i<0?'时间到':'✗ 再看看绿色框那个'}
   c.after(next,1300)};
  q(c,'mo').onclick=e=>{const b=e.target.closest('button');if(b)pick(+b.dataset.i)};
  c.every(()=>{const rm=t-performance.now();c.hud([`${Math.max(0,Math.ceil(rm/1000))} 秒`,`${k}/5`]);if(rm<=0&&!lock)pick(-1)},250);
  next();
 }},
// ———— 空间 ————
{id:'rotate',n:'镜像判断',dom:'spa',max:10,min:2,
 desc:'右边的方块拼图是左边那个转过去的，还是翻了个面的镜像？',
 sci:'心理旋转任务，需要在脑中转动物体，是空间能力最经典的测量方式。',
 how:lv=>`45 秒。右边的图形只靠旋转能和左边重合，选“相同”；必须翻面才能重合，选“镜像”。本局图形 ${Math.min(7,4+Math.floor(lv/3))} 格，转角${lv<=3?'是 90 度的倍数':lv<=6?'是 45 度的倍数':'可能是任意 30 度倍数'}。`,
 run(c){
  const k=Math.min(7,4+Math.floor(c.lv/3)),D=[[1,0],[-1,0],[0,1],[0,-1]];
  const norm=s=>{const mx=Math.min(...s.map(p=>p[0])),my=Math.min(...s.map(p=>p[1]));return s.map(([x,y])=>[x-mx,y-my]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).join(';')};
  const rot=s=>s.map(([x,y])=>[y,-x]);
  const gen=()=>{for(;;){const s=[[0,0]],has=new Set(['0,0']);while(s.length<k){const [x,y]=s[ri(c.rng,s.length)],[dx,dy]=D[ri(c.rng,4)],nk=(x+dx)+','+(y+dy);if(!has.has(nk)){has.add(nk);s.push([x+dx,y+dy])}}
   let m=s.map(([x,y])=>[-x,y]),chiral=true;for(let i=0;i<4;i++){if(norm(m)===norm(s))chiral=false;m=rot(m)}if(chiral)return s}};
  const angs=c.lv<=3?[90,180,270]:c.lv<=6?[45,90,135,180,225,270,315]:[30,60,90,120,150,180,210,240,270,300,330];
  const svg=(s,a,mir,R,col)=>{const cx=s.reduce((t,p)=>t+p[0],0)/s.length+.47,cy=s.reduce((t,p)=>t+p[1],0)/s.length+.47;
   return `<svg viewBox="${-R} ${-R} ${2*R} ${2*R}"><g transform="rotate(${a}) scale(${mir?-1:1},1) translate(${-cx},${-cy})">${s.map(([x,y])=>`<rect x="${x}" y="${y}" width=".94" height=".94" rx=".16" fill="${col}"/>`).join('')}</g></svg>`};
  c.el.innerHTML=`<div class="gp"><div class="rot"><div id="a"></div><div id="b"></div></div><div class="fb" id="fb">只转动，还是翻了面？</div><div class="duo"><button id="same">相同<small>只是转了</small></button><button id="mir">镜像<small>翻过面</small></button></div></div>`;
  let ok=0,bad=0,mir=false,lock=false;const end=performance.now()+45000;
  const next=()=>{const s=gen(),cx=s.reduce((t,p)=>t+p[0],0)/s.length+.47,cy=s.reduce((t,p)=>t+p[1],0)/s.length+.47;
   const R=Math.max(...s.flatMap(([x,y])=>[[x,y],[x+1,y],[x,y+1],[x+1,y+1]].map(([u,v])=>Math.hypot(u-cx,v-cy))))+.3;
   const base=c.lv>=5?ri(c.rng,8)*45:0;mir=c.rng()<.5;
   q(c,'a').innerHTML=svg(s,base,false,R,'#9fd8ff');q(c,'b').innerHTML=svg(s,base+angs[ri(c.rng,angs.length)],mir,R,'#9fd8ff');lock=false};
  const ans=m=>{if(lock)return;lock=true;const fb=q(c,'fb');
   if(m===mir){ok++;fb.textContent='✓ 对';fb.className='fb ok';c.sfx('ok')}else{bad++;fb.textContent='✗ 错了';fb.className='fb no';c.sfx('bad');c.buzz()}
   c.after(next,260)};
  q(c,'same').onclick=()=>ans(false);q(c,'mir').onclick=()=>ans(true);
  c.onKey(e=>{const t=e.key.toLowerCase();if(t==='a'||t==='arrowleft')ans(false);if(t==='l'||t==='arrowright')ans(true)});
  c.every(()=>{const rm=end-performance.now();c.hud([`${Math.max(0,Math.ceil(rm/1000))} 秒`,`✓ ${ok}`]);
   if(rm<=0){const n=ok+bad,net=ok-bad;c.done({p:cl(net/16*100),s:ok,u:'题正确',delta:net>=14?1:(n&&ok/n<.7)?-1:0,detail:{acc:n?Math.round(ok/n*100):0}})}},200);
  next();
 }},
{id:'corsi',n:'星图记忆',dom:'spa',max:10,min:2,
 desc:'夜空中的星星按顺序亮起，连成一个星座。记住顺序，再把它点回来。',
 sci:'改编自科西方块任务，测量视觉空间工作记忆；高等级加入倒序回放，难度更高。',
 how:lv=>`共 4 轮，每轮 ${lv+2} 颗星依次亮起。熄灭后按同样顺序点回来。${lv>=5?'有时会要求<strong>倒序</strong>点回，注意看提示。':''}`,
 run(c){
  const L=c.lv+2,cnt=Math.min(16,Math.max(L+3,8+c.lv)),sp=Math.max(450,850-c.lv*35);let rd=0,ok=0;
  const pts=[];let g=0;while(pts.length<cnt&&g++<2000){const p=[10+c.rng()*80,10+c.rng()*80];if(pts.every(o=>Math.hypot(o[0]-p[0],o[1]-p[1])>15))pts.push(p)}
  const dust=[...Array(40)].map(()=>`<circle cx="${(c.rng()*100).toFixed(1)}" cy="${(c.rng()*100).toFixed(1)}" r="${(.2+c.rng()*.4).toFixed(2)}" fill="#ffffff55"/>`).join('');
  c.el.innerHTML=`<div class="gp"><div class="msg" id="m"></div><div class="sky"><svg viewBox="0 0 100 100" id="sv">${dust}<g id="ln"></g>${pts.map((p,i)=>`<g data-i="${i}"><circle cx="${p[0]}" cy="${p[1]}" r="7" fill="transparent"/><circle class="st" cx="${p[0]}" cy="${p[1]}" r="2.6" fill="#cfd6ff"/></g>`).join('')}</svg></div></div>`;
  const sv=q(c,'sv'),ln=q(c,'ln'),m=q(c,'m'),stars=[...sv.querySelectorAll('.st')];
  const lit=(i,on,col='#ffd23f')=>{stars[i].setAttribute('fill',on?col:'#cfd6ff');stars[i].setAttribute('r',on?4.2:2.6)};
  const line=(a,b,col)=>{ln.insertAdjacentHTML('beforeend',`<line x1="${pts[a][0]}" y1="${pts[a][1]}" x2="${pts[b][0]}" y2="${pts[b][1]}" stroke="${col}" stroke-width=".8" stroke-linecap="round"/>`)};
  let seq,rev,pos,lock=true;
  const round=()=>{
   if(rd>=4){c.done({p:ok*25,s:ok,u:'/ 4 轮',delta:ok>=3?1:ok<=1?-1:0,detail:{L}});return}
   rd++;rev=c.lv>=5&&c.rng()<.5;seq=shuf([...pts.keys()],c.rng).slice(0,L);pos=0;lock=true;ln.innerHTML='';stars.forEach((_,i)=>lit(i,false));
   c.hud([`${L} 颗`,`${rd}/4`]);m.textContent='看好顺序…';
   seq.forEach((s,j)=>{c.after(()=>{lit(s,true);c.sfx('tick');if(j)line(seq[j-1],s,'#ffd23f88')},600+j*sp);c.after(()=>lit(s,false),600+j*sp+sp*.75)});
   c.after(()=>{ln.innerHTML='';lock=false;m.innerHTML=rev?'现在<strong>倒着</strong>点回来':'现在按顺序点回来'},600+L*sp+150);
  };
  sv.onclick=e=>{const gEl=e.target.closest('[data-i]');if(lock||!gEl)return;const i=+gEl.dataset.i,want=rev?seq[L-1-pos]:seq[pos];
   if(i===want){lit(i,true,'#7cf2c0');if(pos)line(rev?seq[L-pos]:seq[pos-1],i,'#7cf2c0');pos++;c.sfx('ok');
    if(pos===L){ok++;lock=true;m.textContent='✓ 星座完成';c.after(round,900)}}
   else{lock=true;lit(i,true,'#ff5b3a');c.sfx('bad');c.buzz();m.textContent='✗ 顺序不对，这是正确的星座';ln.innerHTML='';
    const s2=rev?[...seq].reverse():seq;s2.forEach((s,j)=>{lit(s,true,'#ffd23f');if(j)line(s2[j-1],s,'#ffd23f')});c.after(round,1600)}};
  round();
 }},
// ———— 计划 ————
{id:'tower',n:'三柱塔',dom:'pla',max:8,min:2,
 desc:'挪动彩球，让三根柱子摆成目标的样子，而且要用最少的步数。先想好再动手。',
 sci:'改编自伦敦塔任务，是测量计划能力的经典范式：要在脑中预演多步操作。',
 how:lv=>`共 4 题。每次只能拿起某根柱子最上面的球，柱子有高度限制。每题都标了最少步数，正好用最少步数完成算“完美”。本局约 ${lv<=4?lv+1:lv} 步。`,
 run(c){
  const nb=c.lv<=4?3:4,caps=nb===3?[3,2,1]:[4,3,2],m0=c.lv<=4?c.lv+1:c.lv,COLS=['#ff5b3a','#2747f5','#ffd23f','#12b886'];
  const key=s=>s.map(p=>p.join('')).join('|');
  const nbr=s=>{const o=[];for(let a=0;a<3;a++)for(let b=0;b<3;b++)if(a!==b&&s[a].length&&s[b].length<caps[b]){const t=s.map(p=>p.slice());t[b].push(t[a].pop());o.push(t)}return o};
  const puzzle=()=>{
   for(let tries=0;tries<40;tries++){
    const st=[[],[],[]];shuf([...Array(nb).keys()],c.rng).forEach(b=>{let p;do p=ri(c.rng,3);while(st[p].length>=caps[p]);st[p].push(b)});
    const dist=new Map([[key(st),0]]),qq=[st],byD={};
    while(qq.length){const s=qq.shift(),d=dist.get(key(s));(byD[d]=byD[d]||[]).push(s);for(const t of nbr(s)){const kk=key(t);if(!dist.has(kk)){dist.set(kk,d+1);qq.push(t)}}}
    if(byD[m0])return{st,goal:byD[m0][ri(c.rng,byD[m0].length)],m:m0};
    const md=Math.max(...Object.keys(byD).map(Number));if(tries===39&&md>0)return{st,goal:byD[md][0],m:md};
   }
  };
  const H=nb===3?190:230,BASE=H-14;
  const draw=(s,sel,mini)=>{const X=[50,150,250];let o=`<rect x="10" y="${BASE}" width="280" height="10" rx="5" fill="#ffffff40"/>`;
   for(let p=0;p<3;p++){o+=`<rect x="${X[p]-4}" y="${BASE-caps[p]*40-6}" width="8" height="${caps[p]*40+6}" rx="4" fill="#ffffff55"/>`;
    s[p].forEach((b,k)=>{const lift=sel===p&&k===s[p].length-1;o+=`<circle cx="${X[p]}" cy="${lift?22:BASE-22-k*40}" r="18" fill="${COLS[b]}"/>`})}
   if(!mini)for(let p=0;p<3;p++)o+=`<rect data-p="${p}" x="${p*100}" y="0" width="100" height="${H}" fill="transparent"/>`;
   return `<svg viewBox="0 0 300 ${H}">${o}</svg>`};
  c.el.innerHTML=`<div class="gp"><div class="goal"><span>目标</span><div id="gl"></div></div><div class="msg" id="m"></div><div class="tower" id="tw"></div><div class="duo"><button id="rs">重来这题</button><button id="sk">放弃这题</button></div></div>`;
  let k=0,tot=0,perfect=0,P,s,sel=-1,moves=0,lock=false;
  const show=()=>{q(c,'tw').innerHTML=draw(s,sel);q(c,'m').textContent=`最少 ${P.m} 步 · 已走 ${moves} 步`};
  const next=()=>{if(k>=4){const p=cl(tot/4);c.done({p,s:perfect,u:'/ 4 题完美',delta:p>=85?1:p<50?-1:0,detail:{perfect}});return}
   P=puzzle();k++;s=P.st.map(x=>x.slice());sel=-1;moves=0;lock=false;q(c,'gl').innerHTML=draw(P.goal,-1,true);c.hud([`第 ${k}/4 题`,`完美 ${perfect}`]);show()};
  const fin=sc=>{lock=true;tot+=sc;if(sc===100){perfect++;q(c,'m').textContent='✓ 完美规划！';c.sfx('win')}else q(c,'m').textContent=sc?`完成，多走了 ${moves-P.m} 步`:'这题没拿到分';c.after(next,1300)};
  q(c,'tw').onclick=e=>{const r=e.target.closest('[data-p]');if(lock||!r)return;const p=+r.dataset.p;
   if(sel<0){if(s[p].length){sel=p;c.sfx('tick')}}
   else if(sel===p)sel=-1;
   else if(s[p].length<caps[p]){s[p].push(s[sel].pop());sel=-1;moves++;c.sfx('tick');
    if(key(s)===key(P.goal)){show();fin(Math.max(0,100-20*(moves-P.m)));return}
    if(moves>=P.m+8){show();fin(0);return}}
   else{flash(q(c,'tw'),'shake');c.sfx('bad')}
   show()};
  q(c,'rs').onclick=()=>{if(lock)return;s=P.st.map(x=>x.slice());sel=-1;show()};
  q(c,'sk').onclick=()=>{if(!lock)fin(0)};
  next();
 }},
// ———— 创造 ————
{id:'idea',n:'点子风暴',dom:'cre',max:1,min:1,
 desc:'90 秒，不许问 AI，也不许搜索。对着一个问题，写出尽可能多的点子。',
 sci:'改编自发散思维测验（如“砖头有哪些用途”），练习从零产出想法。这正是习惯先问 AI 之后最容易退化的能力。',
 how:()=>`90 秒，每条点子按回车或“加”提交。先求数量，再求离谱。写完可以请 Claude 点评你的原创性，并补充你没想到的方向。`,
 run(c){
  const pr=PROMPTS[ri(c.rng,PROMPTS.length)],list=[];const end=performance.now()+90000;
  c.el.innerHTML=`<div class="gp"><div class="prompt">${pr}</div><form class="ideaf" id="f"><input id="idea-in" autocomplete="off" enterkeyhint="send" placeholder="写一个点子" aria-label="点子"><button>加</button></form><div class="chips" id="ls"></div></div>`;
  const inp=q(c,'idea-in');setTimeout(()=>inp.focus(),50);
  q(c,'f').onsubmit=e=>{e.preventDefault();const v=inp.value.trim();inp.value='';if(v.length<2||list.includes(v))return;list.push(v);c.sfx('ok');
   const sp=document.createElement('span');sp.textContent=v;q(c,'ls').prepend(sp)};
  c.every(()=>{const rm=end-performance.now();c.hud([`${Math.max(0,Math.ceil(rm/1000))} 秒`,`${list.length} 条`]);
   if(rm<=0){const v=inp.value.trim();if(v.length>1&&!list.includes(v))list.push(v);inp.blur();c.done({p:cl(list.length/12*100),s:list.length,u:'条点子',delta:0,extra:{prompt:pr,ideas:list.slice()}})}},250);
 }}
];

const ICON={
 nback:'M4 4h16v16H4zM9.3 4v16M14.6 4v16M4 9.3h16M4 14.6h16',
 chain:'M3 12h5M5.5 9.5v5M10 12h4M17 9l4 6M21 9l-4 6',
 flank:'M21 12c-3-5-10-6-15 0 5 6 12 5 15 0ZM6 12 2 8v8Z',
 search:'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 21 21',
 wcst:'M4 7h10v13H4zM9 3.5h11v13',
 matrix:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM15 15l4 4M19 15l-4 4',
 rotate:'M20 12a8 8 0 1 1-2.3-5.7M20 4v4h-4',
 corsi:'M5 18l5-8 5 4 4-9M5 18h.01M10 10h.01M15 14h.01M19 5h.01',
 tower:'M3 20h18M6 20V9M12 20V12M18 20V15M4 7h4M10 10h4',
 idea:'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z'
};
const DOM={mem:['记忆','var(--mem)','#8a6bff'],foc:['专注','var(--foc)','#ff5b3a'],spd:['速度','var(--spd)','#ffaa1d'],rea:['推理','var(--rea)','#12b886'],spa:['空间','var(--spa)','#22a8ff'],pla:['计划','var(--pla)','#ff4fa3'],cre:['创造','var(--cre)','#9fce00']};
window.BRG={G,ICON,DOM,PROMPTS,shp,PAL,ri,shuf,cl,keypad};
})();
