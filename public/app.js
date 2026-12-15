const $=q=>document.querySelector(q),dlg=$('dialog'),fa=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),ic=n=>'<i data-lucide="'+n+'"></i>',icons=()=>lucide.createIcons(),btn=(i,s,fn,c='',t='')=>`<button type="button" class="${c}" title="${esc(t||s)}" onclick="${fn}">${ic(i)}${s}</button>`
const colors=['22,126,116','79,106,177','168,99,36','127,85,167','175,76,103','49,119,150']
const tabs=['خط زمان','شبکه ارتباطات','اشخاص','رویدادها']
let db,p,tab=0,year=1347,start=1330,span=30,filter=[],queue=Promise.resolve()
function sample(){
let people=['رضا نیک‌پی','محسن رادمان','کاظم مهران','فریده بهنام','حسین دادگر','مینا پارسا'].map((name,i)=>({name,id:i+1,birth:[1317,1318,1317,1321,1319,1324][i],avatar:i+1}))
let records=[
[30,36,'هم‌کلاسی در دبیرستان',1,2,3],[37,41,'تحصیل در دانشگاه',1],[42,49,'تدریس در تهران',1],[50,56,'فعالیت فرهنگی',1],[57,59,'نشر',1],
[37,44,'تحصیل در حوزه',2],[45,51,'جلسات هفتگی',2,5],[52,59,'فعالیت‌های اجتماعی',2],
[38,43,'کار در چاپخانه',3],[44,50,'انتشار نشریه',3,4],[51,55,'کار مطبوعاتی',3],[56,59,'روزنامه',3],
[34,39,'دوران دبیرستان',4],[40,43,'دانشگاه',4],[52,59,'ترجمه و نویسندگی',4],
[32,37,'تحصیل در قم',5],[38,44,'فعالیت در بازار',5],[53,59,'تأسیس انجمن',5,6],
[37,42,'تحصیل در شیراز',6],[43,47,'دانشکده ادبیات',6],[48,52,'آموزش',6],
[46,48,'گروه مطالعه',1,2,4],[32,32,'۲۸ مرداد'],[42,42,'۱۵ خرداد'],[50,50,'جشن‌های ۲۵۰۰ ساله'],[57,57,'انقلاب ایران']
].map(([a,b,title,...ids])=>({a:a+1300,b:b+1300,title,ids,kind:ids.length?'فعالیت':'رویداد شاخص'}))
return {name:'شبکه انسانی انقلاب ایران',sample:true,people,records}
}
const person=id=>p.people.find(x=>x.id===id),active=r=>r.a<=year&&r.b>=year,range=r=>fa(r.a===r.b?r.a:r.a+' تا '+r.b),names=r=>r.ids.map(i=>person(i).name).join('، '),age=x=>year<x.birth?'متولد نشده':x.death&&year>x.death?'درگذشته':fa(year-x.birth)+' ساله'
function face(x){return `<img class="face" src="${esc(x.photo||(x.avatar?x.avatar+'.svg':'unknown.svg'))}">`}
function persist(edited=db.current){
 const snapshot=JSON.parse(JSON.stringify({...db,edited}))
 const task=queue.then(async()=>{
 const r=await fetch('/data',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...snapshot,revision:db.revision})})
 if(!r.ok)throw Error(r.status===409?'پروژه در پنجرهٔ دیگری تغییر کرده است. قبل از بازخوانی، خروجی پشتیبان بگیرید.':'ذخیره انجام نشد. مسیر پوشه و دسترسی نوشتن را بررسی کنید.')
 const result=await r.json()
 db.revision=result.revision
 if(result.created){Object.assign(db.projects[edited],result.created);delete db.projects[edited].newFolder}
 saved()
 })
 queue=task.catch(()=>{})
 return task
}
function save(){
 $('#status').textContent='در حال ذخیره…'
 return persist().catch(err=>{$('#status').innerHTML=btn('alert-circle','ذخیره نشد، تلاش مجدد','save()');alert(err.message)})
}
function saved(){$('#status').innerHTML=ic('cloud-check')+' ذخیره در سیستم';icons()}
function showHome(){
 dlg.close()
 document.body.classList.add('home')
 $('nav').innerHTML=''
 $('main').innerHTML=`<article class="welcome"><section><div class="motif"><svg viewBox="0 0 300 110" fill="none" stroke-width="3"><path stroke="#81c4b8" d="M0 24H85Q100 24 110 40T135 56H300M0 87H80Q95 87 108 72T135 56M183 56Q198 56 210 40T235 24H300"/><path stroke="#f4bd71" d="M0 56H180Q200 56 210 71T235 87H300"/><g fill="#f4bd71"><circle cx="53" cy="24" r="6"/><circle cx="154" cy="56" r="7"/><circle cx="250" cy="87" r="6"/></g></svg></div><h1>پژوهش‌های من</h1><p>برای شروع، پروژه‌ای بسازید یا پژوهش قبلی خود را ادامه دهید.</p>
 ${btn('plus','پروژه جدید','project()','primary')}
 ${btn('folder-open','باز کردن فایل JSON', "$('#importer').click()")}
 </section><div class="library"><h2>پروژه‌های این دستگاه</h2>
 <input type="search" placeholder="جست‌وجو در پروژه‌ها" oninput="searchProjects(this.value)">
 <div id="projects"></div></div></article>`
 searchProjects('')
}
function searchProjects(q){
 $('#projects').innerHTML=db.projects.map((x,i)=>({x,i})).filter(({x})=>String(x.name).includes(q.trim())).reverse().map(({x,i})=>`<div class="projectRow"><button class="openProject" title="${esc(x.external||x.name)}" onclick="choose(${i})">${ic('folder')}<div>${esc(x.name)}<small>${x.sample?'نمونهٔ فرضی · ':''}${x.offline?'فایل در دسترس نیست · ':''}${fa(x.people.length)} شخص · ${fa(x.records.length)} دوره و رویداد</small></div> <span class="space"></span>${ic('chevron-left')}</button>${btn('pencil','','project(true,'+i+')','rename','تغییر نام پروژه')}</div>`).join('')||'<p>پروژه‌ای پیدا نشد.</p>'
 icons()
}
function choose(i){if(db.projects[i].offline){alert("فایل در دسترس نیست. پس از اتصال حافظه، صفحه را بازخوانی کنید.");return;}document.body.classList.remove('home');mode='all';from=1342;to=1357;db.current=i;p=db.projects[i];filter=[];tab=0;year=p.year??1347;start=p.start??1330;span=p.span??30;draw()}
function draw(){
$('nav').innerHTML=tabs.map((s,i)=>btn(['gantt-chart','network','users','calendar-days'][i],s,'tab='+i+';draw()',tab===i?'on':'')).join('')
$('main').innerHTML=`<section class="flex heading"><div><div class="flex"><h1 onclick="project(true)">${esc(p.name)}</h1>${btn('chevron-down','','files()','plain','پروژه‌ها')}${p.sample?'<small class="tag">نمونه با افراد فرضی</small>':''}</div><small>${ic('users')}${fa(p.people.length)} شخصیت <em>•</em>${ic('layers')}${fa(p.records.filter(r=>r.ids.length).length)} دوره فعالیت <em>•</em>${ic('flag')}${fa(p.records.filter(r=>!r.ids.length).length)} رویداد و زمینه تاریخی</small></div><div class="space"></div>${btn('user-plus','','editPerson()','addPerson','افزودن شخص')}${btn('plus','','editRecord()','primary addRecord','ثبت دوره یا رویداد')}</section>`+
(tab===0?timeline():tab===1?network():list())
icons()
}
function move(y,s=start,n=span){
span=Math.min(300,Math.max(5,n));year=Math.max(1,Math.min(9999,y));start=Math.max(1,Math.min(10000-span,s,year));if(year>=start+span)start=year-span+1
Object.assign(p,{year,start,span});draw()
}
const stepper=()=>`<div class="step">${btn('chevron-right','','move(year+1)','plain','سال بعد')}<button class="plain" onclick="dates()">${ic('calendar-days')}سال ${fa(year)}</button>${btn('chevron-left','','move(year-1)','plain','سال قبل')}</div>`
function lanes(arr){
let ends=[]
return arr.sort((a,b)=>a.a-b.a).map(r=>{let k=ends.findIndex(e=>e<r.a);if(k<0)k=ends.length;ends[k]=r.a===r.b?r.b+Math.ceil(span*.12):r.b;return [r,k]})
}
function timeline(){
let end=start+span-1,rows=orderedPeople().filter(x=>!filter.length||filter.includes(x.id)),visible=p.records.filter(r=>r.b>=start&&r.a<=end),tick=span<=12?1:span<=20?2:span<=40?5:span<=90?10:25
let axis=Array.from({length:span},(_,i)=>`<div>${(start+i)%tick===0&&Math.abs(start+i-year)>span/22?fa(start+i):''}</div>`).join('')
function row(x){
let arr=lanes(visible.filter(r=>x?r.ids.includes(x.id):!r.ids.length)),h=Math.max(x?76:60,Math.max(0,...arr.map(a=>a[1]))*42+60)
return `<div class="row ${x?'lifeRow':'historic'}" data-id="${x?x.id:0}" style="height:${h}px;--c:${x?colors[p.people.indexOf(x)%6]:'164,105,24'}"><button class="name" onclick="${x?'editPerson('+p.people.indexOf(x)+')':'tab=3;draw()'}">${x?ic('grip-vertical')+face(x)+'<div>'+esc(x.name)+'<small>'+fa('متولد '+x.birth)+'<em>•</em><strong>'+age(x)+'</strong></small></div>':ic('landmark')+'زمینه تاریخی'}</button><div class="track" onclick="pick(event,this)">${arr.map(([r,k])=>{
let l=(Math.max(start,r.a)-start)*100/span,w=(Math.min(end,r.b)-Math.max(start,r.a)+1)*100/span,point=r.a===r.b
return `<button title="${esc(r.title+' | '+range(r)+' '+names(r))}" class="bar ${point?'point':''} ${r.ids.length>1?'shared':''}" style="top:${arr.some(a=>a[1])?12+k*42:(h-34)/2}px;left:${point?l+w/2:l}%;${point?'':'width:calc('+w+'% - 5px)'}" onclick="event.stopPropagation();editRecord(${p.records.indexOf(r)})">${point?ic('flag'):r.ids.length>1?ic('users'):''}<span style="${point&&l>79?'right:100%;left:auto':''}">${esc(r.title)}</span></button>`}).join('')}</div></div>`
}
return `<article><div class="tools flex">${btn('list-filter',filter.length?'فیلتر ('+fa(filter.length)+')':'فیلتر اشخاص','filters()')}<small class="legend">${ic('users')} دوره مشترک</small><div class="space"></div>${stepper()}<div class="space"></div><div class="zoom">${btn('minus','','zoom(5)','plain','کوچک‌نمایی')}<button class="plain" onclick="dates()">${fa(start+' تا '+end)}</button>${btn('plus','','zoom(-5)','plain','بزرگ‌نمایی')}</div>${btn('scan','','fit()','','نمایش همه سال‌ها')}</div>
<div class="chart" style="--unit:${100/span}%;--pos:${(year-start+.5)*100/span}%"><div class="row"><div class="name muted">${ic('calendar-range')} سال شمسی</div><div class="track axis">${axis}</div></div>${row(null)}${rows.map(row).join('')}<div class="overlay"><div class="line"><b>${fa(year)}</b></div></div></div>
<div class="foot flex">${ic('mouse-pointer-click')} با کلیک روی خط زمان، سال و سن افراد را تغییر دهید. <span class="space"></span>${btn('plus','افزودن ردیف شخص','editPerson()','plain')}</div></article>
<h2>در سال ${fa(year)}</h2>${yearAvatars(rows)}`
}
function pick(e,t){move(start+Math.min(span-1,Math.floor((e.clientX-t.getBoundingClientRect().left)/t.clientWidth*span)))}
function zoom(d){let n=Math.max(5,Math.min(300,span+d));move(year,year-Math.floor(n/2),n)}
function fit(){let a=Math.min(...p.people.map(x=>x.birth),...p.records.map(r=>r.a),year),b=Math.max(...p.people.map(x=>x.death||0),...p.records.map(r=>r.b),year);move(year,a,b-a+1)}
function cards(rs){return '<div class="cards">'+(rs.map(r=>`<button onclick="editRecord(${p.records.indexOf(r)})"><small>${ic(r.ids.length?'users':'flag')}${esc(r.kind)} · ${range(r)}</small><b>${esc(r.title)}</b>${esc(names(r))}<small>${esc(r.note)}</small></button>`).join('')||'موردی ثبت نشده است.')+'</div>'}
function list(){return tab===3?cards(p.records.filter(r=>!r.ids.length).sort((a,b)=>a.a-b.a)):'<div class="cards">'+p.people.map((x,i)=>`<button onclick="editPerson(${i})">${face(x)}<b>${esc(x.name)}</b><small>تولد ${fa(x.birth)} · ${age(x)} در ${fa(year)}</small>${esc(x.note)}</button>`).join('')+'</div>'}

let mode='all',from=1342,to=1357
function included(r){
 return r.ids.length>1&&(mode==='all'||(mode==='year'?active(r):r.a<=to&&r.b>=from))
}
function setPeriod(e){
 e.preventDefault()
 try{
  let a=num($('#from').value),b=num($('#to').value)
  if(a>b)throw Error('سال شروع باید قبل از سال پایان یا برابر آن باشد.')
  from=a;to=b;mode='range';draw()
 }catch(err){$('#periodError').textContent=err.message}
}
// Repeatedly peel vertices of minimum degree to find the deepest k-core.
function coreOf(nodes){
 let left=new Set(nodes),core=new Set(),k=1
 const degree=new Map(nodes.map(v=>[v,v.n]))
 while(left.size){
  let min=Math.min(...Array.from(left,v=>degree.get(v)))
  if(min>k){core=new Set(left);k=min}
  for(let v of left)if(degree.get(v)<=min){
   left.delete(v)
   for(let u of v.neighbors)degree.set(u,degree.get(u)-1)
  }
 }
 return {core,k}
}
function network(){
let edges=new Map(),nodes=p.people.map((x,i)=>({x,i,n:0,neighbors:new Set()})),size=Math.max(360,nodes.length*52),rad=size/2-55
for(let r of p.records.filter(r=>included(r)))for(let a of r.ids)for(let b of r.ids)if(a<b){
let key=a+'-'+b
if(!edges.has(key)){let u=nodes.find(v=>v.x.id===a),v=nodes.find(v=>v.x.id===b);u.neighbors.add(v);v.neighbors.add(u);u.n++;v.n++;edges.set(key,{u,v,rs:[]})}
edges.get(key).rs.push(r)
}
nodes=nodes.filter(v=>v.n).sort((a,b)=>b.n-a.n)
size=Math.max(360,nodes.length*52);rad=size/2-55
nodes.forEach((v,i)=>{let a=i*2*Math.PI/nodes.length;v.l=Math.round(Math.sin(a)*rad+size/2);v.t=Math.round(size/2-Math.cos(a)*rad)})
const {core,k}=coreOf(nodes)
let period=mode==='all'?'همهٔ سال‌ها':mode==='year'?fa(year):fa(from+' تا '+to)
return `<article><div class="tools flex period">
${btn('network','همهٔ سال‌ها',"mode='all';draw()",mode==='all'?'primary':'')}
${btn('calendar','یک سال',"mode='year';draw()",mode==='year'?'primary':'')}
${mode==='year'?stepper():''}
<form class="flex" onsubmit="setPeriod(event)"><label>از سال <input id="from" inputmode="numeric" required value="${fa(from)}"></label><label>تا سال <input id="to" inputmode="numeric" required value="${fa(to)}"></label><button class="${mode==='range'?'primary':''}">اعمال بازه</button></form>
<span id="periodError"></span></div>
<div class="summary flex"><b>${period}</b> · ${fa(nodes.length)} نفر · ${fa(edges.size)} پیوند مستقیم</div>
${nodes.length?'':'<p class="empty">در این بازه دورهٔ مشترکی ثبت نشده است.</p>'}
<div class="net" style="${nodes.length?'':'display:none'}"><div style="overflow:auto"><div style="position:relative;margin:auto;width:${size+100}px;height:${size}px"><svg style="margin-left:50px;direction:ltr;position:absolute;left:0" width="${size}" height="${size}">${[...edges.values()].map(({u,v,rs})=>`<line x1="${u.l}" y1="${u.t}" x2="${v.l}" y2="${v.t}" stroke="#78afa7" stroke-width="${Math.min(12,rs.length*3)}" onclick="showConnections(${u.x.id},${v.x.id})"><title>${esc(rs.map(r=>r.title).join('، '))}</title></line>`).join('')}</svg>${nodes.map(v=>`<button class="${core.has(v)?'central':''}" style="left:${v.l+50}px;top:${v.t}px" onclick="showConnections(${v.x.id})">${face(v.x)}${esc(v.x.name)}</button>`).join('')}</div></div><aside><h2>هستهٔ ارتباطی</h2>
${core.size?'<b>'+[...core].map(v=>esc(v.x.name)).join('، ')+'</b><p>در این هسته، هر عضو با دست‌کم '+fa(k)+' نفر دیگر از همین هسته ارتباط دارد.</p>':'<p>گروهی که هر عضو آن با دست‌کم دو عضو دیگر مرتبط باشد پیدا نشد.</p>'}
<p>هر دورهٔ مشترک که حتی یک سال با بازه هم‌پوشانی دارد، بین شرکت‌کنندگان پیوند ایجاد می‌کند. این شاخص به تنهایی نشان‌دهندهٔ نفوذ تاریخی نیست.</p>
<h3>تعداد افراد مرتبط</h3>
${nodes.map(v=>`<button class="${core.has(v)?'central':''}" onclick="showConnections(${v.x.id})">${esc(v.x.name)}<span class="space"></span>${fa(v.n)}</button>`).join('')}
</aside></div><section class="pairs"><h2>ارتباط‌های ثبت‌شده</h2>${[...edges.values()].map(({u,v,rs})=>`<button onclick="showConnections(${u.x.id},${v.x.id})"><b>${esc(u.x.name)} و ${esc(v.x.name)}</b><small>${rs.map(r=>esc(r.title)+' ('+range(r)+')').join('، ')}</small></button>`).join('')}</section></article>`
}
function showConnections(a,b){modal(esc(person(a).name)+(b?' و '+esc(person(b).name):''),cards(p.records.filter(r=>r.ids.includes(a)&&(!b||r.ids.includes(b))&&included(r))))}
function modal(title,body,submit,del){
dlg.innerHTML=`<div class="flex"><h2>${title}</h2><span class="space"></span>${btn('x','','dlg.close()','plain','بستن')}</div><form>${body}<p id="error"></p>${submit?'<div class="flex">'+(del?btn('trash-2','حذف','removeItem()','danger'):'')+'<span class="space"></span><button class="primary">تأیید و ذخیره</button></div>':''}</form>`
if(!dlg.open)dlg.showModal();dlg.scrollTop=0
icons()
window.removeItem=()=>{if(confirm(del.warning||'حذف شود؟')){del();finish()}}
$('dialog form').onsubmit=async e=>{e.preventDefault();if(!submit)return;let f=Object.fromEntries(new FormData(e.target));try{if(await submit(f)!==false)finish()}catch(err){$('#error').textContent=err.message}}
}
function finish(){dlg.close();draw();save()}
function input(label,key,val='',optional=false){return `<label>${label}<input name="${key}" ${["birth","death","a","b","y"].includes(key)?'inputmode="numeric"':''} value="${esc(["birth","death","a","b","y"].includes(key)?fa(val):val)}" ${optional?'':'required pattern=".*\\S.*"'}></label>`}
function num(s){let n=Number(String(s).replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)%16));if(!Number.isInteger(n)||n<1||n>9999)throw Error('سال شمسی معتبر وارد کنید.');return n}
function dates(){modal('بازهٔ نمایش به شمسی',input('سال انتخابی','y',year)+input('از','a',start)+input('تا','b',start+span-1),f=>{let a=num(f.a),b=num(f.b);if(b<a||b-a>=300)throw Error('بازه باید بین ۱ تا ۳۰۰ سال باشد.');move(Math.min(b,Math.max(a,num(f.y))),a,b-a+1)})}
function checks(ids){return '<div class="checks">'+p.people.map(x=>`<label><input type="checkbox" value="${x.id}" ${ids.includes(x.id)?'checked':''}>${esc(x.name)}</label>`).join('')+'</div>'}
const checked=()=>[...dlg.querySelectorAll(':checked')].filter(e=>e.type==='checkbox').map(e=>Number(e.value))
function filters(){modal('فیلتر اشخاص','برای نمایش همه، انتخاب‌ها را خالی بگذارید.'+checks(filter),()=>filter=checked())}
const notes=x=>`<label>یادداشت و توضیحات<textarea name="note">${esc(x.note)}</textarea></label>`+input('منبع، شماره صفحه یا پیوند','source',x.source,true)
function editPerson(i=-1){
let x=p.people[i]||{id:Math.max(0,...p.people.map(x=>x.id))+1}
let portrait={photo:x.photo,avatar:x.avatar}
modal(i<0?'افزودن شخص':'پروندهٔ شخص',portraitUI(portrait)+input('نام و نام خانوادگی','name',x.name)+'<div class="flex">'+input('سال تولد شمسی','birth',x.birth)+input('سال درگذشت (اختیاری)','death',x.death||'',true)+'</div>'+notes(x)+(i>=0?'<h3>فعالیت‌ها</h3>'+cards(p.records.filter(r=>r.ids.includes(x.id))):''),async f=>{
let birth=num(f.birth),death=f.death?num(f.death):null
if(death&&death<birth||p.records.some(r=>r.ids.includes(x.id)&&(r.a<birth||death&&r.b>death)))throw Error('سال‌ها با طول زندگی یا فعالیت‌ها سازگار نیستند.')
Object.assign(x,f,{birth,death,...portrait});if(i<0){p.people.push(x);filter=[]}
},i<0?null:Object.assign(()=>{p.people.splice(i,1);filter=[];p.records=p.records.filter(r=>{if(!r.ids.includes(x.id))return true;r.ids=r.ids.filter(id=>id!==x.id);return r.ids.length})},{warning:'این شخص و تمام فعالیت‌های انفرادی او حذف و نامش از دوره‌های مشترک برداشته شود؟'}))
setupPortrait(portrait)
}
function editRecord(i=-1){
let r=p.records[i]||{a:year,ids:[],kind:tab===3||!p.people.length?'رویداد شاخص':'فعالیت'}
modal(i<0?'ثبت دوره یا رویداد':'جزئیات دوره یا رویداد',`<label>نوع ثبت<select name="kind" onchange="$('#members').hidden=this.value!=='فعالیت'">${['فعالیت','رویداد شاخص','شرایط سیاسی','شرایط اجتماعی','فضای فرهنگی'].map(k=>'<option '+(r.kind===k?'selected':'')+'>'+k+'</option>').join('')}</select></label>`+input('عنوان','title',r.title)+'<div class="flex">'+input('شروع شمسی','a',r.a)+input('پایان (برای تک‌سال خالی بماند)','b',r.b,true)+'</div><div id="members" '+(r.kind==='فعالیت'?'':'hidden')+'>افراد حاضر در این دوره'+checks(r.ids)+'</div>'+notes(r),f=>{
let ids=f.kind==='فعالیت'?checked():[],a=num(f.a),b=f.b?num(f.b):a
if(b<a)throw Error('سال پایان قبل از شروع است.')
if(f.kind==='فعالیت'&&!ids.length)throw Error('حداقل یک نفر را انتخاب کنید.')
if(ids.some(id=>person(id).birth>a||person(id).death&&person(id).death<b))throw Error('دوره خارج از طول زندگی یکی از افراد است.')
Object.assign(r,f,{ids,a,b});if(i<0)p.records.push(r);if(i<0||year<a||year>b)move(a);if(tab!==1)tab=0;filter=[]
},i<0?null:()=>p.records.splice(i,1))
}
async function browseFolder(button){
 const field=$('#location')
 button.disabled=true
 try{
 const r=await fetch('/folder',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
 if(!r.ok)throw Error()
 const dir=await r.json()
 if(dir)field.value=dir
 }catch{if(field.isConnected)$('#error').textContent='مسیر کامل پوشه را وارد کنید.'}
 finally{button.disabled=false}
}
function project(rename=false,i=db.current){
 const x=db.projects[i],home=document.body.classList.contains('home')
 if(rename&&x.offline)return alert('فایل پروژه در دسترس نیست.')
 modal(rename?'تغییر نام پروژه':'پروژهٔ جدید',input('نام پروژه','name',rename?x.name:'')+(rename?(x.external?'<small dir="ltr">'+esc(x.external)+'</small>':''):`<label for="location">محل ذخیرهٔ پروژه</label><div class="flex folder"><input required id="location" name="location" dir="ltr" placeholder="مسیر کامل پوشه">${btn('folder-open','انتخاب پوشه','browseFolder(this)')}</div><small>فایل پروژه همراه تصاویر در این پوشه ذخیره می‌شود.</small>`),async f=>{
 const before=x?.name,index=rename?i:db.projects.length
 const form=$('dialog form')
 if(form.dataset.busy)return false
 form.dataset.busy='1'
 if(rename)x.name=f.name.trim()
 else db.projects.push({name:f.name.trim(),people:[],records:[],newFolder:f.location.trim()})
 try{await persist(index)}
 catch(e){if(rename)x.name=before;else db.projects.pop();delete form.dataset.busy;throw e}
 dlg.close()
 if(!rename)choose(index)
 else if(home)searchProjects($('input[type=search]').value)
 else draw()
 return false
 })
}
function files(){modal('پرونده‌های پژوهش','<div class="files">'+btn("house","صفحهٔ شروع","showHome()")+db.projects.map((x,i)=>btn('folder',esc(x.name),'choose('+i+');finish()',x===p?'primary':'')).join('')+btn('folder-plus','پروژه جدید','project()')+btn('pencil','تغییر نام پروژه جاری','project(true)')+'<hr>'+btn('download','پشتیبان کامل JSON با تصاویر','download(false)')+btn('file-text','گزارش متنی برای ChatGPT','download(true)')+btn('upload','بازیابی JSON به عنوان پروژه جدید', "$('#importer').click()")+'</div>')}
function download(txt){
let data=[p.name+(p.sample?' (نمونه فرضی)':''),'همه سال‌ها هجری شمسی هستند. سن تقریبی در سال '+fa(year),...p.people.map(x=>[x.name,'تولد '+x.birth,x.death?'درگذشت '+x.death:'',age(x),x.note,x.source].filter(Boolean).join(' | ')),...p.records.slice().sort((a,b)=>a.a-b.a).map(r=>[range(r),r.kind,r.title,names(r),r.note,r.source].filter(Boolean).join(' | '))].join('\n')
if(window.macExport)return window.macExport(p.name+(txt?'.txt':'.json'),txt?data:JSON.stringify({...p,external:undefined,calendar:'Solar Hijri'},null,2))
let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt?data:JSON.stringify({...p,external:undefined,calendar:'Solar Hijri'},null,2)],{type:txt?'text/plain':'application/json'}));a.download=p.name+(txt?'.txt':'.json');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('#importer').onchange=async e=>{
try{let q=JSON.parse(await e.target.files[0].text());if(!Array.isArray(q.people)||!Array.isArray(q.records)||q.people.some(x=>!Number.isSafeInteger(x.id)||typeof x.name!=='string'||x.photo&&!/^data:image\/jpeg;base64,/.test(x.photo)||x.avatar&&!Number.isInteger(x.avatar))||q.records.some(r=>!Array.isArray(r.ids)||r.ids.some(id=>!q.people.some(x=>x.id===id))||!Number.isInteger(r.a)||!Number.isInteger(r.b)))throw Error()
for(let k of ['start','span','year'])if(!Number.isInteger(q[k]))delete q[k]
for(const key of ['newFolder','external','offline','projectId'])delete q[key];q.name+=' (بازیابی)';choose(db.projects.push(q)-1);finish()
}catch{alert('پشتیبان معتبر نیست.')}e.target.value=''
}
fetch('/data').then(r=>r.json()).then(data=>{db=data||{current:0,projects:[sample()]};showHome();saved()}).catch(()=>$('#status').textContent='خطا در خواندن پرونده')

let dragging=false
function scrub(e){
 const axis=$('.axis')
 if(!axis||!dragging)return
 let rect=axis.getBoundingClientRect(),y=start+Math.max(0,Math.min(span-1,Math.floor((e.clientX-rect.left)/rect.width*span)))
 if(year!==y)move(y)
}
document.addEventListener('pointerdown',e=>{if(e.target.closest('.axis')){e.preventDefault();dragging=true;scrub(e)}})
document.addEventListener('pointermove',scrub)
for(let type of ['pointerup','pointercancel'])document.addEventListener(type,()=>dragging=false)



function portraitUI(x){
 return `<div class="portrait"><button type="button" id="avatar" title="ویرایش تصویر">${face(x)}${ic('camera')}</button><input id="photo" type="file" accept="image/*" hidden><div class="flex"><button type="button" class="plain" id="replacePhoto">انتخاب عکس</button><button type="button" class="plain" id="clearPhoto">حذف عکس</button></div></div>`
}
function setupPortrait(portrait){
 const picker=$('#photo'),avatar=$('#avatar'),clear=$('#clearPhoto')
 let original=portrait.photo
 function refresh(){
  avatar.querySelector('img').src=portrait.photo||(portrait.avatar?portrait.avatar+'.svg':'unknown.svg')
  clear.hidden=!portrait.photo&&!portrait.avatar
  $('#replacePhoto').textContent=clear.hidden?'انتخاب عکس':'تغییر عکس'
 }
 refresh()
 clear.onclick=()=>{original=portrait.photo=portrait.avatar=null;refresh()}
 $('#replacePhoto').onclick=()=>picker.click()
 avatar.onclick=()=>original?openCrop(original):picker.click()
 picker.onchange=()=>{if(picker.files.length)openCrop(picker.files[0]);picker.value=''}
 async function openCrop(source){
 let img
 try{img=await createImageBitmap(typeof source==='string'?await (await fetch(source)).blob():source)}
 catch{$('#error').textContent='امکان خواندن عکس وجود ندارد. تصویر دیگری انتخاب کنید.';return}
 if(!avatar.isConnected||!dlg.open){img.close();return}
 const box=document.createElement('dialog')
 box.className='crop'
 box.innerHTML=`<h2>تنظیم تصویر</h2><p>عکس را بکشید تا بخش دلخواه در دایره قرار بگیرد.</p><canvas width="480" height="480"></canvas><div class="flex scale">${ic('zoom-out')}<input type="range" min="1" max="5" step=".01" value="1" aria-label="بزرگ‌نمایی">${ic('zoom-in')}</div><div class="flex"><button type="button" class="cancel">انصراف</button><span class="space"></span><button type="button" class="primary">تأیید برش</button></div>`
 document.body.append(box)
 icons()
 box.showModal()
 const c=box.querySelector('canvas'),ctx=c.getContext('2d'),slider=box.querySelector('input')
 let x=img.width/2,y=img.height/2,side,drag
 function paint(){
  side=Math.min(img.width,img.height)/Number(slider.value)
  x=Math.max(side/2,Math.min(img.width-side/2,x))
  y=Math.max(side/2,Math.min(img.height-side/2,y))
  ctx.fillStyle='white';ctx.fillRect(0,0,480,480)
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(img,x-side/2,y-side/2,side,side,0,0,480,480)
 }
 paint()
 slider.oninput=paint
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);drag=e}
 c.onlostpointercapture=()=>drag=null
 c.onpointermove=e=>{if(!drag)return
  x-=(e.clientX-drag.clientX)*side/c.clientWidth
  y-=(e.clientY-drag.clientY)*side/c.clientHeight
  drag=e;paint()
 }
 c.onwheel=e=>{e.preventDefault();slider.value=Number(slider.value)-Math.sign(e.deltaY)*.1;paint()}
 box.querySelector('.cancel').onclick=()=>box.close()
 box.querySelector('.primary').onclick=()=>{
  portrait.photo=c.toDataURL('image/jpeg',.9);portrait.avatar=null;original=source;refresh();box.close()
 }
 box.onclose=()=>{img.close();box.remove()}
 }
}
document.addEventListener('input',e=>{
 const field=e.target
 if(!field.matches('input[inputmode=numeric]'))return
 const a=field.selectionStart,b=field.selectionEnd
 const digits=fa(field.value.replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632))
 if(digits!==field.value){field.value=digits;field.setSelectionRange(a,b)}
})
function yearAvatars(rows){
 const ids=new Set(p.records.filter(active).flatMap(r=>r.ids))
 const buttons=rows.filter(x=>ids.has(x.id)).map(x=>`<button title="${esc(x.name)}" aria-label="${esc(x.name)}" onclick="yearDetails(${x.id})">${face(x)}</button>`).join('')
 return '<div class="yearFaces">'+(buttons||'<small>برای افراد این فهرست فعالیتی ثبت نشده است.</small>')+'</div>'
}
function yearDetails(id){
 const x=person(id)
 const entries=p.records.filter(r=>active(r)&&r.ids.includes(id)).sort((a,b)=>a.a-b.a)
 modal(esc(x.name)+' در سال '+fa(year),`<div class="flex yearProfile">${face(x)}${age(x)}</div>`+entries.map(r=>`<section class="yearItem"><small>${range(r)}</small><h3>${esc(r.title)}</h3>${r.ids.length>1?'<p>همراه با '+esc(r.ids.filter(i=>i!==id).map(i=>person(i).name).join('، '))+'</p>':''}<div>${esc(r.note)}</div>${r.source?'<p>منبع‌ پژوهش‌ '+esc(r.source)+'</p>':''}${btn('pencil','ویرایش','editRecord('+p.records.indexOf(r)+')','plain')}</section>`).join(''))
}
function orderedPeople(){
 const rank=new Map((Array.isArray(p.rowOrder)?p.rowOrder:[]).map((id,i)=>[id,i]))
 return [...p.people].sort((a,b)=>(rank.get(a.id)??Infinity)-(rank.get(b.id)??Infinity))
}
function reorderRows(nodes,from,to){
 if(from===to||from<0||to<0)return
 const visible=nodes.map(n=>Number(n.dataset.id)),ids=new Set(visible)
 visible.splice(to,0,visible.splice(from,1)[0])
 let i=0
 p.rowOrder=orderedPeople().map(x=>ids.has(x.id)?visible[i++]:x.id)
 draw();save()
}
document.addEventListener('dragstart',e=>{if(e.target.closest('.lifeRow .name'))e.preventDefault()})
document.addEventListener('keydown',e=>{
 if(!e.altKey||!e.target.closest('.lifeRow .name')||!['ArrowUp','ArrowDown'].includes(e.key))return
 e.preventDefault()
 const rows=[...document.querySelectorAll('.lifeRow')],from=rows.indexOf(e.target.closest('.lifeRow'))
 const to=from+(e.key==='ArrowUp'?-1:1)
 if(rows[to]){reorderRows(rows,from,to);document.querySelectorAll('.lifeRow .name')[to].focus()}
})
document.addEventListener('pointerdown',e=>{
 const button=e.target.closest('.lifeRow .name')
 if(!button||e.button!==0||!e.isPrimary)return
 const rows=[...document.querySelectorAll('.lifeRow')],row=button.closest('.lifeRow'),from=rows.indexOf(row)
 if(rows.length<2)return
 let moving=false,to=from,frame=0,y=e.clientY,edgeSince=0
 button.setPointerCapture(e.pointerId)
 function locate(){
  const target=rows.findIndex(r=>r.getBoundingClientRect().bottom>y)
  to=target<0?rows.length-1:target
  rows.forEach((r,i)=>{
   r.classList.toggle('dropAbove',i===to&&to<from)
   r.classList.toggle('dropBelow',i===to&&to>from)
  })
 }
 function scrollEdge(){
  let dy=y<55?-12:y>innerHeight-55?12:0
  if(!dy)edgeSince=0;else if(!edgeSince)edgeSince=performance.now();else if(performance.now()-edgeSince>220){window.scrollBy(0,dy);locate()}
  frame=requestAnimationFrame(scrollEdge)
 }
 button.onpointermove=ev=>{
  y=ev.clientY
  if(!moving&&Math.abs(y-e.clientY)<6)return
  if(!moving){moving=true;row.classList.add('lifting');scrollEdge()}
  locate()
 }
 function end(ev){
  button.onpointermove=button.onpointerup=button.onpointercancel=button.onlostpointercapture=null
  cancelAnimationFrame(frame)
  if(!moving)return
  rows.forEach(r=>r.classList.remove('lifting','dropAbove','dropBelow'))
  const stop=click=>{click.preventDefault();click.stopImmediatePropagation()}
  button.addEventListener('click',stop,true)
  setTimeout(()=>button.removeEventListener('click',stop,true),0)
  if(ev.type==='pointerup')reorderRows(rows,from,to)
 }
 button.onpointerup=button.onpointercancel=button.onlostpointercapture=end
})
