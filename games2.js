/* 扩充包：语言、数感、逻辑三类新能力，以及记忆、专注、速度的新玩法 */
(function(){
const B=window.BRG,{shp,PAL,ri,shuf,cl,keypad}=B;
const q=(c,id)=>c.el.querySelector('#'+id);
const flash=(el,cls)=>{el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)};
const tleft=(c,end)=>Math.max(0,Math.ceil((end-performance.now())/1000));
const fb=(el,ok,t)=>{el.textContent=t||(ok?'✓ 对':'✗ 错');el.className='fb '+(ok?'ok':'no')};

Object.assign(B.DOM,{lan:['语言','#00b8c2','#00b8c2'],num:['数感','#c2410c','#c2410c'],cri:['逻辑','#a61e4d','#a61e4d']});
Object.assign(B.ICON,{
 compose:'M4 4h7v16H4zM13 4h7v7h-7zM13 13h7v7h-7z',
 bridge:'M3 16c4-8 14-8 18 0M3 16v4M21 16v4M8 12v8M16 12v8',
 dots:'M6 8h.01M9 13h.01M5 17h.01M16 7h.01M19 11h.01M15 15h.01M18 18h.01M12 4v16',
 timer:'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM12 9v4l2.5 2M10 2h4',
 sum:'M18 5H6l6 7-6 7h12',
 syllog:'M5 6h14M5 12h14M5 18h8M17 16l2 2 3-4',
 fallacy:'M12 3 2 20h20L12 3ZM12 10v4M12 17h.01',
 code:'M6 11V8a6 6 0 0 1 12 0v3M5 11h14v10H5zM12 15v2',
 shop:'M5 7h14l-1.5 12h-11L5 7ZM9 7V5a3 3 0 0 1 6 0v2',
 switch:'M4 7h13l-3-3M20 17H7l3 3',
 symbol:'M5 5l4 4M9 5 5 9M15 7h.01M7 15h.01M14 14h6v6h-6z'
});

/* ———— 数据 ———— */
const CMP=[['明','日 + 月'],['林','木 + 木'],['森','木 + 木 + 木'],['休','人 + 木'],['好','女 + 子'],['品','口 + 口 + 口'],['男','田 + 力'],['尖','小 + 大'],['歪','不 + 正'],['星','日 + 生'],['炎','火 + 火'],['相','木 + 目'],['问','门 + 口'],['间','门 + 日'],['闻','门 + 耳'],['闪','门 + 人'],['秋','禾 + 火'],['想','相 + 心'],['岩','山 + 石'],['破','石 + 皮'],['看','手 + 目'],['鲜','鱼 + 羊'],['劣','少 + 力'],['尘','小 + 土'],['昌','日 + 日'],['信','人 + 言'],['甜','舌 + 甘'],['雷','雨 + 田'],['笔','竹 + 毛'],['息','自 + 心'],['加','力 + 口'],['苗','艹 + 田'],['草','艹 + 早'],['村','木 + 寸'],['清','氵 + 青'],['请','讠 + 青'],['晴','日 + 青'],['睛','目 + 青'],['情','忄 + 青'],['抱','扌 + 包'],['跑','足 + 包'],['泡','氵 + 包'],['饱','饣 + 包'],['炮','火 + 包'],['妈','女 + 马'],['吗','口 + 马'],['码','石 + 马'],['蚂','虫 + 马'],['仙','人 + 山'],['从','人 + 人'],['众','人 + 人 + 人'],['坐','人 + 人 + 土'],['灭','一 + 火'],['灰','厂 + 火'],['思','田 + 心'],['忍','刃 + 心'],['志','士 + 心'],['安','宀 + 女'],['字','宀 + 子'],['困','口 + 木'],['因','口 + 大'],['囚','口 + 人'],['国','口 + 玉'],['杏','木 + 口'],['呆','口 + 木'],['旦','日 + 一'],['早','日 + 十'],['旭','九 + 日'],['泉','白 + 水'],['套','大 + 长']];
const BRIDGE=[['火','□山','□车','□柴'],['水','□果','□手','□平'],['电','□话','□脑','□影'],['花','□园','□朵','烟□'],['月','□亮','□饼','岁□'],['手','□机','□表','歌□'],['书','□包','□店','读□'],['天','□气','□空','今□'],['心','□情','开□','点□'],['车','□站','汽□','□票'],['海','□边','□洋','大□'],['风','□景','□筝','台□'],['雪','□花','□人','滑□'],['红','□色','□包','口□'],['光','□明','阳□','灯□'],['白','□天','□云','明□'],['头','□发','□脑','石□'],['山','□顶','□水','爬□'],['东','□西','□方','房□'],['生','□日','学□','医□'],['地','□图','□球','土□'],['金','□鱼','□钱','黄□'],['马','□上','□路','斑□'],['米','□饭','大□','玉□'],['茶','□叶','红□','奶□'],['冰','□箱','□块','□淇淋'],['画','□家','图□','动□'],['身','□体','□材','翻□'],['路','□口','马□','□灯'],['声','□音','歌□','掌□'],['球','足□','地□','□迷'],['飞','□机','□行','起□'],['话','电□','说□','□题'],['眼','□睛','□镜','□泪'],['草','□地','□莓','青□'],['鸟','小□','□巢','候□'],['衣','□服','大□','睡□'],['鱼','金□','□竿','钓□'],['口','□袋','□罩','路□'],['外','□国','□面','意□']];
const FAL=[
 ['我认识的两个上海人都很精明，所以上海人都很精明。','以偏概全','两个人的样本，推不出整个城市的人。'],
 ['我试过一次健身，第二天浑身酸痛，说明健身对身体有害。','以偏概全','一次短期感受不能代表长期效果。'],
 ['这家公司我面试过一次，面试官态度很差，这家公司肯定很糟糕。','以偏概全','一个面试官不等于整家公司。'],
 ['冰淇淋卖得越多的月份，溺水事故越多，所以吃冰淇淋会导致溺水。','相关当因果','两者都随夏天变多，背后是同一个原因。'],
 ['成绩好的学生大多戴眼镜，所以戴眼镜能提高成绩。','相关当因果','可能是读书多导致近视，因果方向反了。'],
 ['我每次穿这件红衣服去面试都通过了，它能带来好运。','相关当因果','巧合被当成了原因。'],
 ['这位著名演员说这款保健品能防癌，所以它一定有效。','诉诸权威','演员在医学上不是权威，需要的是临床证据。'],
 ['一位诺贝尔物理学奖得主看好某只股票，那我们应该买。','诉诸权威','物理学权威不等于投资权威。'],
 ['教授写的书不可能有错，所以这本书里的观点都对。','诉诸权威','身份不能替代对具体论点的检验。'],
 ['他提出的环保方案不用考虑，他自己都开大排量汽车。','人身攻击','方案好不好，和提出者自己的行为无关。'],
 ['你连大学都没读过，有什么资格评论教育政策？','人身攻击','攻击学历，没有回应观点本身。'],
 ['这个研究结论不可信，作者以前离过婚。','人身攻击','私生活和研究方法是否可靠无关。'],
 ['如果今天允许员工迟到五分钟，明天就会迟到一小时，最后公司就会倒闭。','滑坡谬误','每一步都被夸大，中间的必然性没有论证。'],
 ['让孩子玩一次手机游戏，他就会沉迷，然后辍学，最后一事无成。','滑坡谬误','把一连串不一定发生的事说成必然。'],
 ['一旦允许在食堂放音乐，接下来就会有人跳舞，整个食堂就会乱套。','滑坡谬误','从小变化直接推到极端结果。'],
 ['你要么支持这个方案，要么就是希望公司失败。','虚假两难','明明还有修改方案、提出新方案等选择。'],
 ['不是读名校，就是一辈子打工，没有别的路。','虚假两难','人为把选择压缩成两个极端。'],
 ['要么现在就买房，要么一辈子都买不起。','虚假两难','忽略了以后买、租房等其他可能。'],
 ['这本书卖了一百万册，所以里面说的一定是对的。','诉诸大众','销量说明受欢迎，不说明正确。'],
 ['大家都在用这个减肥法，肯定有效。','诉诸大众','人多不等于有效，需要看证据。'],
 ['周围人都说这个专业没前途，那它肯定没前途。','诉诸大众','多数人的看法不能代替真实的就业数据。'],
 ['这本书说的都是真的，因为书里写着它说的都是真的。','循环论证','用结论本身来证明结论。'],
 ['他是最值得信任的人，因为他从不骗人；他从不骗人，是因为他值得信任。','循环论证','两句话互相证明，没有外部依据。'],
 ['这个规定是对的，因为规定就是这么定的。','循环论证','“定了”不等于“对”，理由绕回了原点。'],
 ['你说要少吃糖，可水果里也有糖，难道水果也不能吃？','偷换概念','把“添加糖”偷换成了“所有含糖食物”。'],
 ['老师说要学会放弃，所以我放弃了今天的作业。','偷换概念','把“放弃不重要的事”换成了“放弃该做的事”。'],
 ['“知识就是力量”，我力气很大，所以我知识很多。','偷换概念','“力量”的意思被悄悄换掉了。'],
 ['甲：我们应该少加班。乙：你的意思是大家都不用工作了？那公司怎么活？','稻草人','把“少加班”歪曲成“不工作”再去反驳。'],
 ['甲：小孩子玩手机要限时。乙：你就是想把孩子和时代隔离开。','稻草人','把“限时”夸大成“隔离”，攻击的不是原观点。'],
 ['甲：这个功能还可以再改进。乙：你是说我们整个产品都是垃圾？','稻草人','把“局部改进”扭曲成“全盘否定”。']];
const FLABELS=[...new Set(FAL.map(f=>f[1]))];
const NOUNS=['布奇','拉莫','克恩','苏达','维格','哈普','佐拉','米塔'];
const EVTS=['布奇会发光','拉莫会响','克恩在下雨','苏达开着门','维格变成蓝色','哈普在唱歌'];
// 三段论：[前提1, 前提2, 结论, 是否成立, 难度]
const SYL=[
 ['所有A都是B','所有B都是C','所有A都是C',1,1],['所有A都是B','所有B都是C','所有C都是A',0,1],
 ['如果P，那么Q','P','Q',1,1],['如果P，那么Q','Q','P',0,1],
 ['所有A都是B','有些C是A','有些C是B',1,2],['所有A都是B','有些C是B','有些C是A',0,2],
 ['所有A都是B','没有C是B','没有C是A',1,2],['所有A都是B','没有C是A','没有C是B',0,2],
 ['如果P，那么Q','并非Q','并非P',1,2],['如果P，那么Q','并非P','并非Q',0,2],
 ['没有A是B','所有C都是A','没有C是B',1,3],['没有A是B','所有C都是B','没有C是A',1,3],
 ['有些A是B','有些B是C','有些A是C',0,3],['所有A都是B','有些A是C','有些B是C',1,3],
 ['没有A是B','有些C是A','有些C不是B',1,3],['有些A不是B','所有C都是B','有些A不是C',1,3],
 ['没有A是B','没有B是C','没有A是C',0,3],['有些A是B','所有B都是C','有些A是C',1,3],
 ['所有A都是B','所有C都是B','所有A都是C',0,3],['如果P，那么Q','如果Q，那么R','如果P，那么R',1,3]];
const GOODS=['苹果','牛奶','面包','鸡蛋','酱油','毛巾','雨伞','电池','牙膏','西瓜','大米','酸奶','饺子','咖啡','香蕉','拖鞋','洗衣液','胶带','茶叶','番茄','豆腐','橙子','纸巾','剪刀','蜂蜜','袜子'];

const opts=(c,ans,pool,n)=>{const o=[ans];const p=shuf(pool.filter(x=>x!==ans),c.rng);for(const x of p){if(o.length>=n)break;if(!o.includes(x))o.push(x)}return shuf(o,c.rng)};

const NEW=[
// ———— 语言 ————
{id:'compose',n:'汉字拼合',dom:'lan',max:8,
 desc:'给出几个部件，从选项里找出它们拼成的那个字。高等级的干扰项都长得很像。',
 sci:'调用字形和词汇知识的快速检索，练习语言加工速度。很多人打字多、手写少之后，这项能力会明显退化。',
 how:lv=>`60 秒。看部件，选出拼成的字，每题 ${lv>=5?6:lv>=3?5:4} 个选项。答错扣一分。`,
 run(c){
  const n=c.lv>=5?6:c.lv>=3?5:4,end=performance.now()+60000;let ok=0,bad=0,cur;
  c.el.innerHTML=`<div class="gp"><div class="prompt" id="pt" style="font-size:clamp(30px,9vw,44px)"></div><div class="fb" id="fb">它们拼成哪个字？</div><div class="mo" id="op" style="font-size:clamp(34px,10vw,46px)"></div></div>`;
  const next=()=>{cur=CMP[ri(c.rng,CMP.length)];const parts=cur[1].split(' + ');
   const sib=CMP.filter(x=>x!==cur&&x[1].split(' + ').some(p=>parts.includes(p))).map(x=>x[0]);
   const pool=c.lv>=3&&sib.length>=2?sib.concat(CMP.map(x=>x[0]).filter(x=>!sib.includes(x)).slice(0,3)):CMP.map(x=>x[0]);
   q(c,'pt').textContent=cur[1];
   q(c,'op').innerHTML=opts(c,cur[0],pool,n).map(x=>`<button style="color:#111426;font-weight:700" data-v="${x}">${x}</button>`).join('')};
  q(c,'op').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.v===cur[0];
   if(k){ok++;c.sfx('ok')}else{bad++;c.sfx('bad');c.buzz()}fb(q(c,'fb'),k,k?'✓ 对':`✗ 是「${cur[0]}」`);next()};
  c.every(()=>{c.hud([`${tleft(c,end)} 秒`,`✓ ${ok}`]);if(performance.now()>=end){const net=ok-bad,n2=ok+bad;c.done({p:cl(net/18*100),s:ok,u:'题正确',delta:net>=16?1:(n2&&ok/n2<.75)?-1:0})}},200);
  next();
 }},
{id:'bridge',n:'词语桥',dom:'lan',max:6,
 desc:'三个词都缺了同一个字，找出那个能同时连起三个词的字。',
 sci:'改编自远距离联想测验，考察在记忆里横向搜索、连接不同概念的能力，和创造性思维关系密切。',
 how:lv=>`60 秒。三个词里的 □ 是同一个字，从 ${3+Math.min(3,lv)} 个选项里选出它。`,
 run(c){
  const n=3+Math.min(3,c.lv),end=performance.now()+60000;let ok=0,bad=0,cur;
  c.el.innerHTML=`<div class="gp"><div class="chips" id="ws" style="font-size:clamp(26px,8vw,36px);gap:12px"></div><div class="fb" id="fb">哪个字能连起这三个词？</div><div class="mo" id="op" style="font-size:clamp(32px,9vw,42px)"></div></div>`;
  const order=shuf(BRIDGE.slice(),c.rng);let i=0;
  const next=()=>{cur=order[i++%order.length];
   q(c,'ws').innerHTML=cur.slice(1).map(w=>`<span style="padding:8px 16px;font-weight:900">${w.replace('□','<b style="color:var(--g)">□</b>')}</span>`).join('');
   q(c,'op').innerHTML=opts(c,cur[0],BRIDGE.map(x=>x[0]),n).map(x=>`<button style="color:#111426;font-weight:700" data-v="${x}">${x}</button>`).join('')};
  q(c,'op').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.v===cur[0];
   if(k){ok++;c.sfx('ok')}else{bad++;c.sfx('bad');c.buzz()}fb(q(c,'fb'),k,k?'✓ 对':`✗ 是「${cur[0]}」：${cur.slice(1).map(w=>w.replace('□',cur[0])).join('、')}`);next()};
  c.every(()=>{c.hud([`${tleft(c,end)} 秒`,`✓ ${ok}`]);if(performance.now()>=end){const net=ok-bad,n2=ok+bad;c.done({p:cl(net/14*100),s:ok,u:'题正确',delta:net>=12?1:(n2&&ok/n2<.7)?-1:0})}},200);
  next();
 }},
// ———— 数感 ————
{id:'dots',n:'一眼估数',dom:'num',max:10,
 desc:'两团点只闪一下，凭直觉判断哪边更多。越往后两边越接近。',
 sci:'近似数量系统是人和很多动物都有的“数感”，它和数学能力相关，也能通过练习变得更精细。',
 how:lv=>`45 秒。两边的点只出现 ${(Math.max(350,900-lv*55)/1000).toFixed(2)} 秒，来不及数，凭感觉选点多的一边。点的大小是随机的，别被面积骗了。`,
 run(c){
  const show=Math.max(350,900-c.lv*55),ratio=Math.max(1.08,1.7-c.lv*.065),end=performance.now()+45000;let ok=0,bad=0,ans=0,live=false;
  c.el.innerHTML=`<div class="gp"><div class="msg" id="m">哪边点更多？</div><div class="rot"><div id="L"></div><div id="R"></div></div><div class="duo"><button id="bl">◀ 左边多</button><button id="br">右边多 ▶</button></div></div>`;
  const cloud=n=>{const p=[];let g=0;while(p.length<n&&g++<3000){const x=8+c.rng()*84,y=8+c.rng()*84,r=1.8+c.rng()*3.2;if(p.every(o=>Math.hypot(o[0]-x,o[1]-y)>o[2]+r+1.2))p.push([x,y,r])}
   return `<svg viewBox="0 0 100 100">${p.map(([x,y,r])=>`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#fff"/>`).join('')}</svg>`};
  const next=()=>{if(performance.now()>=end)return;const a=9+ri(c.rng,12),b=Math.round(a*ratio)+(c.rng()<.5?0:1);ans=c.rng()<.5?0:1;
   q(c,'L').innerHTML=cloud(ans?a:b);q(c,'R').innerHTML=cloud(ans?b:a);live=true;
   c.after(()=>{q(c,'L').innerHTML='';q(c,'R').innerHTML=''},show)};
  const go=s=>{if(!live)return;live=false;const k=s===ans;if(k){ok++;c.sfx('ok')}else{bad++;c.sfx('bad');c.buzz()}
   q(c,'m').textContent=k?'✓ 对':'✗ 另一边更多';q(c,'L').innerHTML='';q(c,'R').innerHTML='';c.after(next,350)};
  q(c,'bl').onclick=()=>go(0);q(c,'br').onclick=()=>go(1);
  c.onKey(e=>{if(e.key==='ArrowLeft')go(0);if(e.key==='ArrowRight')go(1)});
  c.every(()=>{c.hud([`${tleft(c,end)} 秒`,`✓ ${ok}`]);if(performance.now()>=end){live=false;const n=ok+bad,acc=n?ok/n:0;c.done({p:cl(acc*100),s:ok,u:'题正确',delta:acc>=.85&&n>=15?1:acc<.65?-1:0,detail:{acc:Math.round(acc*100)}})}},200);
  next();
 }},
{id:'timer',n:'心里数秒',dom:'num',max:8,
 desc:'屏幕上没有任何计时，全靠心里默数，在你觉得正好到了目标秒数时停下。',
 sci:'时间知觉依赖注意力和工作记忆：注意力一走神，心里的钟就会变慢。高等级会加入干扰数字。',
 how:lv=>`共 5 轮。按“开始”后在心里数，觉得正好到目标秒数就按“停”。${lv>=4?'中途会闪过干扰数字，别跟着它们数。':''}`,
 run(c){
  let k=0,errs=[],t0=0,T=0,run=false;
  c.el.innerHTML=`<div class="gp"><div class="msg" id="m"></div><div class="opcard" id="cd"></div><button class="gbtn" id="go">开始</button></div>`;
  const cd=q(c,'cd'),go=q(c,'go'),m=q(c,'m');let dist=null;
  const setup=()=>{if(k>=5){const e=errs.reduce((a,b)=>a+b,0)/errs.length;c.done({p:cl(100-e*400),s:Math.round(e*100),u:'% 平均误差',delta:e<.08?1:e>.2?-1:0});return}
   k++;T=3+c.lv+ri(c.rng,4);c.hud([`第 ${k}/5 轮`]);m.textContent='目标';cd.textContent=T+' 秒';go.textContent='开始';run=false};
  go.onclick=()=>{
   if(!run){run=true;t0=performance.now();go.textContent='停';m.textContent='在心里数…';cd.textContent='';c.sfx('tick');
    if(c.lv>=4){clearInterval(dist);dist=setInterval(()=>{if(!run)return;cd.textContent=ri(c.rng,10);c.after(()=>{if(run)cd.textContent=''},250)},Math.max(500,1300-c.lv*90))}
    return}
   run=false;clearInterval(dist);const t=(performance.now()-t0)/1000,e=Math.abs(t-T)/T;errs.push(e);c.sfx(e<.08?'ok':'bad');
   m.textContent=`你按在 ${t.toFixed(2)} 秒`;cd.textContent=(t>=T?'+':'−')+Math.abs(t-T).toFixed(2)+'s';go.textContent='…';
   c.after(setup,1400)};
  c.cleanup(()=>clearInterval(dist));
  setup();
 }},
{id:'sum',n:'凑数',dom:'num',max:10,
 desc:'在数字方阵里找出加起来正好等于目标的组合，点一下选中，凑对就消掉。',
 sci:'把心算和视觉搜索结合起来，练习数字的灵活组合，也就是“数感”里的运算流畅性。',
 how:lv=>`60 秒。每次选 ${lv>=6?3:2} 个数，和等于目标就消掉。目标${lv>=3?'会变化':'是 10'}。`,
 run(c){
  const K=c.lv>=6?3:2,hi=c.lv>=3,end=performance.now()+60000;let found=0,target=10,cells=[],sel=[];
  c.el.innerHTML=`<div class="gp"><div class="msg">凑出目标：<b id="tg" style="font:800 34px var(--num);color:#fff"></b></div><div class="searchg" id="g" style="grid-template-columns:repeat(4,minmax(0,1fr));font:700 clamp(24px,7vw,32px) var(--num);width:min(100%,360px)"></div></div>`;
  const rnd=()=>hi?2+ri(c.rng,Math.max(8,target-2*K)):1+ri(c.rng,9);
  const has=()=>{const n=cells.length;for(let a=0;a<n;a++)for(let b=a+1;b<n;b++){if(K===2&&cells[a]+cells[b]===target)return true;if(K===3)for(let d=b+1;d<n;d++)if(cells[a]+cells[b]+cells[d]===target)return true}return false};
  const plant=()=>{const idx=shuf([...cells.keys()],c.rng).slice(0,K);let left=target;idx.forEach((ix,j)=>{const v=j===K-1?left:1+ri(c.rng,Math.max(1,left-(K-j-1)));cells[ix]=v;left-=v})};
  const newT=()=>{target=hi?(K===3?15+ri(c.rng,30):12+ri(c.rng,40)):10;if(!hi&&K===3)target=15};
  const fill=()=>{cells=[...Array(16)].map(rnd);if(!has())plant()};
  const draw=()=>{q(c,'tg').textContent=target;q(c,'g').innerHTML=cells.map((v,i)=>`<button data-i="${i}" class="${sel.includes(i)?'hit':''}">${v}</button>`).join('')};
  q(c,'g').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;
   if(sel.includes(i)){sel=sel.filter(x=>x!==i);draw();return}
   sel.push(i);c.sfx('tick');
   if(sel.length===K){const s=sel.reduce((a,x)=>a+cells[x],0);
    if(s===target){found++;c.sfx('ok');if(hi&&found%3===0){newT();sel=[];fill()}else{sel.forEach(x=>cells[x]=rnd());sel=[];if(!has())plant()}}
    else{sel=[];flash(q(c,'g'),'shake');c.sfx('bad');c.buzz()}}
   draw()};
  c.every(()=>{c.hud([`${tleft(c,end)} 秒`,`凑出 ${found}`]);if(performance.now()>=end)c.done({p:cl(found/14*100),s:found,u:'组',delta:found>=13?1:found<6?-1:0})},200);
  newT();fill();draw();
 }},
// ———— 逻辑 ————
{id:'syllog',n:'逻辑判断',dom:'cri',max:8,
 desc:'给你两个前提和一个结论，判断这个推理在逻辑上是否成立。名词都是编造的，只能靠逻辑。',
 sci:'演绎推理训练。用无意义的词，是为了避开“结论听起来对就觉得推理对”的信念偏差。',
 how:lv=>`60 秒。只要前提为真时结论一定为真，就算“成立”。不用管前提本身真不真。${lv>=4?'每题限时 '+Math.max(6,13-lv)+' 秒。':''}`,
 run(c){
  const maxD=c.lv<=2?1:c.lv<=5?2:3,pool=SYL.filter(x=>x[4]<=maxD),lim=c.lv>=4?Math.max(6,13-c.lv)*1000:0,end=performance.now()+60000;
  let ok=0,bad=0,cur,t0=0,lock=false;
  c.el.innerHTML=`<div class="gp"><div class="intro" style="gap:8px"><p id="ps" style="font-size:18px"></p></div><div class="fb" id="fb">这个推理成立吗？</div><div class="duo"><button id="y">成立</button><button id="n">不成立</button></div></div>`;
  const next=()=>{cur=pool[ri(c.rng,pool.length)];const nm=shuf(NOUNS.slice(),c.rng),ev=shuf(EVTS.slice(),c.rng);
   const sub=s=>s.replace(/A/g,nm[0]).replace(/B/g,nm[1]).replace(/C/g,nm[2]).replace(/P/g,ev[0]).replace(/Q/g,ev[1]).replace(/R/g,ev[2]);
   q(c,'ps').innerHTML=`前提一：${sub(cur[0])}<br>前提二：${sub(cur[1])}<br><b style="color:#fff">所以：${sub(cur[2])}</b>`;t0=performance.now();lock=false};
  const ans=v=>{if(lock)return;lock=true;const k=v===!!cur[3];if(k){ok++;c.sfx('ok')}else{bad++;c.sfx('bad');c.buzz()}
   fb(q(c,'fb'),k,k?'✓ 判断正确':`✗ 这个推理${cur[3]?'成立':'不成立'}`);c.after(next,k?350:1100)};
  q(c,'y').onclick=()=>ans(true);q(c,'n').onclick=()=>ans(false);
  c.onKey(e=>{const t=e.key.toLowerCase();if(t==='a'||t==='arrowleft')ans(true);if(t==='l'||t==='arrowright')ans(false)});
  c.every(()=>{c.hud([`${tleft(c,end)} 秒`,`✓ ${ok}`]);if(lim&&!lock&&performance.now()-t0>lim){lock=true;bad++;fb(q(c,'fb'),false,'✗ 超时');c.after(next,700)}
   if(performance.now()>=end){const net=ok-bad,n=ok+bad;c.done({p:cl(net/12*100),s:ok,u:'题正确',delta:net>=11?1:(n&&ok/n<.7)?-1:0})}},200);
  next();
 }},
{id:'fallacy',n:'找漏洞',dom:'cri',max:1,
 desc:'每段话里都藏着一个常见的逻辑漏洞，说出它属于哪一种。答完会解释为什么。',
 sci:'批判性思维训练：识别常见谬误，是辨别网络信息、也是检验 AI 回答的基本功。',
 how:()=>`共 6 段话，每段 25 秒。从四个选项中选出它犯的逻辑错误，答完看一眼解释再继续。`,
 run(c){
  const items=shuf(FAL.slice(),c.rng).slice(0,6);let k=0,ok=0,cur,t=0,lock=true;
  c.el.innerHTML=`<div class="gp"><div class="intro" style="gap:8px"><p id="tx" style="font-size:18px"></p></div><div class="mo" id="op" style="grid-template-columns:repeat(2,minmax(0,1fr))"></div><div class="msg" id="ex"></div><button class="gbtn dim" id="nx" hidden>继续</button></div>`;
  const next=()=>{if(k>=6){c.done({p:cl(ok/6*100),s:ok,u:'/ 6 题',delta:0,detail:{ok}});return}
   cur=items[k++];lock=false;t=performance.now()+25000;q(c,'tx').textContent=cur[0];q(c,'ex').textContent='';q(c,'nx').hidden=true;
   q(c,'op').innerHTML=opts(c,cur[1],FLABELS,4).map(x=>`<button data-v="${x}" style="aspect-ratio:auto;min-height:60px;color:#111426;font-weight:700;font-size:16px">${x}</button>`).join('');c.hud([`${k}/6`])};
  const pick=v=>{if(lock)return;lock=true;const k2=v===cur[1];if(k2){ok++;c.sfx('ok')}else{c.sfx('bad');c.buzz()}
   [...q(c,'op').children].forEach(b=>{if(b.dataset.v===cur[1])b.classList.add('good');else if(b.dataset.v===v)b.classList.add('bad')});
   q(c,'ex').textContent=(k2?'✓ ':'✗ 正确答案：'+cur[1]+'。')+cur[2];q(c,'nx').hidden=false};
  q(c,'op').onclick=e=>{const b=e.target.closest('button');if(b)pick(b.dataset.v)};
  q(c,'nx').onclick=next;
  c.every(()=>{if(!lock){const rm=Math.max(0,Math.ceil((t-performance.now())/1000));c.hud([`${rm} 秒`,`${k}/6`]);if(rm<=0)pick('')}},250);
  next();
 }},
{id:'code',n:'密码破译',dom:'cri',max:6,
 desc:'猜一串数字密码。每猜一次，会告诉你有几个数字位置全对（●），几个数字对了但位置不对（○）。',
 sci:'通过反馈不断缩小可能性，是假设检验和系统性推理的练习，和科学家排除假设的思路一样。',
 how:lv=>`共 2 个密码，密码 ${lv<=2?3:lv<=4?4:5} 位、数字不重复，可用数字 ${lv<=2?'1–6':lv<=4?'1–8':'0–9'}。● = 数字和位置都对，○ = 数字对但位置错。最多猜 10 次，越少越好。`,
 run(c){
  const L=c.lv<=2?3:c.lv<=4?4:5,digs=c.lv<=2?[1,2,3,4,5,6]:c.lv<=4?[1,2,3,4,5,6,7,8]:[0,1,2,3,4,5,6,7,8,9];
  let k=0,tot=0,code,tries,v='',lock=false;
  c.el.innerHTML=`<div class="gp"><div id="hs" style="width:min(100%,340px);display:grid;gap:6px;font:700 22px var(--num)"></div><div class="ansbox" id="ab"></div><div class="keys" id="kp" style="grid-template-columns:repeat(5,minmax(0,1fr));width:min(100%,360px)">${digs.map(d=>`<button data-k="${d}">${d}</button>`).join('')}<button class="s" data-k="del">删除</button><button class="s ok" data-k="ok">猜</button></div></div>`;
  const ab=q(c,'ab'),hs=q(c,'hs');
  const next=()=>{if(k>=2){const p=cl(tot/2);c.done({p,s:Math.round(tot/2),u:'分',delta:p>=75?1:p<40?-1:0});return}
   k++;code=shuf(digs.slice(),c.rng).slice(0,L).join('');tries=0;v='';lock=false;hs.innerHTML='';ab.textContent='';c.hud([`密码 ${k}/2`,`已猜 0`])};
  const key=t=>{if(lock)return;
   if(t==='del'){v=v.slice(0,-1)}
   else if(t==='ok'){if(v.length!==L)return;tries++;let bl=0,wh=0;[...v].forEach((d,i)=>{if(code[i]===d)bl++;else if(code.includes(d))wh++});
    hs.insertAdjacentHTML('afterbegin',`<div style="display:flex;justify-content:space-between;background:#ffffff14;border-radius:12px;padding:6px 14px"><span>${v}</span><span>${'●'.repeat(bl)}${'○'.repeat(wh)}${bl+wh?'':'—'}</span></div>`);
    c.hud([`密码 ${k}/2`,`已猜 ${tries}`]);v='';
    if(bl===L){lock=true;tot+=Math.max(20,100-(tries-1)*12);c.sfx('win');ab.textContent='✓ '+code;c.after(next,1400);return}
    if(tries>=10){lock=true;c.sfx('bad');ab.textContent='密码是 '+code;c.after(next,1800);return}
    c.sfx('tick')}
   else if(v.length<L&&!v.includes(t))v+=t;
   ab.textContent=v};
  q(c,'kp').onclick=e=>{const b=e.target.closest('button');if(b)key(b.dataset.k)};
  c.onKey(e=>{if(/^\d$/.test(e.key)&&digs.includes(+e.key))key(e.key);else if(e.key==='Backspace')key('del');else if(e.key==='Enter')key('ok')});
  next();
 }},
// ———— 记忆 ————
{id:'shop',n:'购物清单',dom:'mem',max:8,
 desc:'一张购物清单只给你看几秒，之后回答关于它的问题：有没有、第几样、多少钱、哪样最贵。',
 sci:'贴近生活的情景记忆练习，同时要记住内容、顺序和数字，比单纯背数字更接近日常用脑。',
 how:lv=>`共 3 张清单，每张 ${3+lv} 样东西，看 ${Math.round((3+lv)*1.3+2)} 秒后回答 4 个问题。`,
 run(c){
  const n=3+c.lv,view=Math.round(n*1.3+2)*1000;let rd=0,ok=0,qs=[],qi=0,list=[];
  c.el.innerHTML=`<div class="gp" id="w"></div>`;const w=q(c,'w');
  const round=()=>{if(rd>=3){c.done({p:cl(ok/12*100),s:ok,u:'/ 12 题',delta:ok>=11?1:ok<=6?-1:0});return}
   rd++;const names=shuf(GOODS.slice(),c.rng).slice(0,n),prices=shuf([...Array(97)].map((_,i)=>i+3),c.rng).slice(0,n);list=names.map((x,i)=>[x,prices[i]]);
   w.innerHTML=`<div class="msg">记住这张清单</div><div style="width:min(100%,340px);background:#fff;color:#111426;border-radius:18px;padding:12px 16px;display:grid;gap:4px">${list.map((x,i)=>`<div style="display:flex;justify-content:space-between;font-size:18px"><span>${i+1}. ${x[0]}</span><b class="num">${x[1]} 元</b></div>`).join('')}</div>`;
   c.hud([`清单 ${rd}/3`]);
   const others=GOODS.filter(g=>!names.includes(g));
   const mk=[
    ()=>{const yes=c.rng()<.5,item=yes?names[ri(c.rng,n)]:others[ri(c.rng,others.length)];return[`清单里有「${item}」吗？`,['有','没有'],yes?'有':'没有']},
    ()=>{const mx=list.reduce((a,b)=>b[1]>a[1]?b:a);return['哪样最贵？',opts(c,mx[0],names,4),mx[0]]},
    ()=>{const i=ri(c.rng,n);return[`第 ${i+1} 样是什么？`,opts(c,names[i],names,4),names[i]]},
    ()=>{const it=list[ri(c.rng,n)];const ps=opts(c,it[1]+' 元',prices.map(p=>p+' 元'),4);return[`「${it[0]}」多少钱？`,ps,it[1]+' 元']},
    ()=>{const it=list[ri(c.rng,n)];const before=c.rng()<.5&&list.indexOf(it)>0;const j=list.indexOf(it);const a=before?list[j-1][0]:(list[j+1]||list[j-1])[0];return[`「${it[0]}」${before||!list[j+1]?'前面':'后面'}一样是什么？`,opts(c,a,names.filter(x=>x!==it[0]),4),a]}];
   qs=shuf([0,1,2,3,4],c.rng).slice(0,4).map(i=>mk[i]());qi=0;
   c.after(ask,view)};
  const ask=()=>{if(qi>=4){round();return}const [t,os,a]=qs[qi++];
   w.innerHTML=`<div class="msg">问题 ${qi}/4</div><div class="prompt">${t}</div><div class="mo" id="op" style="grid-template-columns:repeat(2,minmax(0,1fr))">${os.map(o=>`<button data-v="${o}" style="aspect-ratio:auto;min-height:60px;color:#111426;font-weight:700;font-size:18px">${o}</button>`).join('')}</div>`;
   let lock=false;q(c,'op').onclick=e=>{const b=e.target.closest('button');if(!b||lock)return;lock=true;const k=b.dataset.v===a;if(k){ok++;c.sfx('ok')}else{c.sfx('bad');c.buzz()}
    [...q(c,'op').children].forEach(x=>{if(x.dataset.v===a)x.classList.add('good');else if(x===b)x.classList.add('bad')});c.after(ask,k?450:1000)}};
  round();
 }},
// ———— 专注 ————
{id:'switch',n:'上下切换',dom:'foc',max:10,
 desc:'数字出现在上半区就判断奇偶，出现在下半区就判断大小。规则随位置不停切换。',
 sci:'经典的任务切换范式。每次切换规则都要付出“切换成本”，练习能让切换更快更稳。',
 how:lv=>`45 秒。数字在<strong>上方</strong>：判断奇数还是偶数；在<strong>下方</strong>：判断比 5 小还是比 5 大。每题限时 ${(Math.max(900,2600-lv*170)/1000).toFixed(1)} 秒。`,
 run(c){
  const lim=Math.max(900,2600-c.lv*170),sw=Math.min(.7,.3+c.lv*.04),end=performance.now()+45000;let ok=0,bad=0,top=true,ans=0,live=false,t0=0;
  c.el.innerHTML=`<div class="gp"><div style="width:min(100%,340px);display:grid;gap:6px"><div id="T" style="height:120px;border-radius:18px;background:#ffffff14;display:grid;place-items:center;font:800 64px var(--num);position:relative"><small style="position:absolute;top:8px;left:12px;font:700 13px 'Noto Sans SC';opacity:.7">奇 / 偶</small><span id="tn"></span></div><div id="Bt" style="height:120px;border-radius:18px;background:#ffffff14;display:grid;place-items:center;font:800 64px var(--num);position:relative"><small style="position:absolute;top:8px;left:12px;font:700 13px 'Noto Sans SC';opacity:.7">小于 5 / 大于 5</small><span id="bn"></span></div></div><div class="fb" id="fb"></div><div class="duo"><button id="l">奇 · 小</button><button id="r">偶 · 大</button></div></div>`;
  const next=()=>{if(performance.now()>=end)return;if(c.rng()<sw)top=!top;let d;do d=1+ri(c.rng,9);while(d===5);
   ans=top?(d%2?0:1):(d<5?0:1);q(c,'tn').textContent=top?d:'';q(c,'bn').textContent=top?'':d;t0=performance.now();live=true};
  const go=s=>{if(!live)return;live=false;const k=s===ans;if(k){ok++;c.sfx('ok')}else{bad++;c.sfx('bad');c.buzz()}fb(q(c,'fb'),k);q(c,'tn').textContent='';q(c,'bn').textContent='';c.after(next,200)};
  q(c,'l').onclick=()=>go(0);q(c,'r').onclick=()=>go(1);
  c.onKey(e=>{if(e.key==='ArrowLeft')go(0);if(e.key==='ArrowRight')go(1)});
  c.every(()=>{c.hud([`${tleft(c,end)} 秒`,`✓ ${ok}`]);if(live&&performance.now()-t0>lim){live=false;bad++;fb(q(c,'fb'),false,'✗ 超时');q(c,'tn').textContent='';q(c,'bn').textContent='';c.after(next,300)}
   if(performance.now()>=end){live=false;const n=ok+bad,acc=n?ok/n:0;c.done({p:cl(acc*100),s:ok,u:'题正确',delta:acc>=.9&&n>=20?1:acc<.72?-1:0,detail:{acc:Math.round(acc*100)}})}},100);
  next();
 }},
// ———— 速度 ————
{id:'symbol',n:'符号译码',dom:'spd',max:10,
 desc:'上方是图形和数字的对照表，看到图形就尽快按出对应的数字。',
 sci:'改编自数字符号替换测验，是测量信息加工速度最可靠的方法之一，速度会随年龄和疲劳明显变化。',
 how:lv=>`60 秒，越多越好，按错扣一分。${lv>=4?'中途对照表会重新洗牌一次，注意看。':''}${lv>=7?'对照表会时隐时现。':''}`,
 run(c){
  const KS=['circle','square','tri','diamond','hex','star','cross'],syms=shuf(KS.flatMap(k=>[[k,0],[k,1]]),c.rng).slice(0,9),end=performance.now()+60000;
  let map=shuf([1,2,3,4,5,6,7,8,9],c.rng),cur=0,ok=0,bad=0,shuffled=false;
  const ic=(s,col)=>`<svg viewBox="0 0 40 40" style="width:100%;height:100%">${shp(s[0],20,20,13,col,s[1])}</svg>`;
  c.el.innerHTML=`<div class="gp"><div id="lg" style="display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:3px;width:100%;background:#fff;border-radius:14px;padding:6px"></div><div id="sy" style="width:120px;height:120px;background:#ffffff14;border-radius:24px;padding:14px"></div><div class="keys" id="kp">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-k="${n}">${n}</button>`).join('')}</div></div>`;
  const lg=q(c,'lg');
  const legend=()=>{lg.innerHTML=syms.map((s,i)=>`<div style="display:grid;justify-items:center;color:#111426;font:800 16px var(--num)"><div style="width:100%;aspect-ratio:1">${ic(s,'#111426')}</div>${map[i]}</div>`).join('')};
  const next=()=>{cur=ri(c.rng,9);q(c,'sy').innerHTML=ic(syms[cur],'#fff')};
  const key=k=>{if(!/^\d$/.test(k)||k==='0')return;if(+k===map[cur]){ok++;c.sfx('tick')}else{bad++;c.sfx('bad');c.buzz();flash(q(c,'sy'),'shake')}next()};
  q(c,'kp').onclick=e=>{const b=e.target.closest('button');if(b)key(b.dataset.k)};
  c.onKey(e=>key(e.key));
  c.every(()=>{const rm=end-performance.now();c.hud([`${tleft(c,end)} 秒`,`✓ ${ok}`]);
   if(c.lv>=4&&!shuffled&&rm<30000){shuffled=true;map=shuf(map,c.rng);legend();flash(lg,'shake')}
   if(c.lv>=7)lg.style.visibility=Math.floor(rm/2500)%3===2?'hidden':'visible';
   if(rm<=0){const net=ok-bad;c.done({p:cl(net/40*100),s:ok,u:'个正确',delta:net>=36?1:net<20?-1:0})}},150);
  legend();next();
 }}
];
B.G.push(...NEW);
})();
