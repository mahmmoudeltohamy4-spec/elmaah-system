{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const VIEWS=[['home','الرئيسية','M4 11l8-7 8 7v9h-5v-6H9v6H4z'],['tasks','المهام','M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01'],['clients','العملاء','M4 8h16v11H4zM9 8V5h6v3'],['chat','الدردشة','M4 5h16v11H10l-5 4v-4H4z'],['report','التقارير','M5 20V11M12 20V4M19 20v-6'],['team','الفريق','M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3 20c0-4 3-6 6-6s6 2 6 6M16 4.500a3.500 3.500 0 010 6.500M18 14.500c2 .8 3 2.700 3 5.500']]
const ST=[['new','جديدة','ابدأ','var(--ice)'],['doing','شغالين عليها','ابعت للمراجعة','var(--s1)'],['review','مراجعة','اعتماد','var(--s2)'],['done','تمت','','var(--s3)']]
const ALL=[...VIEWS.map(v=>v[0]),'bell'],calm=matchMedia('(prefers-reduced-motion:reduce)').matches,EASE='cubic-bezier(.25,1.2,.4,1)'
const TYPES=['موشن جرافيك','مونتاج','تصميم','تصوير','محتوى','حملة إعلانية','تاني'],CST={on:'نشط',hold:'متوقف مؤقتًا',off:'انتهى'}
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),TZ='Africa/Cairo',day=t=>new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t)),plus=n=>{const d=new Date(day(Date.now())+'T12:00:00');d.setDate(d.getDate()+n);return iso(d)}
const fmt=(d,o)=>new Intl.DateTimeFormat('ar-EG-u-nu-latn',o).format(d),dt=s=>new Date(s+'T12:00:00')
const count=(n,a,b,c,d)=>n===1?a:n===2?b:n>=3&&n<=10?n+' '+c:n+' '+d,tasksN=n=>n?count(n,'مهمة واحدة','مهمتين','مهام','مهمة'):'مفيش مهام'
const ls={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}}
const blank=()=>({tasks:{},clients:{},members:{},chat:{},log:{}})
let S=blank(),live=null,mode='load',db=null,view='home',me=ls.get('elmaah-me')||'',mine=false,edit=null,ent=null,cms={},unC=null,drag=false,tt,last='',tv=ls.get('elmaah-tv')||'board',calN=0,calD='',repN=0,ch='',bsMe=true,mark=+ls.get('elmaah-seen')||0,dots=0,shown=null,unread=0
const seen=new Set()

// التخزين
const chain={}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8)
function save(col,id,data,isNew){
  if(mode==='demo'){S[col][id]=isNew?data:{...S[col][id],...data};render();return Promise.resolve(true)}
  if(mode!=='live'){toast('لسه مش متصلين بالبيانات. استنى لحظة وجرّب تاني');return Promise.resolve(false)}
  return run(col+'/'+id,r=>isNew?r.set(data):r.update(data))}
function del(col,id){if(mode==='demo'){delete S[col][id];render();return Promise.resolve(true)}
  if(mode!=='live')return Promise.resolve(false);return run(col+'/'+id,r=>r.delete())}
function run(p,f){const go=async()=>{try{await f(db.doc(p));return true}catch(e){toast(e?.code==='invalid_argument'?'مش مسموح لك تعدّل. اخرج وادخل تاني بحسابك':e?.code==='quota_exceeded'?'المساحة اتملت. امسح مهام قديمة وجرّب تاني':'التعديل متحفظش. جرّب تاني');return false}};return chain[p]=(chain[p]||Promise.resolve()).then(go)}
// النشاط والإشعارات: آخر 300 بس
function log(k,x){const to=[...new Set(x.to||[])].filter(i=>i&&i!==me);save('log',uid(),{k,who:me,at:Date.now(),...x,to},true).then(()=>{const o=list('log').sort((a,b)=>a.at-b.at);if(mode==='live'&&o.length>=300)run('log/'+o[0].id,r=>r.delete())})}
const mineLog=()=>me?list('log').filter(l=>l.to?.includes(me)):[]
function toast(t,undo){clearTimeout(tt);const b=$('toast');b.hidden=false;b.firstChild.textContent=t;b.lastChild.hidden=!undo;b.lastChild.onclick=()=>{b.hidden=true;undo()};tt=setTimeout(()=>b.hidden=true,undo?8000:4500)}

const list=c=>Object.entries(S[c]).map(([id,d])=>({id,...d})),name=(c,id,x)=>S[c][id]?.name||x
const open=t=>t.st!=='done',late=t=>open(t)&&t.due&&t.due<plus(0)
const byDue=(a,b)=>(b.urg?1:0)-(a.urg?1:0)||(a.due||'9999').localeCompare(b.due||'9999')||(a.at||0)-(b.at||0)
function due(t){if(!t.due)return'من غير ميعاد';if(t.st==='done')return fmt(dt(t.due),{day:'numeric',month:'long'});const n=Math.round((dt(t.due)-dt(plus(0)))/864e5)
  return n<0?`<span class="red">متأخرة ${count(-n,'يوم','يومين','أيام','يوم')}</span>`:n===0?'<b style="color:var(--ice)">النهارده</b>':n===1?'بكرة':fmt(dt(t.due),{weekday:'long',day:'numeric',month:'long'})}
const mk=s=>`<i class="mk" style="background:${ST.find(x=>x[0]===s)?.[3]||'var(--ice)'}"></i>`
const opts=(a,sel,first)=>(first!=null?`<option value="">${first}</option>`:'')+a.map(([v,l])=>`<option value="${esc(v)}"${v===sel?' selected':''}>${esc(l)}</option>`).join('')
const names=c=>list(c).sort((a,b)=>String(a.name).localeCompare(b.name,'ar')).map(x=>[x.id,x.name])

function render(){
  if(drag)return
  const f=document.activeElement?.dataset?.k
  if(!$('nav').children.length)$('nav').innerHTML='<span class="ind"></span>'+VIEWS.map(([k,l,p])=>`<button data-a="go" data-v="${k}" data-k="n${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>${l}</button>`).join('')
  document.querySelectorAll('nav button').forEach(b=>b.dataset.v===view?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));ind()
  const ready=mode!=='load'&&mode!=='off',enter=ready&&last!==view;$('load').hidden=mode!=='load'
  for(const k of ALL){const s=$('v-'+k);s.hidden=k!==view||!ready;s.classList.toggle('enter',enter&&k===view)}
  if(ready)last=view
  const un=mineLog().filter(l=>l.at>mark).length,bb=$('bell').lastElementChild;bb.hidden=!un;bb.textContent=un;if(un>unread){$('bell').classList.remove('ring');void $('bell').offsetWidth;$('bell').classList.add('ring')}unread=un
  if(document.activeElement!==$('me')){$('me').innerHTML=opts(names('members'),me,'اختار اسمك')}
  const n=$('note');n.hidden=!(mode==='demo'||mode==='off');$('noteB').hidden=mode!=='demo'
  if(mode==='demo')$('noteT').textContent='ده مثال ببيانات وهمية، وأي تعديل فيه مش بيتحفظ.'
  if(mode==='off')$('noteT').textContent='مش قادرين نوصل لبيانات السيستم. راجع النت وحدّث الصفحة.'
  $('add').hidden=$('sBtn').hidden=$('bell').hidden=!ready
  const T=list('tasks'),h=+new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',hourCycle:'h23'}).format(new Date()),my=name('members',me,'')
  const heads={home:[(h<12?'صباح الخير':'مساء الخير')+(my?' يا '+my:''),fmt(dt(plus(0)),{weekday:'long',day:'numeric',month:'long',year:'numeric'})],tasks:['المهام',tasksN(T.filter(open).length)+(T.some(open)?' مفتوحة':' مفتوحة')],clients:['العملاء','كل عميل وشغله المفتوح'],chat:['دردشة الفريق','كلام الشغل كله في مكان واحد'],team:['الفريق','مين عليه إيه دلوقتي'],report:['التقرير الشهري','بيتحسب لوحده من المهام اللي خلصت'],bell:['الإشعارات',un?count(un,'إشعار جديد','إشعارين جداد','إشعارات جديدة','إشعار جديد'):'مفيش جديد']}
  $('title').textContent=heads[view][0];$('sub').textContent=mode==='load'?'بنحمّل شغلكم':heads[view][1]
  if(view==='home')home(T);if(view==='tasks')tasks(T);if(view==='report')report(T);if(view==='bell')bell(T);if(view==='clients')clients(T);if(view==='team')team(T);if(view==='chat')chat()
  if(enter&&!calm)document.querySelectorAll('#v-'+view+' [data-n]').forEach(up)
  if(f&&!document.activeElement?.dataset?.k)document.querySelector(`[data-k="${CSS.escape(f)}"]`)?.focus()
}
function ind(){const b=document.querySelector('nav [aria-current]'),i=document.querySelector('.ind');i.style.opacity=b?1:0;if(b){i.style.width=b.offsetWidth+'px';i.style.height=b.offsetHeight+'px';i.style.transform=`translate(${b.offsetLeft}px,${b.offsetTop}px)`}}
function up(e){const n=+e.dataset.n,s=e.dataset.s||'',t0=performance.now()+180;if(!n)return;e.textContent=0+s;requestAnimationFrame(function f(t){const p=Math.min(1,Math.max(0,(t-t0)/800));e.textContent=Math.round(n*(1-(1-p)**4))+s;if(p<1&&e.isConnected)requestAnimationFrame(f)})}
function yay(){if(calm)return;const d=document.createElement('div');d.id='yay';d.innerHTML='<i></i><i>خلصت</i><i></i>';document.body.append(d);setTimeout(()=>d.remove(),1500)}
function home(T){
  const E=$('v-home')
  if(!list('members').length&&!T.length){E.innerHTML=`<div class="strips"><button data-a="go" data-v="team"><b>1</b><span>ضيف الفريق</span></button><button data-a="go" data-v="clients"><b>2</b><span>ضيف العملاء</span></button><button data-a="newtask"><b>3</b><span>اعمل أول مهمة</span></button></div>${mode==='live'?'<p style="margin-top:20px"><button class="sec" data-a="demo">شوف مثال الأول</button></p>':''}`;return}
  const mineT=T.filter(t=>open(t)&&(!me||t.who===me)).sort(byDue),n=[T.filter(late).length,T.filter(t=>open(t)&&t.due===plus(0)).length,T.filter(t=>t.st==='review').length]
  const days=[0,1,2,3,4,5,6].map(i=>[plus(i),T.filter(t=>open(t)&&t.due===plus(i)).sort(byDue)])
  E.innerHTML=`<div class="strips"><button data-a="f" data-v="late" data-k="s1"><b data-n="${n[0]}">${n[0]}</b><span>متأخرة</span></button><button data-a="f" data-v="today" data-k="s2"><b data-n="${n[1]}">${n[1]}</b><span>تسليم النهارده</span></button><button data-a="f" data-v="" data-k="s3"><b data-n="${n[2]}">${n[2]}</b><span>مستنية مراجعة</span></button></div>
  <div class="two" style="margin-top:22px"><div class="panel"><h2>${me?'مهامي':'المهام المفتوحة'}</h2>${mineT.slice(0,8).map(t=>`<button class="row" data-a="open" data-v="${esc(t.id)}" data-k="h${esc(t.id)}">${mk(t.st)}<div><h3>${esc(t.title)}</h3><span class="sm mute">${esc(name('clients',t.client,'من غير عميل'))}</span></div><span class="sm">${due(t)}</span></button>`).join('')||'<p class="mute">مفيش مهام مفتوحة عليك.</p>'}</div>
  <div class="panel"><h2>الأسبوع ده</h2>${days.map(([d,a],i)=>`<div class="day${i?'':' now'}"><span>${i?i===1?'بكرة':fmt(dt(d),{weekday:'long'}):'النهارده'}</span><span class="${a.length?'':'mute'}">${a.map(t=>esc(t.title)).join('<br>')||'فاضي'}</span></div>`).join('')}</div></div>`
}
function tasks(T){
  if(document.activeElement!==$('fc')){const c=$('fc').value;$('fc').innerHTML=opts(names('clients'),c,'كل العملاء')}
  document.querySelectorAll('#mine button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.v==='1')===mine))
  const q=$('q').value.trim().toLowerCase(),c=$('fc').value,d=$('fd').value
  T=T.filter(t=>(!mine||t.who===me)&&(!c||t.client===c)&&(!d||(d==='late'?late(t):open(t)&&t.due===plus(0)))&&(!q||[t.title,t.note,t.type,name('clients',t.client,''),name('members',t.who,'')].join(' ').toLowerCase().includes(q)))
  document.querySelectorAll('#tv button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===tv))
  $('board').hidden=tv!=='board';$('tlist').hidden=tv!=='list';$('tcal').hidden=tv!=='cal'
  if(tv==='list')rows(T);else if(tv==='cal')cal(T);else board(T)}
function rows(T){const o=ST.map(s=>s[0]),a=T.sort((x,y)=>(x.st==='done')-(y.st==='done')||byDue(x,y)||o.indexOf(x.st)-o.indexOf(y.st)),n=a.length
  $('tlist').innerHTML=a.slice(0,150).map(t=>`<button class="lrow" data-a="open" data-v="${esc(t.id)}" data-k="l${esc(t.id)}"><span><h3>${esc(t.title)}</h3><span class="sm mute">${esc(name('clients',t.client,'من غير عميل'))}${t.urg&&open(t)?' <span class="urg">عاجلة</span>':''}</span></span><span class="sm">${esc(name('members',t.who,'مش متوزعة'))}</span><span class="sm">${due(t)}</span><span class="sm pill">${mk(t.st)}${ST.find(s=>s[0]===t.st)?.[1]||''}</span></button>`).join('')+(n>150?`<p class="mute">أول 150 من ${n}. صفّي بالعميل أو الاسم</p>`:'')||'<p class="mute">مفيش مهام بالاختيارات دي.</p>'}
function cal(T){const m=dt(plus(0));m.setDate(1);m.setMonth(m.getMonth()+calN);const f=m.getDay(),n=new Date(m.getFullYear(),m.getMonth()+1,0).getDate(),by={};T.sort(byDue).forEach(t=>t.due&&(by[t.due]??=[]).push(t));const pre=iso(m).slice(0,8)
  $('tcal').innerHTML=`<div class="mon"><button class="sec" data-a="cm" data-v="-1" data-k="c-" aria-label="الشهر اللي فات">→</button><h2>${fmt(m,{month:'long',year:'numeric'})}</h2><button class="sec" data-a="cm" data-v="1" data-k="c+" aria-label="الشهر اللي بعده">←</button></div><div class="cal">${['حد','اتنين','تلات','أربع','خميس','جمعة','سبت'].map(d=>`<span>${d}</span>`).join('')}${'<span></span>'.repeat(f)}${Array.from({length:n},(_,i)=>{const d=pre+String(i+1).padStart(2,'0'),a=by[d]||[];return`<button data-a="cd" data-v="${d}" data-k="d${d}" class="${d===plus(0)?'td':''}" aria-pressed="${d===calD}" aria-label="${fmt(dt(d),{day:'numeric',month:'long'})}، ${tasksN(a.length)}"><b>${i+1}</b>${a.slice(0,2).map(t=>`<i>${esc(t.title)}</i>`).join('')}${a.length>2?`<span class="sm mute">+${a.length-2}</span>`:''}${a.length?`<i class="n">${a.length}</i>`:''}</button>`}).join('')}</div>${calD?`<div class="panel" style="margin-top:14px"><h2>${fmt(dt(calD),{weekday:'long',day:'numeric',month:'long'})}</h2>${(by[calD]||[]).map(t=>`<button class="row" data-a="open" data-v="${esc(t.id)}" data-k="e${esc(t.id)}">${mk(t.st)}<div><h3>${esc(t.title)}</h3></div><span class="sm">${esc(name('members',t.who,'مش متوزعة'))}</span></button>`).join('')||'<p class="mute">مفيش تسليمات في اليوم ده.</p>'}<button class="sec" data-a="newon" style="margin-top:10px">+ مهمة في اليوم ده</button></div>`:''}`}
function report(T){const m=dt(plus(0));m.setDate(1);m.setMonth(m.getMonth()+repN);const pre=iso(m).slice(0,7);$('rT').textContent=fmt(m,{month:'long',year:'numeric'})
  if(document.activeElement!==$('rc')){const c=$('rc').value;$('rc').innerHTML=opts(names('clients'),c,'كل العملاء')}const c=$('rc').value
  const a=T.filter(t=>t.st==='done'&&t.doneAt&&day(t.doneAt).startsWith(pre)&&(!c||t.client===c)),w=a.filter(t=>t.due),ok=w.filter(t=>day(t.doneAt)<=t.due).length,pc=w.length?Math.round(ok/w.length*100):0,rv=a.reduce((s,t)=>s+(+t.rev||0),0)
  const grp=f=>Object.entries(a.reduce((o,t)=>(o[f(t)]=(o[f(t)]||0)+1,o),{})).sort((x,y)=>y[1]-x[1]),G=[['حسب العميل',grp(t=>name('clients',t.client,'من غير عميل'))],['حسب الفريق',grp(t=>name('members',t.who,'مش متوزعة'))],['نوع الشغل',grp(t=>t.type)]]
  $('rCopy').hidden=!a.length;$('rCopy').onclick=async()=>{const x=[`تقرير إلماح: ${$('rT').textContent}${c?' - '+name('clients',c,''):''}`,`خلصت: ${tasksN(a.length)}`,w.length?`في ميعادها: ${pc}%`:'',`التعديلات: ${rv}`,...G.flatMap(([t,g])=>['',t,...g.map(([n,v])=>`- ${n}: ${v}`)]),'','المهام',...a.map(t=>'- '+t.title)].filter((l,i)=>l||i>3).join('\n');try{await navigator.clipboard.writeText(x);toast('التقرير اتنسخ')}catch{toast('المتصفح منع النسخ. جرّب تاني')}}
  $('rep').innerHTML=a.length?`<div class="kpis"><div class="kpi"><b data-n="${a.length}">${a.length}</b>خلصت</div><div class="kpi"><b${w.length?` data-n="${pc}" data-s="%"`:''}>${w.length?pc+'%':'-'}</b>في ميعادها</div><div class="kpi"><b data-n="${rv}">${rv}</b>تعديلات</div></div><div class="grid">${G.map(([t,g])=>`<div class="panel" style="display:block"><h2>${t}</h2>${g.map(([n,v])=>`<div class="rb"><span>${esc(n)}</span><b>${v}</b><div class="bar"><i style="width:${v/g[0][1]*100}%"></i></div></div>`).join('')}</div>`).join('')}</div>`:'<p class="mute">مفيش مهام خلصت في الشهر ده.</p>'}
function line(l){const w=esc(name('members',l.who,'حد من الفريق')),t='«'+esc(l.title||'مهمة')+'»',y=l.to?.includes(me)
  return l.k==='new'?`${w} ضاف ${t}${l.as?y&&l.as===me?' وكلفك بيها':' لـ '+esc(name('members',l.as,'الفريق')):''}`:l.k==='as'?`${w} وزّع ${t} ${l.as===me?'عليك':'على '+esc(name('members',l.as,'حد من الفريق'))}`:l.k==='mv'?`${w} نقل ${t} لـ ${ST.find(s=>s[0]===l.st)?.[1]||''}`:l.k==='rv'?`${w} رجّع ${t} تعديل`:l.k==='cm'?`${w} كتب على ${t}: ${esc(l.text)}`:`${w} نادى ${y?'عليك':'على حد'} في الدردشة: ${esc(l.text)}`}
function bell(T){document.querySelectorAll('#bs button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.v==='1')===bsMe))
  const a=(bsMe?mineLog():list('log')).sort((x,y)=>y.at-x.at).slice(0,80),d=bsMe&&me?T.filter(t=>t.who===me&&open(t)&&t.due&&t.due<=plus(0)).sort(byDue):[]
  $('bl').innerHTML=(bsMe&&!me?'<p class="mute">اختار اسمك من خانة «أنا» عشان تظهرلك إشعاراتك.</p>':d.map(t=>`<button class="lg" data-a="open" data-v="${esc(t.id)}" data-k="q${esc(t.id)}"><i class="mk" style="background:var(--ice)"></i><div>ميعاد تسليم «${esc(t.title)}»</div><span class="sm">${due(t)}</span></button>`).join('')+a.map(l=>`<button class="lg${bsMe&&l.at>dots?' un':''}" data-a="lg" data-v="${esc(l.id)}" data-k="g${esc(l.id)}"><i class="mk" style="background:var(--s2)"></i><div>${line(l)}</div><span class="sm mute">${when(l.at)}</span></button>`).join(''))||'<p class="mute">مفيش حاجة هنا لسه. أي مهمة أو ملاحظة أو منشن هيظهر هنا.</p>'}
function board(T){
  const was={};if(!calm)document.querySelectorAll('#board .card').forEach(c=>was[c.dataset.id]=c.getBoundingClientRect())
  $('board').innerHTML=ST.map(([k,l,go,bg],i)=>{let a=T.filter(t=>t.st===k).sort(k==='done'?(x,y)=>(y.doneAt||0)-(x.doneAt||0):byDue);const n=a.length;if(k==='done')a=a.slice(0,30)
   return`<div class="col" data-st="${k}"><header>${mk(k)}<h3>${l}</h3><span class="mute">${n}</span></header>${a.map(t=>`<article class="card" draggable="true" data-id="${esc(t.id)}"><button class="open" data-a="open" data-v="${esc(t.id)}" data-k="o${esc(t.id)}"><h3>${esc(t.title)}</h3></button><div class="meta"><span>${esc(name('clients',t.client,'من غير عميل'))}</span><span>${esc(t.type)}</span></div><div class="meta"><span>${esc(name('members',t.who,'مش متوزعة'))}</span><span>${due(t)}</span>${t.urg&&open(t)?'<span class="urg">عاجلة</span>':''}${t.rev?`<span>تعديل ${esc(t.rev)}</span>`:''}</div>${go?`<div class="act">${k==='review'?`<button class="sec" data-a="back" data-v="${esc(t.id)}" data-k="b${esc(t.id)}">رجّعها تعديل</button>`:''}<button class="${k==='review'?'pri':'sec'}" data-a="next" data-v="${esc(t.id)}" data-k="x${esc(t.id)}">${go}</button></div>`:''}</article>`).join('')||`<p class="sm mute" style="padding:4px">مفيش حاجة هنا</p>`}${n>30?`<p class="sm mute">أحدث 30 من ${n}. دوّر بالاسم على الباقي</p>`:''}</div>`}).join('')
  if(last===view&&!$('v-tasks').classList.contains('enter'))document.querySelectorAll('#board .card').forEach(c=>{const o=was[c.dataset.id],n=c.getBoundingClientRect();if(!o){if(Object.keys(was).length)c.animate([{opacity:0,transform:'scale(.9)'},{}],{duration:380,easing:EASE});return}
    const x=o.left-n.left,y=o.top-n.top;if(Math.abs(x)+Math.abs(y)>2){c.classList.add('fly');c.animate([{transform:`translate(${x}px,${y}px)`},{transform:'none'}],{duration:Math.abs(x)>40?560:380,easing:EASE}).onfinish=()=>c.classList.remove('fly')}})
}
function clients(T){$('clients').innerHTML=list('clients').sort((a,b)=>Object.keys(CST).indexOf(a.st)-Object.keys(CST).indexOf(b.st)||String(a.name).localeCompare(b.name,'ar')).map(c=>{const a=T.filter(t=>t.client===c.id),d=a.filter(t=>!open(t)).length
  return`<div class="panel"><div class="head"><span class="av">${esc([...String(c.name)][0])}</span><div><h3>${esc(c.name)}</h3><span class="sm mute">${CST[c.st]||CST.on}</span></div></div><div class="bar"><i style="width:${a.length?d/a.length*100:0}%"></i></div><p class="sm mute">${a.length?`خلص ${d} من ${a.length}`:'لسه مفيش مهام'}</p><div class="act"><button class="sec" data-a="ctasks" data-v="${esc(c.id)}">المهام</button><button class="sec" data-a="cchat" data-v="${esc(c.id)}">الدردشة</button><button class="sec" data-a="ent" data-c="clients" data-v="${esc(c.id)}">تعديل</button></div></div>`}).join('')||'<p class="mute">اكتب اسم أول عميل فوق.</p>'}
function team(T){const M=list('members').map(m=>({...m,a:T.filter(t=>open(t)&&t.who===m.id)})),mx=Math.max(1,...M.map(m=>m.a.length))
  $('team').innerHTML=M.sort((a,b)=>b.a.length-a.a.length).map(m=>{const now=m.a.filter(t=>t.st==='doing').sort(byDue)[0],l=m.a.filter(late).length
  return`<div class="panel"><div class="head"><span class="av">${esc([...String(m.name)][0])}</span><div><h3>${esc(m.name)}</h3><span class="sm mute">${esc(m.role||'')}</span></div></div><div class="bar"><i style="width:${m.a.length/mx*100}%"></i></div><p class="sm mute">${tasksN(m.a.length)}${m.a.length?' مفتوحة':' عليه'}${l?`، <span class="red">${count(l,'واحدة متأخرة','اتنين متأخرين','متأخرين','متأخرة')}</span>`:''}</p><p class="sm">${now?'شغال على: '+esc(now.title):'مش شغال على مهمة دلوقتي'}</p><button class="sec" data-a="ent" data-c="members" data-v="${esc(m.id)}">تعديل</button></div>`}).join('')||'<p class="mute">اكتب أول اسم في الفريق فوق.</p>'}
const when=t=>fmt(new Date(t||0),{timeZone:TZ,day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})
function chat(){const L=$('log');if(ch&&!S.clients[ch])ch='';const key=ch+'|'+mode,sw=chat.key!==key;chat.key=key;if(sw)shown=null;const end=sw||L.scrollHeight-L.scrollTop-L.clientHeight<80
  $('chs').innerHTML=[['','عام'],...names('clients')].map(([v,l])=>`<button data-a="ch" data-v="${esc(v)}" data-k="h${esc(v)}" aria-pressed="${v===ch}">${esc(l)}</button>`).join('');$('chT').textContent=ch?S.clients[ch].name:'عام'
  const M=list('chat').filter(m=>(m.ch||'')===ch).sort((a,b)=>a.at-b.at),nm=list('members').map(m=>esc(m.name)).sort((a,b)=>b.length-a.length)
  const tx=s=>{s=esc(s);const n=nm.filter(n=>s.includes('@'+n));for(const x of n)s=s.split('@'+x).join('\u0001'+n.indexOf(x)+'\u0002');return s.replace(/\u0001(\d+)\u0002/g,(_,i)=>'<b>@'+n[i]+'</b>')}
  L.innerHTML=M.map(m=>`<div class="msg${m.who===me&&me?' me':''}${shown&&!shown.has(m.id)?' in':''}"><small>${esc(name('members',m.who,'حد من الفريق'))}، ${when(m.at)}</small>${tx(m.text)}</div>`).join('')||`<p class="mute">مفيش رسايل لسه${ch?' عن العميل ده':''}. ابدأوا الكلام من هنا.</p>`;shown=new Set(M.map(m=>m.id));if(end)L.scrollTop=1e9}
function find(){const q=$('k').value.trim().toLowerCase(),hit=s=>String(s).toLowerCase().includes(q),r=[['مهمة جديدة','أمر','newtask',''],...VIEWS.map(v=>[v[1],'قسم','go',v[0]]),['الإشعارات','قسم','go','bell'],...(q?[...list('tasks').sort((a,b)=>(a.st==='done')-(b.st==='done')).map(t=>[t.title,name('clients',t.client,'مهمة'),'open',t.id]),...list('clients').map(c=>[c.name,'عميل','ctasks',c.id]),...list('members').map(m=>[m.name,'مهامه','mtasks',m.id])]:[])].filter(x=>hit(x[0])).slice(0,12)
  $('kr').innerHTML=r.map(([l,s,a,v],i)=>`<button data-a="${a}" data-v="${esc(v)}" class="${i?'':'on'}"><span>${esc(l)}</span><span class="sm mute">${esc(s)}</span></button>`).join('')||'<p class="mute" style="padding:10px">مفيش نتيجة بالاسم ده.</p>'}

function openTask(id,draft){edit=id;const t={...(id?S.tasks[id]:{st:'new',who:me,client:$('fc').value}),...draft};if(id&&!S.tasks[id])return
  $('dTh').textContent=id?'تفاصيل المهمة':'مهمة جديدة';$('t-title').value=t.title||'';$('t-client').innerHTML=opts(names('clients'),t.client,'من غير عميل');$('t-who').innerHTML=opts(names('members'),t.who,'لسه مش متوزعة')
  $('t-type').innerHTML=opts(TYPES.map(x=>[x,x]),t.type||TYPES[0]);$('t-st').innerHTML=opts(ST,t.st);$('t-due').value=t.due||'';$('t-note').value=t.note||'';$('t-link').value=t.link||'';$('t-urg').checked=!!t.urg
  const ok=/^https:\/\//.test(t.link||'');$('t-open').hidden=!ok;if(ok)$('t-open').href=t.link
  $('t-del').hidden=$('cm').hidden=!id;cms={};$('ct').value='';drawC();if(!$('dT').open)$('dT').showModal()
  unC?.();unC=null;if(id&&mode==='live')unC=db.collection('tasks/'+id+'/comments').orderBy('at').onSnapshot(s=>{cms={};s.docs.forEach(d=>cms[d.id]=d.data());drawC()},()=>{});if(id&&mode==='demo'){cms=S.tasks[id].cms||{};drawC()}}
function drawC(){$('cml').innerHTML=Object.values(cms).sort((a,b)=>a.at-b.at).map(c=>`<p><small>${esc(name('members',c.who,'حد من الفريق'))}، ${when(c.at)}</small>${esc(c.text)}</p>`).join('')||'<span class="sm mute">مفيش ملاحظات لسه</span>'}
const read=()=>({title:$('t-title').value.trim(),client:$('t-client').value,who:$('t-who').value,type:$('t-type').value,st:$('t-st').value,due:$('t-due').value,note:$('t-note').value.trim(),link:$('t-link').value.trim(),urg:$('t-urg').checked})
function move(id,st,back){const t=S.tasks[id];if(!t||t.st===st)return;const old={st:t.st,rev:t.rev||0,doneAt:t.doneAt||0}
  save('tasks',id,{st,rev:old.rev+(back?1:0),doneAt:st==='done'?Date.now():0}).then(ok=>{if(!ok)return;toast('اتنقلت لـ '+ST.find(s=>s[0]===st)[1],()=>save('tasks',id,old));log(back?'rv':'mv',{t:id,title:t.title,st,to:[t.who,t.by]});if(st==='done')yay()})}

const A={go(v){if(v==='bell'){dots=mark;mark=Date.now();if(mode!=='demo')ls.set('elmaah-seen',mark)}view=v;try{history.replaceState(null,'','#'+v)}catch{}render();scrollTo(0,0);if(v==='chat')$('log').scrollTop=1e9},
 find(){$('k').value='';find();$('dK').showModal();$('k').focus()},
 tv(v){tv=v;ls.set('elmaah-tv',v);last='';render()},cm(v){calN+=+v;calD='';render()},cd(v){calD=calD===v?'':v;render()},newon(){openTask(null,{due:calD})},rm(v){repN+=+v;last='';render()},bs(v){bsMe=v==='1';render()},
 ch(v){ch=v;$('at').innerHTML='';render()},cchat(v){ch=v;A.go('chat')},mtasks(v){mine=false;$('fd').value=$('fc').value='';$('q').value=S.members[v]?.name||'';A.go('tasks')},
 lg(v){const l=S.log[v];if(!l)return;if(l.k==='at'){ch=l.ch||'';A.go('chat')}else if(S.tasks[l.t])openTask(l.t);else toast('المهمة دي اتحذفت')},
 newtask(){openTask(null)},open(v){openTask(v)},close(){document.querySelectorAll('dialog[open]').forEach(d=>d.close())},
 next(v){const i=ST.findIndex(s=>s[0]===S.tasks[v]?.st);if(i>-1&&i<3)move(v,ST[i+1][0])},back(v){move(v,'doing',true)},
 mine(v){if(v==='1'&&!me){toast('اختار اسمك الأول من خانة «أنا»');return}mine=v==='1';render()},
 f(v){mine=false;$('fd').value=v;$('fc').value='';$('q').value='';A.go('tasks');if(!v)document.querySelector('[data-st=review]')?.scrollIntoView({block:'nearest'})},
 ctasks(v){mine=false;$('fd').value='';$('q').value='';A.go('tasks');$('fc').value=v;render()},
 ent(v,b){const c=b.dataset.c,x=S[c][v];if(!x)return;ent=[c,v];$('dEh').textContent=c==='clients'?'بيانات العميل':'بيانات عضو الفريق';$('e-name').value=x.name;$('e-role').value=x.role||'';$('e-st').value=x.st||'on';$('e-rl').hidden=c==='clients';$('e-sl').hidden=c!=='clients';$('dE').showModal()},
 demo(){live=S;mode='demo';S=sample();me='m1';mark=0;last='';render()}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;if(b.closest('#dK'))$('dK').close();A[b.dataset.a](b.dataset.v,b)})
addEventListener('resize',()=>$('nav').children.length&&ind())
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.code==='KeyK'){e.preventDefault();if(!document.querySelector('dialog[open]')&&mode!=='load'&&mode!=='off')A.find()}})
$('k').oninput=find;$('k').onkeydown=e=>{const a=[...$('kr').querySelectorAll('button')],i=a.findIndex(b=>b.classList.contains('on'));if(e.key==='Enter'){e.preventDefault();a[i]?.click()}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const n=a[(i+(e.key==='ArrowDown'?1:-1)+a.length)%a.length];a[i]?.classList.remove('on');n?.classList.add('on');n?.scrollIntoView({block:'nearest'})}}
$('mt').oninput=()=>{const m=$('mt').value.match(/@([^\s@]*)$/);$('at').innerHTML=m?names('members').filter(x=>x[0]!==me&&x[1].includes(m[1])).slice(0,6).map(x=>`<button type="button" data-n="${esc(x[1])}">${esc(x[1])}</button>`).join(''):''}
$('at').onclick=e=>{const n=e.target.dataset.n;if(n){$('mt').value=$('mt').value.replace(/@[^\s@]*$/,()=>'@'+n+' ');$('at').innerHTML='';$('mt').focus()}}
$('noteB').onclick=()=>{S=live||blank();mode='live';me=ls.get('elmaah-me')||'';mark=+ls.get('elmaah-seen')||0;mine=false;last='';A.go('home')}
$('me').onchange=e=>{me=e.target.value;if(mode!=='demo')ls.set('elmaah-me',me);if(!me)mine=false;render()}
for(const i of['fc','fd','rc'])$(i).onchange=render;$('q').oninput=render
const sub=(f,g)=>$(f).addEventListener('submit',async e=>{e.preventDefault();const b=e.submitter;if(b)b.disabled=true;try{await g()}finally{if(b)b.disabled=false}})
sub('fTask',async()=>{const d=read();if(!d.title)return;const id=edit;if(id){const o=S.tasks[id]||{},ch={};for(const k in d)if(d[k]!==(o[k]??(k==='urg'?false:'')))ch[k]=d[k];if(ch.st)ch.doneAt=ch.st==='done'?Date.now():0;if(!Object.keys(ch).length)$('dT').close();else if(await save('tasks',id,ch)){$('dT').close();if(ch.who)log('as',{t:id,title:d.title,as:ch.who,to:[ch.who]});if(ch.st){log('mv',{t:id,title:d.title,st:ch.st,to:[d.who,o.by]});if(ch.st==='done')yay()}}}
 else{const id=uid();if(await save('tasks',id,{...d,at:Date.now(),by:me,rev:0,doneAt:d.st==='done'?Date.now():0},true)){$('dT').close();toast('المهمة اتضافت');log('new',{t:id,title:d.title,as:d.who,to:[d.who]})}}})
sub('fCm',async()=>{const x=$('ct').value.trim();if(!x||!edit)return;const c={text:x,who:me,at:Date.now()},k=uid(),t=S.tasks[edit]||{},note=()=>log('cm',{t:edit,title:t.title||'',text:x.slice(0,140),to:[t.who,t.by]});if(mode==='demo'){cms={...cms,[k]:c};S.tasks[edit].cms=cms;drawC();$('ct').value='';note();return}if(await run('tasks/'+edit+'/comments/'+k,r=>r.set(c))){$('ct').value='';note()}})
sub('fClient',async()=>{const v=$('cn').value.trim();if(v&&await save('clients',uid(),{name:v,st:'on',at:Date.now()},true))$('cn').value=''})
sub('fMember',async()=>{const v=$('mn').value.trim();if(v&&await save('members',uid(),{name:v,role:$('mr').value.trim(),at:Date.now()},true)){$('mn').value=$('mr').value='';$('mn').focus()}})
sub('fMsg',async()=>{const v=$('mt').value.trim();if(!v)return;if(!me){toast('اختار اسمك الأول من خانة «أنا»');return}if(await save('chat',uid(),{text:v,who:me,at:Date.now(),ch},true)){const to=list('members').filter(m=>v.includes('@'+m.name)).map(m=>m.id);if(to.length)log('at',{ch,text:v.slice(0,140),to});$('mt').value='';$('at').innerHTML='';$('log').scrollTop=1e9}})
sub('fEdit',async()=>{const [c,id]=ent,n=$('e-name').value.trim();if(n&&await save(c,id,c==='clients'?{name:n,st:$('e-st').value}:{name:n,role:$('e-role').value.trim()}))$('dE').close()})
const rm=(c,id,dlg,msg)=>{const old={...S[c][id]};dlg.close();del(c,id).then(ok=>ok&&toast(msg,()=>save(c,id,old,true)))}
$('t-del').onclick=()=>rm('tasks',edit,$('dT'),'المهمة اتحذفت');$('e-del').onclick=()=>rm(ent[0],ent[1],$('dE'),'اتحذف')
$('dT').addEventListener('close',()=>{unC?.();unC=null;edit=null})
const B=$('board');let dragId
B.addEventListener('dragstart',e=>{const c=e.target.closest?.('.card');if(c){dragId=c.dataset.id;drag=true;e.dataTransfer.setData('text/plain',dragId);e.dataTransfer.effectAllowed='move'}})
B.addEventListener('dragover',e=>{const c=e.target.closest('.col');if(!c||!drag)return;e.preventDefault();B.querySelectorAll('.over').forEach(x=>x!==c&&x.classList.remove('over'));c.classList.add('over')})
B.addEventListener('drop',e=>{const c=e.target.closest('.col');e.preventDefault();drag=false;if(c&&dragId)move(dragId,c.dataset.st);render()})
B.addEventListener('dragend',()=>{drag=false;render()})

function sample(){const now=Date.now(),t=(title,client,who,type,st,d,x)=>({title,client,who,type,st,due:plus(d),note:'',link:'',urg:false,rev:0,at:now,doneAt:0,...x})
 return{members:{m1:{name:'كريم',role:'موشن جرافيك'},m2:{name:'سارة',role:'تصميم'},m3:{name:'ياسين',role:'مونتاج'},m4:{name:'ندى',role:'إدارة الحسابات'}},
 clients:{c1:{name:'متجر عطور',st:'on'},c2:{name:'مطعم برجر',st:'on'},c3:{name:'عيادة أسنان',st:'hold'}},
 tasks:{t1:t('ريل 30 ثانية للعطر الجديد','c1','m1','موشن جرافيك','doing',0,{urg:true}),t2:t('بوستات عرض نهاية السنة','c2','m2','تصميم','review',0,{rev:1}),t3:t('مونتاج فيديو افتتاح الفرع','c2','m3','مونتاج','doing',-2),t4:t('سكريبت إعلان التبييض','c3','m4','محتوى','new',3),t5:t('لوجو متحرك','c1','m1','موشن جرافيك','new',5),t6:t('كفر لريل العطر','c1','m2','تصميم','new',1),t7:t('خطة محتوى يناير','c2','m4','محتوى','done',0,{doneAt:now}),t8:t('ريل عرض البرجر','c2','m3','مونتاج','done',-1,{doneAt:now,rev:2}),t9:t('موشن افتتاحية','c1','m1','موشن جرافيك','done',1,{doneAt:now,rev:1})},
 chat:{a:{text:'العميل وافق على الستوري بورد',who:'m4',at:now-54e5},b:{text:'تمام، ببدأ التحريك دلوقتي',who:'m1',at:now-51e5},c:{ch:'c1',text:'@كريم محتاجين نسخة مربعة من ريل العطر',who:'m4',at:now-3e6}},
 log:{l1:{k:'at',ch:'c1',text:'@كريم محتاجين نسخة مربعة من ريل العطر',who:'m4',to:['m1'],at:now-3e6},l2:{k:'new',t:'t5',title:'لوجو متحرك',as:'m1',who:'m4',to:['m1'],at:now-9e6},l3:{k:'rv',t:'t2',title:'بوستات عرض نهاية السنة',who:'m4',to:['m2'],at:now-2e7}}}}

function start(d){
  const h=location.hash.slice(1);if(ALL.includes(h))view=h;else if(d?.view)view=d.view
  if(d?.ch)ch=d.ch;if(d?.msg)$('mt').value=d.msg;const later=d?.task;render()
  const tm=setTimeout(()=>{if(mode==='load'){mode='off';render()}},12000)
  const conn=async()=>{db=await window.claude?.use?.('db');if(!db){clearTimeout(tm);mode='off';render();return}
    const store=blank();for(const c of['members','clients','tasks','chat','log']){const q=c==='chat'||c==='log'?db.collection(c).orderBy('at','desc').limit(c==='chat'?500:300):db.collection(c)
      q.onSnapshot(s=>{const o={};s.docs.forEach(x=>o[x.id]=x.data());store[c]=o;if(!s.metadata?.fromCache||s.docs.length)seen.add(c);if(mode==='demo'){live=store;return}
        if(seen.size===5||mode==='live'){clearTimeout(tm);const first=mode!=='live';S=store;mode='live';if(me&&seen.has('members')&&!S.members[me]&&!s.metadata?.fromCache&&c==='members')me='';render();if(first&&later){openTask(later.id,later.v)}}},
       ()=>{clearTimeout(tm);if(mode!=='demo'){mode='off';render()}})}}
  conn()}
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(ALL.includes(h)&&h!==view)A.go(h)})
const hot=window.claude?.hot;hot?.snapshot?.(()=>({view,ch,msg:$('mt').value,task:$('dT').open&&mode==='live'?{id:edit,v:read()}:null}))
hot?.ready?hot.ready(start):start(hot?.data)
}
