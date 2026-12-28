/* 思考工坊：阅读、时事、辩论、表达、决策、创作类开放题，AI 出题与点评 */
(function(){
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pick=a=>a[Math.floor(Math.random()*a.length)];

/* 思考力维度 */
const DIMS={
 sum:['概括','抓住主旨，去粗取精'],
 inf:['推断','读出没明说的信息和前提'],
 arg:['立论','观点清楚，有理由撑着'],
 per:['多角度','看到不同立场和利益方'],
 reb:['反驳','打中对方论证的要害'],
 exp:['表达','说得清楚、简洁、有例子'],
 dec:['权衡','比较代价，做出取舍'],
 cre:['想象','新颖又说得通'],
 ask:['提问','问到关键处']
};
const BOARDS=[
 ['read','阅读','读懂一篇文字背后的东西','#0c8f8f',['read','ask']],
 ['news','时事','从今天的新闻里练判断','#6d5efc',['news','steel']],
 ['duel','交锋','让 AI 挑你观点的毛病','#e8453c',['debate','socra']],
 ['say','表达与决策','说清楚，选得好','#2747f5',['explain','decide']],
 ['make','创作','把想象写下来','#d9480f',['story','meta']]
];
const P={ /* 图标路径（描边风格） */
 read:'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14',
 ask:'M9 9a3 3 0 1 1 4 2.8c-.7.3-1 1-1 1.7V15M12 18.5v.5M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
 news:'M4 5h12v14H6a2 2 0 0 1-2-2zM16 9h4v8a2 2 0 0 1-4 0M7 9h6M7 12h6M7 15h4',
 steel:'M12 3v18M5 7h14M5 7l-2 6a3 3 0 0 0 4 0zM19 7l-2 6a3 3 0 0 0 4 0zM8 21h8',
 debate:'M4 5h10v7H8l-4 3zM10 14v2h6l4 3v-9h-3',
 socra:'M12 3a7 7 0 0 0-4 12.7V19h8v-3.3A7 7 0 0 0 12 3ZM10 22h4M12 8v3M12 13.5v.5',
 explain:'M5 4h14v11H9l-4 4zM9 9h6M9 12h3',
 decide:'M12 3v6M12 9l-6 5v6M12 9l6 5v6M4 20h4M16 20h4',
 story:'M15 4l5 5-10 10H5v-5zM13 6l5 5',
 meta:'M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z'
};
const MODES={
 read:{n:'阅读理解',b:'read',dims:['sum','inf'],mins:6,desc:'AI 现写一篇四百字左右的短文，你回答三道题：概括主旨、找出没明说的前提、做一个推断。'},
 ask:{n:'提问力',b:'read',dims:['ask','inf'],mins:4,desc:'读一段让人困惑的材料，写下你最想问的三个问题。好问题比好答案更难。'},
 news:{n:'时事评论',b:'news',dims:['arg','per','exp'],mins:5,desc:'从今天的真实新闻里一次出三道评论题，逐题写出你的观点；不想答的可以跳过，记 0 分。'},
 steel:{n:'替反方说话',b:'news',dims:['per','arg'],mins:4,desc:'一次给你三个很多人相信的观点，每题都替相反的一方写出最有力的论证。'},
 debate:{n:'观点交锋',b:'duel',dims:['arg','reb','per'],mins:8,desc:'给你一个议题，你自由说出自己的看法，不用选正反方。AI 批判你的观点，你再补充修正，三轮后打分。'},
 socra:{n:'苏格拉底追问',b:'duel',dims:['arg','reb'],mins:6,desc:'系统给你一个观点，AI 连续追问三次，看你能不能守住、说清楚。'},
 explain:{n:'讲给孩子听',b:'say',dims:['exp','sum'],mins:3,desc:'把一个概念讲给 12 岁的孩子听，两百字以内，至少用一个例子或比喻。'},
 decide:{n:'决策推演',b:'say',dims:['dec','per'],mins:5,desc:'面对一个没有标准答案的两难情境，列出选项和代价，做出你的选择。'},
 story:{n:'脑洞续写',b:'make',dims:['cre','exp'],mins:5,desc:'AI 给你一个悬念开头和两条限制，你接着往下写。'},
 meta:{n:'比喻工厂',b:'make',dims:['cre','exp'],mins:3,desc:'给一个抽象的词，写出三个新鲜的比喻，别用陈词滥调。'}
};
Object.keys(MODES).forEach(k=>{const m=MODES[k];m.id=k;const b=BOARDS.find(x=>x[0]===m.b);m.bn=b[1];m.c=b[3]});

/* 题库素材 */
const TOPICS=['城市里的孤独','短视频对注意力的影响','为什么人们越来越晚结婚','排队文化','外卖与做饭','二手交易','博物馆该不该免费','考试的意义','老年人与智能手机','加班文化','宠物经济','读书无用论','网红城市','慢生活','共享单车的兴衰','方言的消失','体育与国民性格','睡眠不足','科技公司裁员','人工智能与写作','高铁改变的生活半径','县城的年轻人','直播带货','运动打卡','咖啡馆为什么越开越多','手写的价值','极简主义','游戏成瘾','奢侈品','旅游打卡','乡村振兴','垃圾分类','近视率','父母与成年子女','职场沉默','人情社会','留学','房租','早餐店'];
const GENRES=['议论文','评论文章','科普短文','随笔','专栏文章'];
const FIELDS=['心理学','经济学','城市生活','历史','生物学','职场','教育','科技','社会现象','消费行为'];
const VIEWS=['努力一定会有回报','大城市比小城市更适合年轻人','孩子越早学东西越好','读书越多越聪明','人工智能会让人变笨','有钱就会更幸福','女性更适合做细致的工作','网上的差评比好评更可信','坚持就是胜利','年轻人就该多吃苦','专家的话就应该听','越便宜的东西越不值得买','名校毕业生能力更强','跳槽太频繁的人不靠谱','熟人推荐比招聘广告更可靠','慢工出细活','完美主义是优点','情绪化的人做不好管理','早睡早起身体好','节俭是美德'];
const MOTIONS=['大学应该取消期末考试','城市应该限制私家车进入市中心','中学生应该被允许带手机进校园','人工智能生成的作品应该享有著作权','应该实行四天工作制','网络实名制利大于弊','父母应该公开孩子的社交媒体账号','高考应该取消文理分科式的选拔','奢侈品税应该大幅提高','公共场所应该全面禁烟','员工有权拒绝下班后的工作消息','动物园应该被取消','外卖平台应该为骑手缴纳全额社保','学校应该取消排名','网红经济对社会利大于弊','应该鼓励年轻人回到家乡工作','明星的天价片酬应该被限制','基础教育阶段应该取消家庭作业','安乐死应该合法化','游戏防沉迷系统应该覆盖成年人'];
const CLAIMS=['人应该做自己喜欢的工作','诚实永远是最好的策略','自由比安全更重要','人的性格是改不了的','成功主要靠运气','好的教育就是让孩子快乐','人都是自私的','传统应该被尊重','个人努力能改变命运','规则就是用来遵守的','朋友不在多而在精','钱买不来幸福','做人要合群','历史总在重复','有些谎言是善意的'];
const CONCEPTS=['机会成本','边际效应','幸存者偏差','通货膨胀','复利','熵','进化论','免疫系统','供需关系','沉没成本','确认偏误','光合作用','比较优势','安慰剂效应','黑天鹅事件','囚徒困境','算法推荐','区块链','温室效应','民主','概率','惯性','网络效应','路径依赖','杠杆','相对论里的时间变慢','保险','DNA','基因突变','认知失调','冗余备份','反馈回路','长尾效应','锚定效应','鲶鱼效应','破窗效应','马太效应','信息茧房','货币','利率'];
const ABSTRACT=['时间','孤独','拖延','信任','记忆','焦虑','习惯','自由','后悔','好奇心','友谊','成长','遗忘','耐心','偏见','希望','压力','灵感','沉默','责任'];
const STORYG=['科幻','悬疑','奇幻','日常荒诞','职场','校园','历史穿越','末日','童话改写','侦探'];

/* 工具 */
function parseJSON(t){t=String(t||'').replace(/```(json)?/g,'');const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)throw new Error('bad json');return JSON.parse(t.slice(a,b+1))}
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const MIC='<svg viewBox="0 0 24 24"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';

function run(id,api){
 const m=MODES[id],body=api.body;let alive=true;api.cleanup(()=>{alive=false;stopMic()});
 let rec=null;
 const M=api.mem();let svT=0;
 const memSave=()=>api.memSave(M);
 const memo=async(k,fn)=>{if(M[k]!=null)return M[k];const v=await fn();M[k]=v;memSave();return v};
 const keep=(k,fn)=>{if(M[k]==null){M[k]=fn();memSave()}return M[k]};
 const clearMem=()=>{Object.keys(M).forEach(k=>delete M[k]);api.memClear()};
 const dropV=()=>{delete M.v;memSave()};
 function stopMic(){if(rec){try{rec.stop()}catch(e){}rec=null}}
 const UA=navigator.userAgent,IOS=/iP(hone|ad|od)/.test(UA)||(/Mac/.test(UA)&&navigator.maxTouchPoints>1),WX=/MicroMessenger/i.test(UA),STANDALONE=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
 const KB=IOS?'点一下输入框，在弹出的键盘上点<b>麦克风</b>图标（空格键旁或右下角）就能说话。如果键盘上没有麦克风：打开 iPhone 的<b>设置 → 通用 → 键盘</b>，打开<b>启用听写</b>。':'点一下输入框，在输入法键盘上找<b>麦克风</b>或<b>语音</b>按钮，按住说话。搜狗、讯飞、百度、微信输入法都有这个功能。';
 function micHelp(btn,ta,why){const wf=btn.closest('.wf');let h=wf.nextElementSibling;if(!h||!h.classList.contains('mic-help')){h=document.createElement('div');h.className='mic-help';wf.after(h)}
  h.innerHTML=`<p><b>网页语音用不了：</b>${why}</p><p><b>改用键盘听写：</b>${KB}</p>`;btn.lastChild.textContent='键盘听写';btn.classList.add('kb');ta.focus()}
 function webSpeechBlocked(){
  if(!SR)return IOS?'iPhone 上只有 Safari 支持网页语音，Chrome、微信等浏览器不行。':'这个浏览器不支持网页语音。';
  if(WX)return '微信里的浏览器不支持网页语音。';
  if(IOS&&STANDALONE)return '从桌面图标打开时，iPhone 不允许网页使用语音识别。用 Safari 直接打开网址就可以用。';
  return null}
 function bindMic(btn,ta){
  btn.onclick=()=>{
   if(btn.classList.contains('kb')){ta.focus();return}
   const blocked=webSpeechBlocked();if(blocked){micHelp(btn,ta,blocked);return}
   if(rec&&rec._btn===btn){stopMic();return}stopMic();
   const r=new SR();r.lang='zh-CN';r.continuous=!IOS;r.interimResults=true;r._btn=btn;let base=ta.value,got=false,err=null,done='';
   r.onresult=e=>{got=true;let fin='',tmp='';for(let i=e.resultIndex;i<e.results.length;i++){const x=e.results[i];if(x.isFinal)fin+=x[0].transcript;else tmp+=x[0].transcript}done+=fin;ta.value=base+done+tmp;ta.dispatchEvent(new Event('input'))};
   r.onerror=e=>{err=e.error};
   r.onend=()=>{btn.classList.remove('on');if(rec===r)rec=null;btn.lastChild.textContent='语音';
    const M={'not-allowed':'浏览器没有拿到麦克风权限。'+(IOS?'在 iPhone 的设置 → Safari → 麦克风里改成“询问”或“允许”。':'点地址栏左侧的锁形图标，允许使用麦克风。'),
     'service-not-allowed':IOS?'iPhone 的听写功能没打开：设置 → 通用 → 键盘 → 启用听写；同时在设置 → Siri 里打开 Siri。':'浏览器的语音服务被关闭了。',
     'network':'语音识别服务连不上。安卓上的 Chrome 需要连到谷歌的服务器，在国内通常用不了。',
     'audio-capture':'没有检测到麦克风，可能被别的 App 占用了。','language-not-supported':'这个浏览器不支持中文语音识别。'};
    if(err&&err!=='aborted'&&err!=='no-speech'){micHelp(btn,ta,M[err]||('语音识别出错（'+err+'）。'));return}
    if(!got&&err==='no-speech')api.toast('没听到声音，再点一次“语音”靠近手机说')};
   try{r.start();rec=r;btn.classList.add('on');btn.lastChild.textContent='在听…点我停'}catch(e){micHelp(btn,ta,'语音没能启动。')}
  }}
 function field(key,ph,rows=6,skip=false){return `<div class="wf" id="wf-${key}"><textarea id="wt-${key}" rows="${rows}" placeholder="${esc(ph)}"></textarea><div class="wfb"><span class="cnt" id="wc-${key}">0 字</span><span class="wfr">${skip?`<button class="skp" id="ws-${key}" type="button">跳过 · 0 分</button>`:''}<button class="mic" id="wm-${key}" type="button">${MIC}<span>语音</span></button></span></div></div>`}
 let SCALE=1;
 const skipAllBtn=()=>`<button class="wk-link" id="wk-zero" type="button">整题跳过（记 0 分）</button>`;
 function bindZero(q){const b=document.getElementById('wk-zero');if(b)b.onclick=()=>{let arm=b.dataset.arm;if(!arm){b.dataset.arm=1;b.textContent='再点一次确认跳过，这题记 0 分';return}stopMic();zero(q)}}
 function zero(q){const dims={};m.dims.forEach(d=>dims[d]=0);
  clearMem();const res=api.save({m:id,q:String(q||m.n).slice(0,200),a:'（跳过）',sc:0,dims,sk:1,d:Math.round((Date.now()-t0)/1000),fb:{good:'',fix:'',better:'',follow:'',x:''}});
  body.innerHTML=`<div class="wk">${head()}<div class="wk-card"><h4>已跳过</h4><p>这题记 0 分，不加经验值，相关能力的平均分会被拉低一点。</p></div>${res.next?`<button class="gbtn" id="wk-next" style="background:${m.c}">下一项：${esc(res.next.n)}</button>`:''}<div class="duo"><button id="wk-again">再来一题</button><button id="wk-done">完成</button></div></div>`;
  if(res.next)document.getElementById('wk-next').onclick=()=>api.start(res.next.id,true);
  document.getElementById('wk-again').onclick=()=>api.start(id,false);document.getElementById('wk-done').onclick=api.close}
 function wire(keys){keys.forEach(k=>{const ta=document.getElementById('wt-'+k),c=document.getElementById('wc-'+k),save=k!=='fu';const cnt=()=>{c.textContent=ta.value.replace(/\s/g,'').length+' 字'};
  if(save&&M.d&&M.d[k]&&!ta.value){ta.value=M.d[k];cnt()}
  ta.oninput=()=>{cnt();api.dirty();if(save){(M.d=M.d||{})[k]=ta.value;clearTimeout(svT);svT=setTimeout(memSave,400)}};bindMic(document.getElementById('wm-'+k),ta)})}
 const val=k=>document.getElementById('wt-'+k).value.trim();
 const len=s=>s.replace(/\s/g,'').length;
 function head(extra=''){return `<div class="wk-h"><span class="wk-ic" style="background:${m.c}"><svg viewBox="0 0 24 24"><path d="${P[id]}"/></svg></span><div><b>${m.n}</b><small>${m.dims.map(d=>DIMS[d][0]).join(' · ')}${extra}</small></div></div>`}
 function loading(t){body.innerHTML=`<div class="wk-load">${head()}<div class="dots"><i></i><i></i><i></i></div><p>${esc(t)}</p></div>`}
 function fail(retry,msg){if(!alive)return;body.innerHTML=`<div class="wk">${head()}<div class="wk-card"><p>${esc(msg||'AI 暂时没有响应，可能是网络问题。')}</p></div><button class="gbtn" id="wk-retry">再试一次</button></div>`;document.getElementById('wk-retry').onclick=retry}
 async function gen(prompt,max=1200){const t=await api.ai('fast',[{role:'user',content:prompt}],max,0.9);return parseJSON(t)}

 /* 评分 */
 async function grade(material,answer,extraKey,extraDesc,t0,q,extraRec){
  loading('AI 教练正在逐句看你的回答…');
  const dl=m.dims.map(d=>`"${d}"（${DIMS[d][0]}：${DIMS[d][1]}）`).join('、');
  const prompt=`训练类型：${m.n}。${m.desc}\n\n【题目与材料】\n${material}\n\n【用户的回答】\n${answer}\n\n请评估用户的回答。标着“（跳过）”的题用户没有作答，不要评价它们，只按作答的部分打分（跳过的题系统会另外按 0 分折算）。评分要拉开差距：敷衍、跑题或明显不足的回答给 40 分以下，合格的回答 55 到 70，真正出色的才给 85 以上。按这些维度各打 0 到 10 分：${dl}。\n只输出 JSON：{"score":0到100的整数,"dims":{${m.dims.map(d=>`"${d}":分数`).join(',')}},"good":"做得最好的一点，引用用户原话说明","fix":"最该改进的一点，要具体到怎么改","better":"示范：把用户回答里最弱的一句改写得更好","follow":"一个逼用户再深想一层的追问"${extraKey?`,"${extraKey}":"${extraDesc}"`:''}}`;
  let v;
  try{v=parseJSON(await api.ai('pro',[{role:'system',content:'你是一位严格、具体、鼓励人的中文思维训练教练。你的反馈要短、准、可操作，不说空话。'},{role:'user',content:prompt}],1400,0.3))}
  catch(e){if(alive)fail(()=>grade(material,answer,extraKey,extraDesc,t0,q,extraRec),'点评没拿到，你的回答还在，可以再试一次。');return}
  if(!alive)return;
  const sc=Math.round(Math.max(0,Math.min(100,+v.score||0))*SCALE);const dims={};m.dims.forEach(d=>{dims[d]=Math.round(Math.max(0,Math.min(10,+((v.dims||{})[d])||0))*SCALE)});
  const rec=Object.assign({m:id,q:String(q).slice(0,200),a:String(answer).slice(0,6000),sc,dims,d:Math.round((Date.now()-t0)/1000),fb:{good:v.good||'',fix:v.fix||'',better:v.better||'',follow:v.follow||'',x:extraKey?(v[extraKey]||''):''}},extraRec||{});
  clearMem();const res=api.save(rec);showFeedback(rec,res,extraKey);
 }
 function showFeedback(rec,res,extraKey){
  const X={ref:'参考要点',verdict:'裁判结论',demo:'示范'}[extraKey]||'';
  const C=2*Math.PI*52;
  body.innerHTML=`<div class="wk">
   <div class="wk-score"><div class="ring s"><svg viewBox="0 0 124 124"><circle cx="62" cy="62" r="52" stroke="var(--line)"/><circle id="wrg" cx="62" cy="62" r="52" stroke="${m.c}" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}" style="transition:stroke-dashoffset 1s"/></svg><div><b>${rec.sc}</b><span>总分</span></div></div>
    <div class="wk-dims">${m.dims.map(d=>`<div><span>${DIMS[d][0]}</span><i><em style="width:${rec.dims[d]*10}%;background:${m.c}"></em></i><b>${rec.dims[d]}</b></div>`).join('')}<p class="xp">+${res.gain} XP · Lv ${res.L}</p></div></div>
   ${res.newA.map(a=>`<div class="wk-ach">解锁成就：${esc(a.n)}<small>${esc(a.d)}</small></div>`).join('')}
   <div class="wk-card good"><h4>做得好</h4><p id="f-good"></p></div>
   <div class="wk-card fix"><h4>最该改进</h4><p id="f-fix"></p></div>
   <div class="wk-card"><h4>改写示范</h4><p id="f-better"></p></div>
   ${rec.fb.x?`<div class="wk-card"><h4>${X}</h4><p id="f-x"></p></div>`:''}
   <details class="wk-mine"><summary>我的回答</summary><p id="f-mine"></p></details>
   ${rec.fb.follow?`<div class="wk-card ask"><h4>追问</h4><p id="f-follow"></p>${field('fu','接着想一层，写下你的回答',4)}<button class="gbtn" id="wk-fu" style="background:${m.c}">回答追问 +10 XP</button><div id="fu-r"></div></div>`:''}
   ${res.next?`<button class="gbtn" id="wk-next" style="background:${m.c}">下一项：${esc(res.next.n)}</button>`:''}
   <div class="duo"><button id="wk-again">再来一题</button><button id="wk-done">完成</button></div></div>`;
  [['f-good','good'],['f-fix','fix'],['f-better','better'],['f-x','x'],['f-follow','follow']].forEach(([el,k])=>{const e=document.getElementById(el);if(e)e.textContent=rec.fb[k]});
  document.getElementById('f-mine').textContent=rec.a;
  body.scrollTop=0;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{const r=document.getElementById('wrg');if(r)r.style.strokeDashoffset=C*(1-rec.sc/100)}));
  api.sfx(rec.sc>=70?'win':'ok');if(res.newA.length||res.lvUp)api.confetti();
  if(rec.fb.follow){wire(['fu']);document.getElementById('wk-fu').onclick=async()=>{
   const a=val('fu');if(len(a)<6){api.toast('多写几个字再提交');return}
   const btn=document.getElementById('wk-fu');btn.disabled=true;btn.textContent='AI 正在看…';
   try{const t=await api.ai('fast',[{role:'user',content:`你是思维教练。之前的题目是「${rec.q}」，你追问了：「${rec.fb.follow}」。用户回答：「${a}」。用两三句话点评这个回答：说清它好在哪、还缺什么。直接输出纯文本，不要 JSON，不要客套。`}],400,0.4);
    if(!alive)return;const g=api.followUp(rec.id,a,t.trim());
    document.getElementById('fu-r').innerHTML='<p class="fu-r"></p>';document.querySelector('#fu-r .fu-r').textContent=t.trim();btn.textContent=`已回答 +${g} XP`;api.sfx('ok')}
   catch(e){btn.disabled=false;btn.textContent='回答追问 +10 XP';api.toast('没连上，再点一次试试')}}}
  if(res.next)document.getElementById('wk-next').onclick=()=>api.start(res.next.id,true);
  document.getElementById('wk-again').onclick=()=>api.start(id,false);
  document.getElementById('wk-done').onclick=api.close;
 }

 /* 通用：一段材料 + 若干输入框 */
 function answerScreen(o){
  const multi=o.fields.length>1;SCALE=1;
  body.innerHTML=`<div class="wk">${head()}${o.top||''}<div class="wk-qs">${o.fields.map(f=>`<p class="wq">${esc(f.q)}</p>${f.pre!=null?`<div class="wk-mat sm" id="wp-${f.k}"></div>`:''}${field(f.k,f.ph||'写下你的回答，也可以点“语音”直接说',f.rows||5,multi)}`).join('')}</div>${o.hint?`<p class="wk-hint">${esc(o.hint)}</p>`:''}<button class="gbtn" id="wk-sub" style="background:${m.c}">提交，让 AI 点评</button>${skipAllBtn()}</div>`;
  o.fields.forEach(f=>{if(f.pre!=null){const el=document.getElementById('wp-'+f.k);f.pre.forEach(([cls,t])=>{const p=document.createElement(cls==='h'?'h4':'p');if(cls!=='h')p.className=cls;p.textContent=t;el.appendChild(p)})}});
  body.scrollTop=0;wire(o.fields.map(f=>f.k));bindZero(o.q);
  const sk=new Set();
  o.fields.forEach(f=>{const b=document.getElementById('ws-'+f.k);if(!b)return;b.onclick=()=>{const ta=document.getElementById('wt-'+f.k),wf=document.getElementById('wf-'+f.k);
   if(sk.has(f.k)){sk.delete(f.k);ta.disabled=false;wf.classList.remove('skipped');b.textContent='跳过 · 0 分'}else{sk.add(f.k);ta.disabled=true;wf.classList.add('skipped');b.textContent='已跳过 · 点此恢复'}}});
  document.getElementById('wk-sub').onclick=()=>{
   const live=o.fields.filter(f=>!sk.has(f.k));
   if(!live.length){stopMic();zero(o.q);return}
   for(const f of live){if(len(val(f.k))<(f.min||8)){api.toast(`${f.q.slice(0,14)}：至少写 ${f.min||8} 个字，不想答可以点“跳过”`);document.getElementById('wt-'+f.k).focus();return}}
   SCALE=live.length/o.fields.length;stopMic();o.submit(o.fields.map(f=>sk.has(f.k)?'（跳过）':val(f.k)))}
 }
 const t0=Date.now();

 /* 各模式 */
 const flows={
  async read(){loading('正在为你写一篇文章…');let v;
   try{v=await memo('v',()=>gen(`写一篇 380 到 450 字的中文${pick(GENRES)}，主题：${pick(TOPICS)}。要有明确的中心论点，并且暗含至少一个没有明说的前提假设。然后出 3 道题：第 1 题让读者用一两句话概括主旨；第 2 题问文章隐含了什么没明说的前提假设；第 3 题是一道需要推断的题，答案不能在文中直接找到。只输出 JSON：{"title":"标题","text":"正文，段落之间用\\n分隔","qs":["第1题","第2题","第3题"]}`,1600))}catch(e){fail(flows.read);return}
   if(!alive)return;const qs=(v.qs||[]).slice(0,3);if(qs.length<3||!v.text){dropV();fail(flows.read);return}
   const mat=`<div class="wk-mat"><h4></h4><div class="txt"></div></div>`;
   answerScreen({q:v.title,top:mat,fields:qs.map((q,i)=>({k:'q'+i,q:(i+1)+'. '+q,rows:3,min:6})),submit:a=>grade(`《${v.title}》\n${v.text}\n\n题目：\n${qs.map((q,i)=>(i+1)+'. '+q).join('\n')}`,a.map((x,i)=>`第${i+1}题：${x}`).join('\n'),'ref','三道题各自的参考答案要点，简短',t0,v.title)});
   body.querySelector('.wk-mat h4').textContent=v.title||'';body.querySelector('.wk-mat .txt').innerHTML=String(v.text).split(/\n+/).map(p=>`<p>${esc(p)}</p>`).join('')},
  async ask(){loading('正在找一段值得追问的材料…');let v;
   try{v=await memo('v',()=>gen(`写一段 150 到 220 字的中文材料，描述一个让人困惑、值得追问的现象或情境（领域：${pick(FIELDS)}），要具体，像真实发生的事，但不要给出解释或原因。只输出 JSON：{"title":"标题","text":"材料正文"}`))}catch(e){fail(flows.ask);return}
   if(!alive)return;
   answerScreen({q:v.title,top:`<div class="wk-mat"><h4></h4><div class="txt"><p></p></div></div>`,hint:'好问题的标准：能区分不同的解释、能被验证、问到关键前提。别问“为什么”就完事。',fields:[1,2,3].map(i=>({k:'a'+i,q:`你的第 ${i} 个问题`,rows:2,min:6})),submit:a=>grade(`《${v.title}》\n${v.text}\n\n要求：针对这段材料写出最想问的三个问题。`,a.map((x,i)=>`问题${i+1}：${x}`).join('\n'),'ref','高手会问的两个问题，以及为什么它们关键',t0,v.title)});
   body.querySelector('.wk-mat h4').textContent=v.title||'';body.querySelector('.wk-mat p').textContent=v.text||''},
  async news(){loading('正在拉取今天的新闻，出三道评论题…');let pk;
   try{pk=await memo('v',async()=>{let items=[];try{items=await api.news()}catch(e){}
    const three=items.length>=3?items.slice().sort(()=>Math.random()-.5).slice(0,3):TOPICS.slice().sort(()=>Math.random()-.5).slice(0,3).map(t=>({title:t,src:'常青话题'}));
    return {three,v:await gen(`下面是今天的 3 条新闻标题：\n${three.map((x,i)=>`${i+1}. 「${x.title}」（${x.src}）`).join('\n')}\n请为每一条出一道时事评论题。注意：你只知道标题，不要编造具体数字、人名和细节；背景只写理解这个话题需要的常识，并说明“具体细节以原新闻为准”。只输出 JSON：{"items":[{"q":"一个有争议、可以表达立场的评论问题","bg":"60 到 120 字的背景"},{...},{...}]}，顺序和标题一致。`,1800)}})}catch(e){fail(flows.news);return}
   const three=pk.three,v=pk.v;
   if(!alive)return;const qs=(v.items||[]).slice(0,3);if(qs.length<3){dropV();fail(flows.news);return}
   answerScreen({q:'时事评论 · '+qs.map(x=>x.q).join(' / ').slice(0,150),hint:'每题写法：先亮观点，再给两个理由，最后想想反对的人会怎么说。不想答的点“跳过”，记 0 分。',
    fields:qs.map((x,i)=>({k:'n'+i,q:`第 ${i+1} 题`,pre:[['mut src',`${three[i].src} · ${three[i].title}`],['h',x.q||''],['bg',x.bg||'']],rows:6,min:40})),
    submit:a=>grade(qs.map((x,i)=>`第${i+1}题\n新闻标题：「${three[i].title}」\n评论题：${x.q}\n背景：${x.bg}`).join('\n\n'),a.map((x,i)=>`第${i+1}题：${x}`).join('\n\n'),'ref','每道已作答的题各一个值得补充的角度',t0,'时事评论 · '+qs.map(x=>x.q).join(' / '),{news:three.map(x=>x.title)})})},
  async steel(){const vs=keep('v',()=>VIEWS.slice().sort(()=>Math.random()-.5).slice(0,3));
   answerScreen({q:'替反方说话 · '+vs.join(' / '),top:`<div class="wk-mat"><p>下面三个观点很多人都相信。你的任务：每题都站到<b>相反</b>的一方，写出它最有力的论证，哪怕你自己并不同意。</p></div>`,hint:'提示：找出这个观点依赖的前提，再用事实、数据或反例去动摇它。',
    fields:vs.map((x,i)=>({k:'v'+i,q:`第 ${i+1} 题`,pre:[['mut','很多人相信：'],['h',x]],rows:6,min:40})),
    submit:a=>grade(vs.map((x,i)=>`第${i+1}题 常见观点：「${x}」，要求替相反一方写出最有力的论证。`).join('\n'),a.map((x,i)=>`第${i+1}题：${x}`).join('\n\n'),'ref','每道已作答的题，反方还可以用的一个更强的论据',t0,'替反方说话 · '+vs.join(' / '))})},
  async debate(){const motion=keep('v',()=>pick(MOTIONS)),log=M.log||(M.log=[]);
    if(log.length&&log[log.length-1].me){(M.d=M.d||{}).a=log.pop().t;memSave()}
    const round=n=>{
     body.innerHTML=`<div class="wk">${head(` · 第 ${n} / 3 轮`)}<div class="wk-mat"><p class="mut">议题 · 说出你真实的看法，不用选正反方</p><h4></h4></div><div class="chat" id="chat"></div><p class="wq">${n===1?'你怎么看？说出你的观点和理由':'回应 AI 的批判：补充、修正，或者坚持并给出更强的理由'}</p>${field('a',n===1?'可以支持、反对，也可以“有条件地支持”，说清楚为什么':'针对它说的问题回应',5)}<button class="gbtn" id="wk-sub" style="background:${m.c}">${n<3?'提交，让 AI 批判':'最后补充，请 AI 打分'}</button>${skipAllBtn()}</div>`;bindZero(motion);
     body.querySelector('.wk-mat h4').textContent=motion+'？';
     const chat=document.getElementById('chat');log.forEach(x=>{const p=document.createElement('p');p.className=x.me?'me':'ai';p.textContent=x.t;chat.appendChild(p)});
     wire(['a']);body.scrollTop=body.scrollHeight;
     document.getElementById('wk-sub').onclick=async()=>{const a=val('a');if(len(a)<30){api.toast('至少写 30 个字');return}stopMic();log.push({me:1,t:a});
      if(n===3){const tr=log.map(x=>(x.me?'用户':'AI 批判')+'：'+x.t).join('\n');grade(`议题：「${motion}」。用户自由表达观点，AI 批判，用户补充，共三轮。记录：\n${tr}`,log.filter(x=>x.me).map((x,i)=>`第${i+1}轮：${x.t}`).join('\n'),'verdict','总评：用户的观点经过批判后变得更扎实了吗？哪一轮回应得最好，哪个漏洞始终没补上',t0,motion,{tr:log});return}
      loading('AI 正在找你观点里的漏洞…');
      try{const t=await api.ai('fast',[{role:'user',content:`你是一位犀利但讲理的批评者。议题：「${motion}」。用户在表达自己的观点（不一定是正方或反方），对话记录：\n${log.map(x=>(x.me?'用户':'你')+'：'+x.t).join('\n')}\n\n请批判用户最新的发言：指出它最薄弱的一到两个地方（逻辑漏洞、没考虑到的情况、证据不足、概念模糊或自相矛盾），最好给一个具体的反例，最后用一个问题逼用户回应。150 字以内，直接说，口语化，不要客套，不要用标题和列表，不要替用户给出答案。`}],500,0.8);
       log.push({me:0,t:t.trim()});if(M.d)delete M.d.a;memSave();if(!alive)return;round(n+1)}catch(e){if(alive){log.pop();api.toast('没连上，再提交一次试试');round(n)}}}};
    round(log.filter(x=>x.me).length+1)},
  async socra(){
   function start(claim){const log=M.log||(M.log=[]);
    if(log.length&&log[log.length-1].me){(M.d=M.d||{}).a=log.pop().t;memSave()}
    const turn=(n,qn)=>{
     body.innerHTML=`<div class="wk">${head(` · 第 ${n} / 4 轮`)}<div class="wk-mat"><p class="mut">你的观点（系统分配，就算你不同意也要尽量守住）</p><h4></h4></div><div class="chat" id="chat"></div>${qn?'<p class="wq">回答这个追问</p>':'<p class="wq">先说说你为什么相信它</p>'}${field('a','说出你的理由',4)}<button class="gbtn" id="wk-sub" style="background:${m.c}">${n<4?'回答':'回答并结束，看看你守住了没有'}</button>${skipAllBtn()}</div>`;bindZero(claim);
     body.querySelector('.wk-mat h4').textContent=claim;const chat=document.getElementById('chat');
     log.forEach(x=>{const p=document.createElement('p');p.className=x.me?'me':'ai';p.textContent=x.t;chat.appendChild(p)});wire(['a']);body.scrollTop=body.scrollHeight;
     document.getElementById('wk-sub').onclick=async()=>{const a=val('a');if(len(a)<10){api.toast('至少写 10 个字');return}stopMic();log.push({me:1,t:a});
      if(n===4){grade(`观点：「${claim}」。苏格拉底式追问记录：\n${log.map(x=>(x.me?'用户':'提问者')+'：'+x.t).join('\n')}`,log.filter(x=>x.me).map(x=>x.t).join('\n'),'verdict','用户有没有守住观点：哪里自洽、哪里被问住了、观点需要怎样修正',t0,claim,{tr:log});return}
      loading('提问者在想下一个问题…');
      try{const t=await api.ai('fast',[{role:'user',content:`你是苏格拉底式的提问者。对方的观点：「${claim}」。对话记录：\n${log.map(x=>(x.me?'对方':'你')+'：'+x.t).join('\n')}\n\n只问一个问题，针对对方论证中最含糊的概念、最可疑的前提或自相矛盾的地方。50 字以内。不要评价，不要给答案，不要客套。`}],300,0.7);
       log.push({me:0,t:t.trim()});if(M.d)delete M.d.a;memSave();if(!alive)return;turn(n+1,true)}catch(e){if(alive){log.pop();api.toast('没连上，再点一次');turn(n,qn)}}}};
    const n0=log.filter(x=>x.me).length+1;turn(n0,n0>1)}
   start(keep('v',()=>pick(CLAIMS)))},
  async explain(){const c=keep('v',()=>pick(CONCEPTS));
   answerScreen({q:c,top:`<div class="wk-mat"><p class="mut">把这个概念讲给一个 12 岁的孩子听</p><h4></h4><p>两百字以内，至少用一个生活里的例子或比喻，不能用术语解释术语。</p></div>`,fields:[{k:'a',q:'你的解释',rows:7,min:40}],submit:a=>grade(`概念：「${c}」。要求：讲给 12 岁孩子听，200 字以内，至少一个例子或比喻，不能用术语解释术语。另外检查解释是否准确。`,a[0],'demo','一个 80 字以内的高质量通俗解释示范',t0,c)});
   body.querySelector('.wk-mat h4').textContent=c},
  async decide(){loading('正在设计一个两难情境…');let v;
   try{v=await memo('v',()=>gen(`设计一个现实的两难决策情境（领域：${pick(['职场','家庭','创业','理财','人际关系','健康','学业','城市生活'])}），150 到 220 字，第二人称“你”，要有具体的约束（时间、钱、人际关系、信息不全等），没有标准答案。只输出 JSON：{"title":"标题","scene":"情境正文"}`))}catch(e){fail(flows.decide);return}
   if(!alive)return;
   answerScreen({q:v.title,top:`<div class="wk-mat"><h4></h4><div class="txt"><p></p></div></div>`,hint:'写法建议：列出至少三个选项 → 每个选项的代价和风险 → 你的选择和理由 → 如果判断错了怎么补救。',fields:[{k:'a',q:'你会怎么做？',rows:9,min:80}],submit:a=>grade(`《${v.title}》\n${v.scene}`,a[0],'ref','一个高质量决策者会额外考虑的两个因素',t0,v.title)});
   body.querySelector('.wk-mat h4').textContent=v.title||'';body.querySelector('.wk-mat p').textContent=v.scene||''},
  async story(){loading('正在想一个开头…');let v;
   try{v=await memo('v',()=>gen(`给一个脑洞续写的开头：两三句话，悬念强，题材：${pick(STORYG)}。再给两条续写时必须满足的限制（比如必须出现某个物品、必须有一次反转、只能用对话推进等）。只输出 JSON：{"open":"开头","rules":["限制1","限制2"]}`))}catch(e){fail(flows.story);return}
   if(!alive)return;const rules=(v.rules||[]).slice(0,2);
   answerScreen({q:v.open,top:`<div class="wk-mat"><p class="mut">开头</p><h4></h4><ul class="rules"></ul></div>`,fields:[{k:'a',q:'接着写（150 到 400 字）',rows:10,min:120}],submit:a=>grade(`开头：${v.open}\n限制：${rules.join('；')}`,a[0],'demo','一个更大胆的转折方向，两三句话',t0,v.open)});
   body.querySelector('.wk-mat h4').textContent=v.open||'';const ul=body.querySelector('.rules');rules.forEach(r=>{const li=document.createElement('li');li.textContent=r;ul.appendChild(li)})},
  async meta(){const w=keep('v',()=>pick(ABSTRACT));
   answerScreen({q:w,top:`<div class="wk-mat"><p class="mut">给这个词写三个新鲜的比喻</p><h4></h4><p>别用“时间就是金钱”这种老话。好比喻要让人愣一下，然后觉得“对啊”。</p></div>`,fields:[1,2,3].map(i=>({k:'a'+i,q:`比喻 ${i}`,rows:2,min:6})),submit:a=>grade(`词语：「${w}」。要求：写三个新鲜、不落俗套的比喻。`,a.map((x,i)=>`${i+1}. ${x}`).join('\n'),'demo','两个高质量的比喻示范',t0,w)});
   body.querySelector('.wk-mat h4').textContent=w}
 };
 flows[id]();
}

window.BRW={DIMS,BOARDS,MODES,P,run};
})();
