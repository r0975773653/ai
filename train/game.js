'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],M=$('#m');
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
const R=n=>Math.floor(Math.random()*n),shuf=a=>{a=[...a];for(let i=a.length;i>1;){const j=R(i--);[a[i],a[j]]=[a[j],a[i]]}return a},clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const I={
ask:'<path class="ln" d="M4 5h16v11H11l-5 4v-4H4z"/><path class="ln" d="M10 9.200a2 2 0 1 1 2.600 1.900c-.4.2-.6.5-.6 1"/><circle cx="12" cy="13.900" r=".7" fill="currentColor"/>',
est:'<path class="ln" d="M2.500 8h19v8h-19zM7 8v3.500M12 8v4.500M17 8v3.500"/>',
cat:'<circle class="ln" cx="10.500" cy="10.500" r="6.500"/><path class="ln" d="m15.500 15.500 5 5M8.500 8.500l4 4M12.500 8.500l-4 4"/>',
jud:'<path class="ln" d="M3 17a9 9 0 0 1 18 0M12 17l4-6"/><circle cx="12" cy="17" r="1.800" fill="currentColor"/>',
x:'<path class="ln" d="m6 6 12 12M18 6 6 18"/>',ok:'<path class="ln" stroke-width="3" d="m5 12.500 4.500 4.500L19 7.500"/>',play:'<path fill="currentColor" d="M8 5.200v13.600a1 1 0 0 0 1.500.9l11-6.800a1 1 0 0 0 0-1.800l-11-6.800a1 1 0 0 0-1.500.9z"/>',
snd:'<path class="ln" d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9.500a4 4 0 0 1 0 5M18 7a8 8 0 0 1 0 10"/>',mute:'<path class="ln" d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 10l5 5M21 10l-5 5"/>',
g:'<circle class="ln" cx="12" cy="12" r="8.500"/><circle class="ln" cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',b:'<path class="ln" d="M3 6.500 9 4l6 2.500L21 4v13.500L15 20l-6-2.500L3 20zM9 4v13.500M15 6.500V20"/>',c:'<path class="ln" d="M4 4v16M20 4v16M8 12h8M10.500 9 7.500 12l3 3M13.500 9l3 3-3 3"/>',v:'<path class="ln" d="M12 3a6.500 6.500 0 0 0-3.500 12v2.500h7V15A6.500 6.500 0 0 0 12 3zM9.500 20.500h5"/>',s:'<path class="ln" d="M5 21V4M5 5h13l-3 4 3 4H5"/>',t:'<path class="ln" d="M12 3 4.500 6v5.500c0 4.500 3 7.500 7.500 9.500 4.500-2 7.500-5 7.500-9.500V6zM8.500 12l2.500 2.500 4.500-5"/>'};
const ic=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const MODE={ask:{n:'提問',h:'#7d5fd2',d:'拆到事實，再問對問題'},est:{n:'估算',h:'#814e00',d:'看出 AI 的數字離不離譜'},cat:{n:'抓錯',h:'#ab3f91',d:'擋下 AI 的錯'},jud:{n:'判斷',h:'#0077ad',d:'決定信它幾成'}};
const EL={g:'目標',b:'背景',c:'限制',v:'我的看法',s:'夠用標準',t:'驗證方式'};
/* ── 紀錄：只增不改，合併取聯集 ── */
const DK='ai-train-v1',LISTS=['j','q','e','c'],LIST={jud:'j',ask:'q',est:'e',cat:'c'};
const norm=d=>{const o={v:1};for(const k of LISTS)o[k]=Array.isArray(d?.[k])?d[k].filter(x=>x&&x.id&&x.k&&x.t):[];return o};
const load=()=>{try{return norm(JSON.parse(ls(DK)))}catch{return norm()}};
let D=load();
const union=(a,b)=>{const o={v:1};for(const k of LISTS){const m=new Map([...a[k],...b[k]].map(x=>[x.id,x]));o[k]=[...m.values()].sort((x,y)=>x.t-y.t)}return o};
const save=()=>{D=union(D,load());ls(DK,JSON.stringify(D))};
const add=(m,o)=>{D[LIST[m]].push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),t:Date.now(),...o});save()};
/* ── 同步：儀表板設好金鑰後自動啟用 ── */
const REPO='https://api.github.com/repos/r0975773653/ai-data',API=REPO+'/contents/train.bin';let sync=ls('ai-dash-key')&&ls('ai-dash-pw')?'wait':'off',chain=Promise.resolve(),memo;
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)},unb=s=>Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0));
const keyFor=async salt=>{const id=b64(salt)+ls('ai-dash-pw');if(memo?.id!==id){const b=await crypto.subtle.importKey('raw',new TextEncoder().encode(ls('ai-dash-pw')),'PBKDF2',false,['deriveKey']);memo={id,salt,k:await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:310000,hash:'SHA-256'},b,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}}return memo.k};
const bytes=t=>{const u=unb(t||''),x=u.every(b=>b<128)?new TextDecoder().decode(u):'';return /^[A-Za-z0-9+/=\s]+$/.test(x)?unb(x):u};
const call=(o={},url=API)=>fetch(url,{cache:'no-store',...o,headers:{Authorization:'Bearer '+ls('ai-dash-key'),Accept:'application/vnd.github+json'}});
const push=()=>{if(sync==='off')return;chain=chain.then(async()=>{for(let n=0;n<4;n++){
  const r=await call();let sha,far=norm();if(r.ok){const j=await r.json();let c=j.content;if(unb(c).length!==j.size){const b=await call({},REPO+'/git/blobs/'+j.sha);if(!b.ok)throw b.status;c=(await b.json()).content}const u=bytes(c);sha=j.sha;far=norm(JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(16,28)},await keyFor(u.slice(0,16)),u.slice(28)))))}else if(r.status!==404)throw r.status;
  save();const all=union(D,far),cnt=o=>LISTS.reduce((s,k)=>s+o[k].length,0);D=all;ls(DK,JSON.stringify(D));if(cnt(all)===cnt(far))break;
  const salt=memo?.salt||crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyFor(salt),new TextEncoder().encode(JSON.stringify(all)))),u=new Uint8Array(28+c.length);u.set(salt);u.set(iv,16);u.set(c,28);
  const w=await call({method:'PUT',body:JSON.stringify({message:'更新訓練紀錄',content:btoa(b64(u)),...(sha?{sha}:{})})});if(w.ok)break;if(![409,422].includes(w.status)||n===3)throw w.status}
 sync='ok'}).catch(()=>{sync='err'}).then(()=>{if($('.loop'))home(1)})};
/* ── 聲音與波 ── */
let snd=ls('ai-train-snd')==='1',AC;
const beep=(...f)=>{if(!snd)return;try{AC??=new(window.AudioContext||window.webkitAudioContext)();AC.resume();f.forEach((q,i)=>{const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+i*.09;o.type='triangle';o.frequency.value=q;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.13,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+.25)})}catch{}};
const FX=$('#fx'),X=FX.getContext('2d');let ws=[],raf=0;const G0=26;
const wave=(x,y,col,reach=1)=>{if(calm)return;const d=Math.min(2,devicePixelRatio||1);FX.width=innerWidth*d;FX.height=innerHeight*d;X.setTransform(d,0,0,d,0,0);ws.push({x,y,col,t:performance.now(),R:Math.hypot(innerWidth,innerHeight)*reach});if(!raf)raf=requestAnimationFrame(tick)};
const tick=now=>{X.clearRect(0,0,innerWidth,innerHeight);ws=ws.filter(w=>now-w.t<1150);for(const w of ws){const p=clamp((now-w.t)/1150,0,1),r=w.R*(1-(1-p)**2.2),B=70+w.R*.1;X.fillStyle=w.col;for(let i=G0/2;i<innerWidth;i+=G0)for(let j=G0/2;j<innerHeight;j+=G0){const d=Math.hypot(i-w.x,j-w.y),k=1-Math.abs(d-r)/B;if(k<=0)continue;X.globalAlpha=k*k*(1-p)*.95;X.beginPath();X.arc(i,j,.8+k*2.6,0,7);X.fill()}}X.globalAlpha=1;raf=ws.length?requestAnimationFrame(tick):0};
/* ── 主視覺：核心是人，外圈點雲是 AI。亮點比例 = 該能力的分數，沒成績就不亮 ── */
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),QUAD=['est','cat','jud','ask'];
const PTS=Array.from({length:760},(_,i)=>{const y=1-2*(i+.5)/760,r=Math.sqrt(1-y*y),a=i*2.399963;return[Math.cos(a)*r,y,Math.sin(a)*r,(i*.754877666)%1]});
const orb=(cv,lv,{core=.17,hue}={})=>{const c=cv.getContext('2d'),W=cv.clientWidth,d=Math.min(2,devicePixelRatio||1);cv.width=cv.height=W*d;c.scale(d,d);const C=W/2,R=W*.385,cols=QUAD.map(m=>rgb(hue||MODE[m].h)),glow=cols.map(k=>{const g=document.createElement('canvas');g.width=g.height=48;const x=g.getContext('2d'),q=x.createRadialGradient(24,24,0,24,24,24);q.addColorStop(0,`rgba(${k},.75)`);q.addColorStop(.3,`rgba(${k},.24)`);q.addColorStop(1,`rgba(${k},0)`);x.fillStyle=q;x.fillRect(0,0,48,48);return g}),L=QUAD.map(m=>lv[m]==null?0:lv[m]/100),t0=performance.now();
 const draw=now=>{if(!cv.isConnected)return;const t=calm?6:(now-t0)/1000,grow=calm?1:1-(1-clamp(t/1.8,0,1))**3;c.clearRect(0,0,W,W);
  const pulse=calm?2:(t%3.4)/2.2,pr=core*W+pulse*(R-core*W+30),ry=t*.16,sy=Math.sin(ry),cy=Math.cos(ry);
  if(pulse<1.05){c.strokeStyle=`rgba(13,111,174,${.3*(1-pulse/1.05)})`;c.lineWidth=1;c.beginPath();c.arc(C,C,pr,0,7);c.stroke()}
  for(const[a,y,z,h]of PTS){const x=a*cy+z*sy,q=z*cy-a*sy,y2=y*.95-q*.3,z2=q*.95+y*.3,px=C+x*R,py=C+y2*R,rr=Math.hypot(x,y2)*R;if(rr<core*W+5)continue;
   const ang=(Math.atan2(y2,x)/1.5708+4.5)%4,i=Math.floor(ang)%4,dep=(z2+1)/2,hit=calm?0:Math.max(0,1-Math.abs(rr-pr)/22)*(pulse<1.05?1:0);
   const on=clamp((L[i]*grow-h)*9,0,1),k=cols[i],mix=on,al=(.1+.3*dep)*(1-on)+on*(.42+.58*dep)+hit*.32,s=(.55+.75*dep)*(1+on*.75+hit*.5);
   c.globalAlpha=Math.min(1,al);c.fillStyle=`rgb(${k.map(v=>Math.round(v*mix+(120+v*.3)*(1-mix))).join()})`;c.beginPath();c.arc(px,py,s,0,7);c.fill();
   if(on>.5&&dep>.45){const e=s*7;c.globalAlpha=.7*on*dep;c.drawImage(glow[i],px-e,py-e,e*2,e*2)}}
  c.globalAlpha=1;if(!calm)requestAnimationFrame(draw)};requestAnimationFrame(draw)};
const count=(el,to,from=0)=>{const f=v=>el.textContent=v<0?'−'+Math.abs(v):v;if(calm)return f(to);const t0=performance.now(),go=t=>{const p=clamp((t-t0)/650,0,1);f(Math.round(from+(to-from)*(1-(1-p)**3)));if(p<1&&el.isConnected)requestAnimationFrame(go)};requestAnimationFrame(go)};
/* ── 數字 ── */
const sg=n=>n>0?'+'+n:n<0?'−'+-n:'0';
const fmt=(n,u='')=>{const p=(v,s)=>(+v.toPrecision(v>=1000?4:v>=100?3:2)).toLocaleString('en')+s;return(n>=1e8?p(n/1e8,' 億'):n>=1e4?p(n/1e4,' 萬'):n>=100?p(n,''):n>=10?String(Math.round(n)):n>=1||!n?String(+n.toFixed(1)):String(+n.toPrecision(1)))+(u==='%'?'%':u?' '+u:'')};
/* 判斷用二次計分：老實報出把握時，期望分數最高 */
const jp=(p,ok)=>{const q=(ok?p:100-p)/100;return Math.round(100*(1-4*(1-q)**2))};
/* 估算用八成區間計分：越窄越高分，漏掉真值要扣 */
const ep=(a,b,x)=>Math.round(100*clamp(1-(b-a)-10*(x<a?a-x:x>b?x-b:0),-1,1));
/* ── 會變數字的判斷題 ── */
const pick=a=>a[R(a.length)];
const GEN=[
()=>{const a=pick([10,20,30,40,50,60]),b=a+pick([5,10,15,20,40,50]),r=(100-a)*(100+b)/100;if(Math.abs(r-100)<1.5)return;return{id:`g-re-${a}-${b}`,q:`一檔股票先跌 ${a}%，再漲 ${b}%。和一開始相比是？`,a:'賺錢',b:'賠錢',x:r>100?0:1,w:`剩下原本的 ${+r.toFixed(1)}%。跌 ${a}% 需要漲 ${+(a/(100-a)*100).toFixed(1)}% 才回本。`,calc:`${(100-a)/100} × ${(100+b)/100} = ${+(r/100).toFixed(3)}`}},
()=>{const p=pick([90,95,98,99]),n=pick([5,10,20,30,50]),r=(p/100)**n*100;if(Math.abs(r-50)<6)return;return{id:`g-ch-${p}-${n}`,q:`AI 每一步的正確率是 ${p}%，各步獨立。連做 ${n} 步全部正確的機率超過一半？`,a:'是',b:'否',x:r>50?0:1,w:`約 ${r.toFixed(1)}%。步驟越多，越需要中途檢查點。`,pc:r,calc:`${p/100} 的 ${n} 次方`}},
()=>{const w=pick([25,30,35,40,45,55,60,65,70]),r=pick([.5,.8,1.5,2,2.5,3]),e=w/100*r-(1-w/100);if(Math.abs(e)<.05)return;return{id:`g-ev-${w}-${r}`,q:`一套策略勝率 ${w}%，贏時賺 ${r} 元，輸時賠 1 元。長期每筆的期望值是？`,a:'正的',b:'負的',x:e>0?0:1,w:`每筆約 ${e>0?'賺':'賠'} ${Math.abs(e).toFixed(2)} 元。勝率要和賺賠比一起看。`,calc:`${w}% × ${r} − ${100-w}% × 1 = ${e.toFixed(2)}`}},
()=>{const b=pick([1,2,5,10,20]),s=pick([80,90,95]),f=pick([2,5,10,20]),r=b*s/(b*s+(100-b)*f)*100;if(Math.abs(r-50)<6)return;return{id:`g-ba-${b}-${s}-${f}`,q:`${b}% 的公司財報有造假。偵測工具能抓到 ${s}% 的造假，也會誤判 ${f}% 的正常公司。被標記的公司，真的造假的機率超過一半？`,a:'是',b:'否',x:r>50?0:1,w:`約 ${r.toFixed(0)}%。先看造假本來有多罕見，再看工具有多準。`,pc:r,calc:`${b}×${s} ÷（${b}×${s} + ${100-b}×${f}），數字為假設`}}];
const gen=()=>{for(;;){const g=pick(GEN)();if(g)return{c:'機率',...g}}};
/* ── 出題：沒做過的優先，再來是最久沒做的 ── */
const SET={jud:JUDGE,est:EST,cat:CATCH,ask:ASK};
const draw=(m,n)=>{const last={};for(const r of D[LIST[m]])last[r.k]=r.t;const a=shuf(SET[m]).sort((x,y)=>(last[x.id]||0)-(last[y.id]||0));
 if(m==='ask'){const f=a.filter(x=>x.l),o=a.filter(x=>!x.l),k=Math.floor(n/4);return[...f.slice(0,n-k),...o.slice(0,k)]}
 if(m!=='jud')return a.slice(0,n);const g=Math.max(Math.floor(n/3),n-a.filter(x=>!last[x.id]).length),o=a.slice(0,Math.max(0,n-g)),used=new Set;while(o.length<n){const q=gen();if(!used.has(q.id)){used.add(q.id);o.push(q)}}return shuf(o)};
const flip=q=>q.a==='是'||Math.random()<.5?q:{...q,a:q.b,b:q.a,x:1-q.x};
/* ── 統計 ── */
const firsts=l=>{const s=new Set;return l.filter(r=>!s.has(r.k)&&s.add(r.k))}; // 重做的題已知答案，不列入準度
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
const calib=()=>{const f=firsts(D.j),n=f.length;if(!n)return{n};const p=avg(f.map(r=>r.p)),o=avg(f.map(r=>r.ok))*100;return{n,p,o,gap:p-o,bins:[[50,60],[60,70],[70,80],[80,90],[90,100]].map(([a,b])=>{const z=f.filter(r=>r.p>=a&&r.p<b);return z.length?{p:avg(z.map(r=>r.p)),o:avg(z.map(r=>r.ok))*100,n:z.length}:null}).filter(Boolean)}};
const level=m=>{const l=D[LIST[m]].slice(-10);return l.length?clamp(avg(l.map(r=>m==='jud'?jp(r.p,r.ok):r.s)),0,100):null};
const days=()=>{const f=t=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()},s=new Set(LISTS.flatMap(k=>D[k].map(r=>f(r.t))));let d=new Date(f(Date.now())),n=0;if(!s.has(d.getTime()))d.setDate(d.getDate()-1);while(s.has(d.getTime())){n++;d.setDate(d.getDate()-1)}return n};
/* ── 首頁 ── */
const NEED=30;
const calSvg=c=>{const x=p=>44+(p-50)*5.200,y=o=>184-o*1.600;return`<svg class="cal" viewBox="0 0 330 222" role="img" aria-label="把握與實際答對率的對照圖"><path d="M44 24V184H304" fill="none" stroke="#e2eaf3" stroke-width="1.500"/><path d="M${x(50)} ${y(50)}L${x(100)} ${y(100)}L${x(100)} ${y(0)}H44Z" fill="#c23d3d" opacity=".07"/><path d="M${x(50)} ${y(50)}L${x(100)} ${y(100)}" stroke="#0077ad" stroke-width="2" stroke-dasharray="3 6" stroke-linecap="round"/><text x="${x(97)}" y="${y(18)}" text-anchor="end">過度自信</text><text x="${x(52)}" y="${y(92)}">太保守</text>${[50,70,90].map(p=>`<text x="${x(p)}" y="204" text-anchor="middle">${p}%</text>`).join('')}<text x="304" y="220" text-anchor="end">你說的把握</text>${[0,50,100].map(o=>`<text x="36" y="${y(o)+4}" text-anchor="end">${o}</text>`).join('')}<text x="0" y="13">實際答對 %</text>${(c.bins||[]).map(b=>`<circle cx="${x(b.p)}" cy="${y(b.o)}" r="${clamp(4+Math.sqrt(b.n)*1.700,5,14)}" fill="#0077ad" fill-opacity="${c.n<NEED?.4:.9}" stroke="#fcfdff" stroke-width="2"><title>說 ${b.p.toFixed(0)}%，實際 ${b.o.toFixed(0)}%（${b.n} 題）</title></circle>`).join('')}</svg>`};
const home=quiet=>{setH('#0077ad');const c=calib(),pos={ask:[50,11.5],est:[88.5,50],cat:[50,88.5],jud:[11.5,50]};
 const total=LISTS.reduce((s,k)=>s+D[k].length,0),E=firsts(D.e);
 const head=c.n<NEED?[`再判斷 ${NEED-c.n} 題，看出你的準度`,'點落在虛線上，代表說七成就真的對七成。']:Math.abs(c.gap)<5?['把握和實際差不多',`平均把握 ${c.p.toFixed(0)}%，實際答對 ${c.o.toFixed(0)}%。`]:c.gap>0?[`你過度自信 ${c.gap.toFixed(0)} 個百分點`,`平均把握 ${c.p.toFixed(0)}%，實際只對 ${c.o.toFixed(0)}%。下次先降一成。`]:[`你太保守 ${(-c.gap).toFixed(0)} 個百分點`,`平均把握 ${c.p.toFixed(0)}%，實際答對 ${c.o.toFixed(0)}%。可以更相信自己。`];
 const y=scrollY,lv=Object.fromEntries(Object.keys(MODE).map(m=>[m,level(m)])),un=Object.keys(MODE).filter(m=>lv[m]==null),nx=!total?null:un[0]||Object.keys(MODE).sort((a,b)=>lv[a]-lv[b])[0];
 M.className='hm';M.innerHTML=`<div class="top"><h1>元能力訓練器</h1><button class="icb" id="sn" aria-label="音效" aria-pressed="${snd}">${ic(snd?'snd':'mute')}</button></div>
<div class="wide"><div><h2 class="hero">人越強，AI 放得越大</h2>
<div class="loop"><canvas aria-hidden="true"></canvas>
${Object.entries(pos).map(([m,[a,b]])=>`<button class="nd" data-m="${m}" style="--h:${MODE[m].h};left:${a}%;top:${b}%" aria-label="只練${MODE[m].n}"><i>${ic(m)}<b>${MODE[m].n}</b></i></button>`).join('')}
<button class="go" id="go">${ic('play')}來一局<small>約 3 分鐘</small></button></div>
<p class="lead">${total?'練得越好，外圈的 AI 亮得越多。':'四種能力各練一點，外圈的 AI 就會亮起來。'}</p></div>
<div><div class="card"><h2>${total?`下一步：練${MODE[nx].n}`:'駕馭 AI 的四種能力'}</h2><div class="ab4">${Object.keys(MODE).map(m=>`<button data-m="${m}" style="--k:${MODE[m].h}">${ic(m)}<div><b>${MODE[m].n}</b><span>${MODE[m].d}</span></div>${m===nx?'<em class="nx" style="font-style:normal">開始</em>':lv[m]==null?'<b class="num"></b>':`<b class="num">${Math.round(lv[m])}</b>`}${lv[m]==null?'':`<i style="--w:${lv[m]}%"></i>`}</button>`).join('')}</div></div>
${total?`<div class="card"><h2>${head[0]}</h2><p>${c.n<NEED?'滿 30 題，就知道你是過度自信還是太保守。':head[1]}</p>${c.n<NEED?`<div class="pg" style="--w:${c.n/NEED*100}%"></div>`:calSvg(c)}</div>
<div class="st"><div><b>${total}</b><span>題</span></div><div><b>${days()}</b><span>天連續</span></div><div><b>${E.length?Math.round(avg(E.map(r=>r.hit))*100)+'%':'—'}</b><span>估算命中</span></div></div>`:''}
<details><summary>怎麼算分</summary><p><b>判斷</b>：把握越高，答對加越多、答錯扣更多。照實說，長期分數最高。</p><p><b>估算</b>：範圍越窄越高分，沒包到答案就扣分。目標是十次包到八次。</p><p><b>抓錯</b>：第一次就對得 100，第二次 50。有些回答完全正確。</p><p><b>提問</b>：以第一性原理為主，先分出事實和假設，再從事實重新問；也會練找出提問的缺口。參考解由 Claude 撰寫，可以不同意。</p><p>能力分數和外圈亮點，是最近十題的平均分，不是 AI 效益的實測。重做的題不列入準度。分數進步不等於真實決策進步，這裡只是練習。</p></details>
<p class="foot">${sync==='ok'?'已加密同步到你的私人儲存庫':sync==='err'?'這次沒同步成功，成績仍存在這台裝置':sync==='wait'?'同步中…':'成績只存在這台裝置，清除瀏覽資料會消失'}${self===top?'<br><a href="../" style="display:inline-block;padding:10px">AI 能力儀表板</a>':''}</p></div></div>`;
 if(!quiet)scrollTo(0,0);else scrollTo(0,y);
 orb($('.loop canvas'),lv);
 $('#sn').onclick=()=>{snd=!snd;ls('ai-train-snd',snd?'1':'0');beep(660,880);home(1)};
 $('#go').onclick=()=>{const j=draw('jud',2),e=draw('est',2);start([['est',e[0]],['jud',j[0]],['cat',draw('cat',1)[0]],['est',e[1]],['jud',j[1]],['ask',draw('ask',1)[0]]],null)};
 $$('.nd,.ab4 button').forEach(b=>b.onclick=()=>{const m=b.dataset.m;start(draw(m,{jud:8,est:6,cat:4,ask:4}[m]).map(q=>[m,q]),m)})};
const setH=h=>document.body.style.setProperty('--h',h);
/* ── 一局 ── */
let G;
const start=(qs,only)=>{G={qs,only,i:0,sc:0,cb:0,log:[]};beep(440,660);step()};
const step=()=>{if(G.i>=G.qs.length)return finish();const[m,q]=G.qs[G.i];setH(MODE[m].h);M.className='play';
 M.innerHTML=`<div class="bar"><button class="icb" id="cl" aria-label="離開這一局">${ic('x')}</button><div class="seg" role="img" aria-label="第 ${G.i+1} 題，共 ${G.qs.length} 題">${G.qs.map(([k],i)=>`<i style="--k:${MODE[k].h}" class="${i<G.i?(G.log[i].ok1?'on':'bad'):i===G.i?'now':''}"></i>`).join('')}</div><div class="pts" id="pt">${G.cb>1?'連對 '+G.cb:''}</div></div>
<div class="in" id="bd" style="flex:1;display:flex;flex-direction:column"><div class="mode">${ic(m)}${MODE[m].n}<span>${MODE[m].d}</span></div></div>`;
 $('#cl').onclick=()=>{push();home()};scrollTo(0,0);PLAY[m](q,$('#bd'))};
/* 揭曉：good 決定顏色，html 是說明 */
const src=q=>q.calc?`<span class="src">算式：${q.calc}</span>`:q.s?`<span class="src">出處：<a href="${S[q.s][1]}" target="_blank" rel="noopener">${S[q.s][0]}</a></span>`:'';
const vis=q=>q.bars?(()=>{const mx=Math.max(...q.bars.map(b=>b[1]));return`<div class="bars">${q.bars.map(([n,v,u])=>`<div class="${u.includes('慢')?'sl':''}"><span>${n}</span><b class="num">${v.toLocaleString('en')}${u}</b><i style="--w:${v/mx*100}%"></i></div>`).join('')}</div>`})():q.pc!=null?`<div class="dots" role="img" aria-label="${q.pc.toFixed(0)}%">${Array.from({length:100},(_,i)=>`<i ${i<Math.round(q.pc)?'class="on"':''} style="--i:${i}"></i>`).join('')}</div>`:'';
const reveal=(m,q,s,good,title,body,ans)=>{good=!!good;G.sc+=s;G.cb=good?G.cb+1:0;G.log.push({m,q:q.q||q.n,s,w:q.w,ans,ok1:good});$('#pt').textContent=G.cb>1?'連對 '+G.cb:'';$('.seg').children[G.i].className=good?'on':'bad';
 const d=document.createElement('div');d.className='sheet';d.style.setProperty('--t',good?'var(--g)':'var(--r)');d.innerHTML=`<div class="rev" role="status"><div class="hd"><span>${ic(good?'ok':'x')}${title}</span><b class="num">${sg(s)}</b></div>${body}</div><div class="bt"><button class="big" id="nx">${G.i+1<G.qs.length?'下一題':'看結果'}</button></div>`;
 $('.end')?.remove();$('#bd').after(d);const H=d.offsetHeight,top=innerHeight-H;if(getComputedStyle(d).position==='fixed')M.style.paddingBottom=H+16+'px';
 const at=$('#bd .ok')||$('.ab')||$('.rng');if(at){const b=at.getBoundingClientRect().bottom;if(b>top-14)scrollBy({top:b-top+14,behavior:calm?'auto':'smooth'})}
 good?(beep(660,880,1175),wave(innerWidth/2,top,MODE[m].h,clamp(s/100,.35,1))):(beep(300,220),wave(innerWidth/2,top,'#c23d3d',.16));
 $('#nx').onclick=()=>{$('#nx').disabled=true;G.i++;$('#bd').classList.add('out');setTimeout(()=>{M.style.paddingBottom='';step()},calm?0:150)};$('#nx').focus({preventScroll:true})};
const PLAY={
jud(q0,B){const q=flip(q0);let v=0,done=false;const pt=(a,r)=>[180+Math.sin(a)*r,178-Math.cos(a)*r],A=1.36,TK=Array.from({length:61},(_,i)=>i-30);
 B.insertAdjacentHTML('beforeend',`<h2 class="q">${q.q}</h2><div class="mid"><svg class="dial idle" viewBox="0 0 360 206" tabindex="0" role="slider" aria-label="把握程度，左邊是${q.a}，右邊是${q.b}" aria-valuemin="-99" aria-valuemax="99" aria-valuenow="0">${TK.map(i=>{const a=i/30*A,[x,y]=pt(a,104),[z,w]=pt(a,114+Math.abs(i)*1.45);return`<path class="tc" data-i="${i}" d="M${x} ${y}L${z} ${w}" stroke="#141d2a" stroke-opacity=".2" stroke-width="2.600" stroke-linecap="round"/>`}).join("")}<g id="nl"><path d="M178.500 172L180 88L181.500 172Z" fill="#141d2a" stroke="#141d2a" stroke-width="1.500" stroke-linejoin="round"/></g><circle cx="180" cy="178" r="22" fill="var(--h)" opacity=".16"/><circle cx="180" cy="178" r="10" fill="#141d2a"/></svg>
<div class="rv" id="rv" aria-live="off">往你相信的那邊拉</div><div class="ab"><button data-s="-1">${q.a}</button><button data-s="1">${q.b}</button></div><div class="stake" id="sk"><span class="hint">拉越遠，代表越有把握</span></div></div><div class="end"><button class="big" id="ok" disabled>確定</button></div>`);
 const dl=$('.dial'),bt=$$('.ab button'),tc=$$('.tc'),P=()=>Math.round(50+Math.abs(v)*49);
 const set=n=>{if(done)return;dl.classList.remove('idle');v=clamp(n,-1,1);if(Math.abs(v)<.02)v=v<0?-.02:.02;const a=v*A,p=P();$('#nl').setAttribute('transform',`rotate(${a*57.2958} 180 178)`);tc.forEach(e=>{const i=+e.dataset.i,on=i*v>=0&&Math.abs(i)<=Math.abs(v)*30+.5;e.setAttribute('stroke',on?'var(--h)':'#141d2a');e.setAttribute('stroke-opacity',on?1:.2)});$('#rv').textContent=`${p}% 把握`;bt.forEach(b=>b.classList.toggle('on',+b.dataset.s===Math.sign(v)));$('#sk').innerHTML=`<span>答對 <b class="up">${sg(jp(p,1))}</b></span><span>答錯 <b class="dn">${sg(jp(p,0))}</b></span>`;$('#ok').disabled=false;dl.setAttribute('aria-valuenow',Math.round(v*99));dl.setAttribute('aria-valuetext',`${v<0?q.a:q.b}，${p}% 把握`)};
 const mv=e=>{const r=dl.getBoundingClientRect(),k=360/r.width;set(Math.atan2((e.clientX-r.left)*k-180,Math.max(12,178-(e.clientY-r.top)*k))/A)};
 dl.onpointerdown=e=>{if(done)return;dl.setPointerCapture(e.pointerId);mv(e)};dl.onpointermove=e=>{if(dl.hasPointerCapture(e.pointerId))mv(e)};
 dl.onkeydown=e=>{const d={ArrowLeft:-.05,ArrowDown:-.05,ArrowRight:.05,ArrowUp:.05}[e.key];if(d){e.preventDefault();set(v+d)}else if(e.key==='Enter'&&!$('#ok').disabled){e.preventDefault();$('#ok').click()}};if(matchMedia('(hover:hover)').matches)dl.focus({preventScroll:true});
 bt.forEach(b=>b.onclick=()=>{const s=+b.dataset.s;set(Math.sign(v)===s?s*Math.min(1,Math.abs(v)+.2):s*.4)});
 $('#ok').onclick=()=>{if(done)return;done=true;const pk=v<0?0:1,ok=pk===q.x?1:0,p=P(),s=jp(p,ok);add('jud',{k:q.id,c:q.c,p,ok});bt.forEach((b,i)=>{b.disabled=true;b.classList.remove('on');b.style.color='inherit';b.classList.add(i===q.x?'ok':i===pk?'no':'z')});if(!ok)dl.classList.add('shake');$('#sk').remove();dl.style.cursor='default';dl.style.maxWidth='168px';$('#rv').remove();$('.mid').style.cssText='flex:none;padding:14px 0 0';
  reveal('jud',q,s,ok,ok?'答對了':`答錯，正解：${[q.a,q.b][q.x]}`,`<p>${q.w}</p>${vis(q)}${src(q)}`,`正解：${[q.a,q.b][q.x]}。你選「${[q.a,q.b][pk]}」，${p}% 把握。`);G.log.at(-1).p=p;G.log.at(-1).ok=ok}},
est(q,B){const f=x=>q.log?Math.log(x/q.lo)/Math.log(q.hi/q.lo):(x-q.lo)/(q.hi-q.lo),inv=y=>q.log?q.lo*(q.hi/q.lo)**y:q.lo+y*(q.hi-q.lo);let a=.2,b=.8,done=false,drag=null;
 const tk=q.log?(()=>{const o=[];for(let e=Math.ceil(Math.log10(q.lo)-1e-9);10**e<=q.hi*1.001;e++)o.push(10**e);const s=Math.ceil(o.length/5);return o.filter((_,i)=>i%s===0)})():[0,.25,.5,.75,1].map(inv);
 B.insertAdjacentHTML('beforeend',`<h2 class="q">${q.q}</h2><div class="mid"><div class="rv" id="rv"></div><div class="rng"><svg class="trk" viewBox="0 0 100 112" preserveAspectRatio="none" aria-hidden="true"><path id="t0" stroke="#141d2a" stroke-opacity=".2"/><path id="t1" stroke="var(--h)"/></svg><button class="th" role="slider" aria-label="下限"></button><button class="th" role="slider" aria-label="上限"></button>${tk.map(t=>`<span class="tk" style="left:${f(t)*100}%">${fmt(t,q.u==='%'?'%':'')}</span>`).join('')}</div><p class="hint" id="hn">拉出你有八成把握的範圍，越窄越高分</p></div><div class="end"><button class="big" id="ok">鎖定範圍</button></div>`);
 const rg=$('.rng'),th=$$('.th'),dr=()=>{th[0].style.left=a*100+'%';th[1].style.left=b*100+'%';{const o=['',''],pk=clamp(13/(b-a),13,50);for(let i=0;i<=60;i++){const y=i/60,on=y>=a&&y<=b,h=on?6+(pk-6)*Math.sin((y-a)/(b-a)*Math.PI):6;o[+on]+=`M${y*100} ${56-h}V${56+h}`}$('#t0').setAttribute('d',o[0]);$('#t1').setAttribute('d',o[1])}$('#rv').textContent=`${fmt(inv(a))} 到 ${fmt(inv(b),q.u)}`;[a,b].forEach((y,i)=>{th[i].setAttribute('aria-valuenow',Math.round(y*100));th[i].setAttribute('aria-valuetext',fmt(inv(y),q.u))})};dr();
 const put=(i,y)=>{if(done)return;if(i)b=clamp(y,a+.02,1);else a=clamp(y,0,b-.02);dr()},at=e=>{const r=rg.getBoundingClientRect();return clamp((e.clientX-r.left)/r.width,0,1)};
 rg.onpointerdown=e=>{if(done)return;const y=at(e);drag=Math.abs(y-a)<Math.abs(y-b)?0:1;rg.setPointerCapture(e.pointerId);put(drag,y)};rg.onpointermove=e=>{if(drag!=null)put(drag,at(e))};rg.onpointerup=rg.onpointercancel=()=>drag=null;
 th.forEach((t,i)=>t.onkeydown=e=>{const d={ArrowLeft:-.02,ArrowDown:-.02,ArrowRight:.02,ArrowUp:.02}[e.key];if(d){e.preventDefault();put(i,(i?b:a)+d)}});
 $('#ok').onclick=()=>{if(done)return;done=true;const x=f(q.x),hit=x>=a-1e-9&&x<=b+1e-9?1:0,s=ep(a,b,x);add('est',{k:q.id,s,hit,w:+(b-a).toFixed(3)});rg.insertAdjacentHTML('beforeend',`<div class="tru" style="left:${x*100}%;--t:${hit?'var(--g)':'var(--r)'};--sh:${x<.2?'-20%':x>.8?'-80%':'-50%'}"><b>${fmt(q.x,q.u)}</b></div>`);th.forEach(t=>t.disabled=true);$('#hn').remove();$('.mid').style.cssText='flex:none;padding:14px 0 0';rg.style.height='168px';if(!hit)rg.classList.add('shake');
  reveal('est',q,s,hit,hit?(b-a<.35?'又準又窄':'包到了，還能再窄'):x<a?'高估了':'低估了',`<p>${q.w}</p>${src(q)}`,`你估 ${fmt(inv(a))} 到 ${fmt(inv(b),q.u)}。`)}},
cat(q,B){let tr=0,done=false;$('.mode').insertAdjacentHTML('beforeend','<div class="lives" role="img" aria-label="兩次機會"><i></i><i></i></div>');
 B.insertAdjacentHTML('beforeend',`<div class="ask">${q.q}</div><div class="ai scan" role="group" aria-label="模擬的 AI 回答">${q.l.map((t,i)=>`<button class="sn" data-i="${i}">${t}</button>`).join('')}</div><button class="sn lk" data-i="-1">整段都沒有錯</button><p class="hint" style="margin-top:12px">模擬的 AI 回答，點出錯的那一句</p>`);
 $$('.sn').forEach(b=>b.onclick=()=>{if(done||b.classList.contains('no'))return;const ok=+b.dataset.i===q.x;tr++;if(!ok){b.classList.add('no','shake');$$('.lives i')[2-tr].classList.add('x');if(tr<2){beep(300);return}}
  done=true;const s=ok?(tr===1?100:50):0;add('cat',{k:q.id,s,n:tr,ok:ok?1:0});$('.ai').classList.remove('scan');$$('.sn').forEach(e=>{e.disabled=true;if(+e.dataset.i===q.x)e.classList.add('ok');else if(!e.classList.contains('no'))e.classList.add('dim')});if(q.x>=0)$('.lk').remove();$('.hint')?.remove();
  reveal('cat',q,s,ok,q.x<0?(ok?'確實沒有錯':'其實沒有錯'):ok?`抓到：${q.t}`:`漏掉：${q.t}`,`<p>${q.w}</p>${src(q)}`,q.x<0?'整段正確。':`錯在「${q.l[q.x]}」`)})},
fp(q,B){let s1=0;const ln=shuf(q.l.map((t,i)=>[t,i]));$('.mode span').textContent='第一步：找出假設';
 B.insertAdjacentHTML('beforeend',`<div class="ask">「${q.q}」</div><h2 class="q">哪一句只是假設，不是事實？</h2><div class="mid" style="justify-content:flex-start">${ln.map(([t,i])=>`<button class="op" data-i="${i}">${t}</button>`).join('')}</div>`);
 $$('.op').forEach(b=>b.onclick=()=>{const ok=+b.dataset.i===q.x;s1=ok?50:0;ok?(beep(660,880),wave(innerWidth/2,innerHeight*.5,'#7d5fd2',.6)):beep(300);
  $$('.op').forEach(e=>{e.disabled=true;e.classList.add(+e.dataset.i===q.x?'ok':e===b?'no':'dim')});$('.q').textContent=ok?'對，這句沒有根據':'綠色那句才是假設';
  B.insertAdjacentHTML('beforeend','<div class="end"><button class="big" id="ok">拿掉它，重新問</button></div>');$('#ok').onclick=two;$('#ok').focus({preventScroll:true})});
 const two=()=>{const op=shuf(q.o.map((t,i)=>[t,i]));$('.mode span').textContent='第二步：從事實重新問';$$('.q,.mid,.end',B).forEach(e=>e.remove());
  B.insertAdjacentHTML('beforeend',`<h2 class="q">只剩事實，該問哪一句？</h2><div class="mid" style="justify-content:flex-start">${op.map(([t,i])=>`<button class="op" data-i="${i}">${t}</button>`).join('')}</div>`);scrollTo(0,0);
  $$('.op').forEach(b=>b.onclick=()=>{const ok=b.dataset.i==='0',s=s1+(ok?50:0),gd=s===100;$$('.op').forEach(e=>{e.disabled=true;e.classList.add(e.dataset.i==='0'?'ok':e===b?'no':'dim')});$('.mid').style.flex='none';add('ask',{k:q.id,s,p1:s1?1:0,p2:ok?1:0});
   reveal('ask',{...q,q:q.n},s,gd,gd?'拆對了，也問對了':ok?'問對了，假設沒抓到':'這句還是從假設出發',`<p>${q.w}</p><span class="src">找假設 ${s1} 分，重新問 ${ok?50:0} 分。參考解由 Claude 撰寫。</span>`,`假設：「${q.l[q.x]}」。參考解：「${q.o[0]}」`)})}},
ask(q,B){if(q.l)return PLAY.fp(q,B);const pk=new Set,miss=q.add.map(x=>x[0]);let s1=0;
 B.insertAdjacentHTML('beforeend',`<h2 class="q">這個提問缺了哪兩項？</h2><div class="pr">${q.have.map(([k,t])=>`<span data-k="${k}">${t}</span>`).join('')}</div><div class="gr">${Object.entries(EL).map(([k,n])=>`<button class="el" data-k="${k}" aria-pressed="false">${ic(k)}${n}</button>`).join('')}</div><div class="end" style="margin-top:auto"><button class="big" id="ok" disabled>選兩項</button></div>`);
 $$('.el').forEach(b=>b.onclick=()=>{const k=b.dataset.k;pk.has(k)?pk.delete(k):pk.size<2&&pk.add(k);$$('.el').forEach(e=>e.setAttribute('aria-pressed',pk.has(e.dataset.k)));$('#ok').disabled=pk.size!==2;$('#ok').textContent=pk.size===2?'補上缺口':`再選 ${2-pk.size} 項`});
 $('#ok').onclick=()=>{const hit=miss.filter(k=>pk.has(k));s1=hit.length*25;const good=s1===50;good?(beep(660,880),wave(innerWidth/2,innerHeight*.5,'#7d5fd2',.6)):beep(300);
  $$('.el').forEach(b=>{b.disabled=true;const k=b.dataset.k;if(miss.includes(k)){b.classList.add('ok');b.insertAdjacentHTML('beforeend','<small>缺這項</small>')}else if(pk.has(k)){b.classList.add('no');b.insertAdjacentHTML('beforeend','<small>原本就有</small>')}});
  const col={g:'#006f9a',b:'#456fda',c:'#814e00',v:'#9547af',s:'#008341',t:'#aa4100'};$('.pr').innerHTML=[...q.have.map(x=>[...x,0]),...q.add.map(x=>[...x,1])].sort((a,b)=>'gbcvst'.indexOf(a[0])-'gbcvst'.indexOf(b[0])).map(([k,t,n])=>`<mark class="${n?'new':''}" style="--k:${col[k]}" title="${EL[k]}">${t}</mark>`).join(' ');
  $('.q').textContent=good?'兩個缺口都找到了':`找到 ${hit.length} 個，補上後是這樣`;const n=$('#ok');n.textContent='接著追問';n.onclick=two;scrollTo({top:0,behavior:calm?'auto':'smooth'})};
 const two=()=>{const op=shuf(q.o.map((t,i)=>[t,i]));$('.mode span').textContent='選最好的追問';$$('.q,.pr,.gr,.end',B).forEach(e=>e.remove());B.insertAdjacentHTML('beforeend',`<h2 class="q">${q.q}</h2><div class="mid" style="justify-content:flex-start">${op.map(([t,i])=>`<button class="op" data-i="${i}">${t}</button>`).join('')}</div>`);scrollTo(0,0);
  $$('.op').forEach(b=>b.onclick=()=>{const ok=b.dataset.i==='0',s=s1+(ok?50:0),gd=ok&&s>=75;$$('.op').forEach(e=>{e.disabled=true;e.classList.add(e.dataset.i==='0'?'ok':e===b?'no':'dim')});$('.mid').style.flex='none';add('ask',{k:q.id,s,miss:miss.filter(k=>!pk.has(k)),extra:[...pk].filter(k=>!miss.includes(k)),p2:ok?1:0});
   reveal('ask',{...q,q:q.n},s,gd,gd?'問到重點了':ok?'追問對了，缺口漏了':'參考解選另一句',`<p>${q.w}</p><span class="src">缺口 ${s1} 分，追問 ${ok?50:0} 分。參考解由 Claude 撰寫。</span>`,`缺口：${miss.map(k=>EL[k]).join('、')}。追問參考解：「${q.o[0]}」`)})}}
};
/* ── 結算 ── */
const finish=()=>{push();const L=G.log,only=G.only;setH(only?MODE[only].h:'#0077ad');const avgS=Math.round(G.sc/L.length),bad=L.filter(l=>l.m==='jud'&&!l.ok).sort((a,b)=>b.p-a.p)[0],low=[...L].sort((a,b)=>a.s-b.s)[0];
 const tip=bad&&bad.p>=80?`最貴的一題：${bad.p}% 把握，卻答錯。`:L.every(l=>l.ok1)?'全對，外圈整個亮起來了。':avgS>=70?'這一局很穩。':low.s<50?(only?'先回看分數最低的那題。':`最需要回看的是「${MODE[low.m].n}」。`):'整體不錯，還能更亮。';
 const lv={};for(const l of L)(lv[l.m]??=[]).push(l.ok1?100:0);for(const m in lv)lv[m]=clamp(avg(lv[m]),0,100);const top=Object.keys(lv).sort((a,b)=>lv[b]-lv[a])[0],why=only?`練${MODE[only].n}，是為了${MODE[only].d}。`:lv[top]>=50?`這局最亮的是${MODE[top].n}：${MODE[top].d}。`:'外圈越亮，代表你越能放大 AI。';
 M.className='play in fin';M.innerHTML=`<div class="top"><h1>${only?MODE[only].n:'綜合'}結果</h1><span class="num" style="color:var(--mut);font-size:15px">平均 ${sg(avgS).replace('+','')} 分</span></div><div class="sum"><canvas aria-hidden="true"></canvas><div><b class="num"><span id="tt">0</span><span style="font-size:.5em;opacity:.6"> / ${L.length}</span></b><small>答對題數</small></div></div><p class="tip">${tip}</p><p class="why">${why}</p><div>${L.map(l=>`<details class="li" style="--k:${MODE[l.m].h}"><summary>${ic(l.m)}<span>${l.q}</span><b class="${l.s>0?'up':'dn'}">${sg(l.s)}</b></summary><p><b>${l.ans}</b></p><p>${l.w}</p></details>`).join('')}</div><div class="end" style="margin-top:auto"><button class="big" id="ag">再來一局</button><button class="ghost" id="hm">回首頁</button></div>`;
 orb($('.sum canvas'),only?Object.fromEntries(QUAD.map(m=>[m,lv[only]])):lv,{core:.2,hue:only&&MODE[only].h});count($('#tt'),L.filter(l=>l.ok1).length);if(L.filter(l=>l.ok1).length/L.length>=.7){beep(523,659,784,1047);wave(innerWidth/2,210,MODE[only||'jud'].h)}scrollTo(0,0);$('#ag').focus({preventScroll:true});$('#hm').onclick=()=>home();$('#ag').onclick=()=>{home();(only?$(`.nd[data-m=${only}]`):$('#go')).click()}};
if(navigator.storage?.persist)navigator.storage.persist().catch(()=>{});
home();push();
{const m=location.hash.slice(1);if(m==='go')$('#go').click();else if(MODE[m])$(`.nd[data-m=${m}]`).click()}
