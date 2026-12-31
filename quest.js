const worlds=['Passion','Creation','Adventure','Awakening','Together'],icons=['♨','⚡','✧','◉','☀'],colors=['#b74427','#087763','#295c9b','#6841cb','#956016'],places=['火の峰','翡翠の森','星の書庫','紫電の城','陽だまりの丘'],skills=['情熱','創造力','知恵','勇気','優しさ','生命力'],types=['物語','贈られた言葉','原点','成功体験','写真','発見','未来の手紙'],prompts=['何に全力を注いだ？','何を形にした？','どんな世界を知った？','勇気を出せた瞬間は？','誰のどんなところに心を動かされた？'],tips=['小さな一歩をもう一度。','前提を一つ疑って、形にしよう。','新しいページを開こう。','今できる一手を選ぼう。','今日は誰の可能性を信じたい？']
pages.splice(0,5,'ホーム','クエスト','宝物','日誌','成長')
let q,month='',selected='',deck=0,pos=0,recover='',scene='',draft=[],filterMode='',randomList=[]
const $=id=>document.getElementById(id),E=esc,B=(label,action,c='')=>`<button type=button class="${c}" onclick="${action}">${label}</button>`,options=(a,v)=>a.map(x=>`<option ${x==v?'selected':''}>${E(x)}</option>`).join(''),field=(n,l,v='',type='text',attr='')=>`<label>${l}<input name="${n}" type="${type}" value="${E(v)}" ${attr}></label>`,area=(n,l,v='')=>l+'<textarea rows=3 name="'+n+'">'+E(v)+'</textarea>',sel=(n,l,a,v)=>l+'<select name="'+n+'">'+options(a,v)+'</select>',uid=()=>Date.now()+'-'+Math.random(),hour=()=>new Date().getHours()
function init(){
q=s.quest??={mode:4,items:[],ideas:[],journal:{},done:{},main:{},events:[],rules:['朝|06:00|カーテンを開ける、水を飲む、名場面、気分を記録、今日の主役を選ぶ、読書5分','集中|09:00|クエストを選ぶ、名場面、成果を決める、連絡確認の予定、スマホを置く、集中開始','夜|19:00|疲労を確認、名場面、充電、読書か散歩、日誌、明日の一歩'].map(r=>{let [name,time,list]=r.split('|');return {name,time,list:list.split('、'),days:'0123456'}})}
selected=today;month=today.slice(0,7)
}
const active=()=>s.tasks.find(t=>t.id===q.main[today])||s.tasks.find(t=>!has(today,t))||s.tasks[0],events=d=>q.events.filter(e=>e.d===d),openItem=x=>!x.date||x.date<=today
function settings(){form('旅の設定',B('☁ Google Drive 同期','driveSync.panel()','wide active')+field('hero','主人公',q.hero||'旅人')+field('pet','相棒',q.pet||'ルミ')+area('vision','人生の目標',q.vision)+sel('theme','外観',['自動','ライト','ダーク'],q.theme)+sel('tone','相棒の話し方',['おまかせ','優しく','厳しく','仲間'],q.tone)+B('期間・バックアップ・取り込み →','prefs()'),v=>Object.assign(q,v))}
function popup(title,html){form(title,html,()=>{});editor.lastElementChild.remove()}
function choose(i){q.mode=i;save()}
function render(){
if(!q)return
original()
let base=screenArea.innerHTML,m=q.mode,h=hour(),all=Object.values(s.log).flat(),runs=q.events.filter(e=>e.min&&e.reason&&!e.rest&&e.min>=5),xp=sum(all)+runs.length*10,lv=1+Math.floor(xp/300),t=active(),j=q.journal[day(-1)],pet=E(q.pet||'ルミ'),due=q.items.filter(x=>x.date&&openItem(x)&&!x.read),tone=q.tone
document.body.classList.toggle('dark',q.theme==='ダーク'||(!q.theme||q.theme==='自動')&&matchMedia('(prefers-color-scheme:dark)').matches)
document.body.style.setProperty('--a',colors[m])
document.body.style.setProperty('--sky','hue-rotate('+([0,113,200,260,24][m]+(h<6||h>=19?210:h<11?330:0))+'deg) brightness('+(h<6||h>=19?.63:h<11?1.2:1)+')')
let modes='<div class=modes>'+worlds.map((w,i)=>B('<b>'+icons[i]+'</b>'+w,'choose('+i+')',i===m?'primary':'')).join('')+'</div>'
let hero=screenArea.querySelector('.hero')
if(hero){
hero.querySelector('h1').innerHTML='Lv. '+lv+'　'+E(q.title||q.hero||'旅人')
hero.querySelector('i').style.width=xp%300/3+'%'
hero.lastChild.innerHTML=hero.lastChild.innerHTML.replace(/^\d+/,xp%300)
hero.innerHTML+=panorama(m,q.land)+'<br><small>'+places[m]+' ・ '+pet+' Lv.'+lv+'</small><svg class=pet viewBox="0 0 14 13" shape-rendering="crispEdges"><path fill="'+(lv>=3?'#ffda78':'#fff4cc')+'" d="M2 1h2v2h6V1h2v4h2v5h-2v2H2v-2H0V5h2z"/><path fill="#25213b" d="M3 6h2v2H3zm6 0h2v2H9zM6 9h2v1H6z"/></svg>'
}
let advice=s.rest[today]||tone==='優しく'||(!tone||tone==='おまかせ')&&Number(q.journal[today]?.energy)>0&&q.journal[today]?.energy<=2?'休んでから、できる分だけでいいよ。':tone==='厳しく'||tone!=='仲間'&&m===3?E(q.custom?.challenge||tips[3]):tone==='仲間'?'一緒に行こう！ '+tips[m]:tips[m]
let focus=B(q.timer?'◷ 集中画面へ':'▶ 集中を開始','focusPlan()','primary')+B('↻ 立ち戻る','back()','active')
if(tab===0){
let section=screenArea.querySelector('section')
section.querySelector('.coach').insertAdjacentHTML('afterbegin','<b>'+pet+'　'+advice+'</b>')
section.insertAdjacentHTML('beforebegin',modes+(due.length?B('✉ 手紙が届きました','readItem('+q.items.indexOf(due[0])+')','wide active'):'')+`<article><div class=row><small>◆ MAIN QUEST　${E(q.hero||'旅人')}</small>${B('名場面を見る →','inspire()')}</div><h2>${E(t?.name||'冒険を始めよう')}</h2><p>${E(j?.next||t?.goal||'今日の目標を追加しよう')}</p><div class=row>${focus}</div></article>`+rituals())
}else if(tab===1)screenArea.innerHTML='<article><small>LIFE VISION</small><h2>'+E(q.vision||'人生の目標を設定しよう')+'</h2>'+B('編集','settings()')+B('＋ クエスト','edit()')+'<div class=row>'+focus+'</div></article>'+base+pocket(),screenArea.querySelectorAll('.task').forEach((r,i)=>{let a=[...new Set(s.tasks.map(x=>x.goal))].flatMap(g=>s.tasks.filter(x=>x.goal===g))[i];r.insertAdjacentHTML('afterbegin',B(t===a?'★':'☆','q.main[today]='+a.id+';save()'));r.querySelector('b').insertAdjacentHTML('afterbegin',a.chapter?'<small>'+E(a.chapter)+'</small><br>':'')})
else if(tab===2){screenArea.innerHTML=library();listItems()}
else if(tab===3)screenArea.innerHTML=journal()
else{screenArea.innerHTML=statusView(all,runs,xp,lv)+base.replace('ステータス　'+sum(all),'ステータス　'+xp)+B('設定・バックアップ','prefs()','active')}
}
function rituals(){let now=new Date().toTimeString().slice(0,5),current=q.rules.map((r,i)=>[r,i]).filter(([r])=>r.days.includes(new Date().getDay())&&r.time<=now).sort((a,b)=>b[0].time.localeCompare(a[0].time))[0]?.[1]
return '<article><h2>今日のルーティン</h2>'+q.rules.map((r,i)=>{let k=today+i,a=q.done[k]||[];return `<details ${current===i?'open':''}><summary>${E(r.time+'　'+r.name)}　${a.length}/${r.list.length} ${r.days.includes(new Date().getDay())?'':'休み'}</summary>${r.list.map((x,n)=>`<label><input type=checkbox ${a.includes(n)?'checked':''} onchange="step(${i},${n})">${E(x)}</label><br>`).join('')}${B('30秒版','shortRun('+i+')')+B('編集','rule('+i+')')+B('日誌','writeDay()')}</details>`}).join('')+'</article>'}
function step(i,n){let k=today+i,a=q.done[k]??=[];q.done[k]=a.includes(n)?a.filter(x=>x!==n):[...a,n];persist();render();screenArea.querySelectorAll('details')[i].open=true}
function shortRun(i){popup('30秒の一歩',E(q.rules[i].list[0])+B('できた','modal.close();if(!q.done[today+'+i+']?.includes(0))step('+i+',0)','primary'))}
function rule(i){let r=q.rules[i];form('ルーティン',field('name','名前',r.name)+field('time','開始',r.time,'time','required')+field('days','曜日（日曜0〜土曜6）',r.days,'text','pattern="[0-6]*"')+area('list','1行に1つ、上から実施',r.list.join('\n')),v=>{v.list=v.list.trim().split('\n');q.rules[i]=v;delete q.done[today+i]})}
const reasons=['新しいアイデア','SNSを見ていた','連絡が気になる','別の仕事','やる気が出ない','何から始める？','疲れた','喝がほしい','原点に戻る']
function persist(){try{localStorage.setItem(key,JSON.stringify(s));driveSync.changed()}catch{alert('空き容量不足です。設定からバックアップしてください')}}
function pocket(){return '<article><h2>Idea Pocket</h2>'+B('＋ 一時保存','idea()')+q.ideas.map((x,i)=>x.closed?'':'<div class=card>'+E(x.text)+'<br><small>'+E(x.when)+'</small>'+B('完了','q.ideas['+i+'].closed=true;save()')+'</div>').join('')+'</article>'}
function idea(resume=false){form('Idea Pocket',field('text','あとで考えること','','text','required')+sel('when','いつ？',['夕方','明日','週末','未定'])+field('time','確認時刻（任意）','','time'),v=>{q.ideas.unshift({...v,d:today,when:v.when+' '+v.time});if(resume)setTimeout(()=>focusPlan(),50)})}
function back(){recover='';if(q.timer)return clockView();popup('今、どんな状態？',reasons.map((x,i)=>B(x,'route('+i+')','wide active')).join(''))}
function route(i){recover=reasons[i];q.events.push({d:today,reason:recover,h:hour()});persist()
if([0,2,3].includes(i))return idea(true)
if(i===6)return focusPlan(true)
if([1,4,7,8].includes(i)){choose(i===7?3:i===8?4:0);return inspire(true)}
focusPlan()}
function focusPlan(rest=false){
if(q.timer)return clockView()
form(rest?'休憩':'集中の準備',(!rest?'<p>'+E(recover)+'　'+tips[q.mode]+'</p>'+field('task','今回のクエスト',active()?.name||'自由課題')+field('goal','まず何をする？',recover==='やる気が出ない'?'2分だけ始める':'','text','placeholder="資料を開く"')+field('check','次の連絡確認','','time'):'散歩・水分補給・目を休める')+field('min','時間（分）',rest?10:recover?5:25,'number','required min=1 max=240'),v=>{q.timer={...v,min:+v.min,start:Date.now(),h:hour(),reason:recover,rest,scene};scene='';recover='';setTimeout(clockView,30)})
editor.lastElementChild.textContent='開始'}
function clockView(){let a=q.timer;if(!a)return
popup(a.rest?'休憩中':E(a.task),'<p>'+E(a.goal||'')+'</p><div class=clock id=clock></div><p>'+E(a.check?'連絡確認 '+a.check:'')+'</p>'+B('終了して記録','finish()','primary')+B('中止','if(confirm("記録せず終了？")){delete q.timer;modal.close();save()}'));tick()}
function tick(){if(!$('clock')||!q.timer)return;let sec=Math.max(0,Math.ceil((q.timer.start+q.timer.min*60000-Date.now())/1000));$('clock').textContent=sec?Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'):'完了！'}
setInterval(tick,500)
function finish(){let a=q.timer;if(!a)return;let min=Math.min(a.min,Math.floor((Date.now()-a.start)/60000));q.events.push({...a,min,d:day()});delete q.timer;modal.close();save()
if(a.rest){recover=a.reason;focusPlan()}else popup('記録しました',min+'分 '+(a.reason&&min>=5?'復帰成功 +10 XP':'')+B('日誌へ','modal.close();go(3)'))}
const week=()=>Array.from({length:7},(_,i)=>day(i-6)),minutes=a=>a.reduce((n,e)=>n+(e.rest?0:e.min||0),0)
function report(d){let a=events(d),f=a.filter(x=>x.reason&&x.min>=5&&!x.rest).length
return '達成 '+logs(d).length+'件　集中 '+minutes(a)+'分　読書 '+(Number(q.journal[d]?.book)||0)+'分\n復帰 '+f+'回　発想 '+q.ideas.filter(x=>x.d===d).length+'件　+'+(sum(logs(d))+10*f)+' XP'}
function journal(){
let j=q.journal[selected]||{},a=week().flatMap(events),f=a.filter(x=>x.min&&!x.rest),top=(arr,key)=>{let o=new Map;for(let x of arr)if(x[key]!=null&&x[key]!=='')o.set(x[key],(o.get(x[key])||0)+(key==='h'?x.min:1));return E([...o].sort((a,b)=>b[1]-a[1])[0]?.[0]??'—')},n=new Date(month+'-01T12:00'),count=new Date(n.getFullYear(),n.getMonth()+1,0).getDate()
return '<article><div class=row>'+B('‹','move(-1)')+'<h2>'+month+'</h2>'+B('›','move(1)')+'</div><div class=grid>'+[...'日月火水木金土'].map(x=>'<center>'+x+'</center>').join('')+'<i></i>'.repeat(n.getDay())+Array.from({length:count},(_,i)=>{let d=month+'-'+String(i+1).padStart(2,'0');return B(i+1+(logs(d).length||s.notes[d]||q.journal[d]?'•':''),"selected='"+d+"';render()",d===selected?'primary':'')}).join('')+'</div><h2>'+selected+(s.rest[selected]?' 休息日':'')+'</h2><p>'+report(selected)+'</p>'+B('振り返りを書く','writeDay(selected)','primary')+'<p>'+logs(selected).map(x=>E(x.name)).join(' ・ ')+'</p><p>'+E([j.mood,j.energy?'元気 '+j.energy+' / 充実 '+j.ful+' / 自己評価 '+j.self:'',j.prompt,j.reply,s.notes[selected],j.next?'明日 '+j.next:''].filter(Boolean).join('\n'))+'</p>'+(j.photo?B('写真を見る','showPhoto()'):'')+'</article><article><h2>直近7日間</h2><p>集中 '+minutes(f)+'分　達成 '+week().flatMap(logs).length+'件\n集中が長い開始時刻 '+top(f,'h')+' 時台\n中断のきっかけ '+top(a.filter(x=>x.min==null),'reason')+'\n復帰できた場面 '+top(f.filter(x=>x.min>=5),'reason')+'\n集中前に見た宝物 '+top(f,'scene')+'</p><p>'+E(week().map(d=>[d,...logs(d).map(x=>x.name),s.notes[d]].filter(Boolean)).filter(x=>x.length>1).map(x=>x.join(' ・ ')).join('\n'))+'</p>'+coach()+'</article>'}
function move(i){let d=new Date(month+'-01T12:00');d.setMonth(d.getMonth()+i);month=dayString(d).slice(0,7);render()}
function dayString(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function writeDay(d=today){let j=q.journal[d]||{},p=j.prompt||prompts[q.mode],levels=['','1','2','3','4','5']
form('冒険日誌 '+d,sel('mood','気分',['','😞','😕','😐','🙂','😆'],j.mood)+area('note','一言でもOK',s.notes[d])+field('next','明日の一歩',j.next)+'<details><summary>もう少し振り返る</summary>'+sel('energy','元気',levels,j.energy)+sel('ful','充実',levels,j.ful)+sel('self','自分を好きになれた？',levels,j.self)+field('book','読書（分）',j.book,'number','min=0 max=1440')+area('reply',E(p),j.reply)+'写真<input type=file accept="image/*" id=photo></details>',v=>{s.notes[d]=v.note;delete v.note;q.journal[d]={...j,...v,prompt:p};let file=$('photo').files[0];if(file)storeFile(file).then(id=>{q.journal[d].photo=id;save();release([j.photo])}).catch(failed);selected=d;month=d.slice(0,7)})}
async function showPhoto(){popup('写真','<img width="100%" id=pic>');await picture($('pic'),q.journal[selected].photo)}
function statusView(all,runs,xp,lv){
let ds=Object.keys(s.log).filter(d=>logs(d).length).sort(),counts=skills.map((x,i)=>all.filter(t=>(t.skill||skills[[1,2,5,0,2][cats.indexOf(t.cat)]])===x).length+(i===3?runs.length:0)),point=(i,r)=>[150+Math.sin(i*Math.PI/3)*r,130-Math.cos(i*Math.PI/3)*r],poly=rs=>rs.map((r,i)=>point(i,r).join(',')).join(' '),titles=['旅の始まり','冒険者','消えない炎','知の探求者',E(q.custom?.creative||'発明家'),'不屈の魂','何度でも立ち上がる者',E(q.custom?.journal||'記録の達人')],unlock=[true,all.length,ds.length>=30,counts[2]>=50,counts[1],runs.length>=30,ds.some((d,i)=>Date.parse(d)-Date.parse(ds[i-1])>=604800000),Object.keys(q.journal).length>=30]
return '<article><h2>'+E(q.hero||'旅人')+' ＆ '+E(q.pet||'ルミ')+'　Lv.'+lv+'</h2><small>旅の景色　'+['草原','湖畔','雪峰','星空','黄金の都'].map((x,i)=>lv>=i*2+1?B(x,'q.land='+i+';save()'):' Lv.'+(2*i+1)).join(' ')+'</small><svg viewBox="0 0 300 265" style="display:block;margin:auto;width:340px">'+[30,60,90].map(r=>'<polygon fill="none" stroke="#8885" points="'+poly(skills.map(()=>r))+'"/>').join('')+'<polygon fill="var(--a)" fill-opacity=".35" stroke="var(--a)" points="'+poly(counts.map(c=>6+c*84/Math.max(1,...counts)))+'"/>'+skills.map((x,i)=>'<text text-anchor="middle" font-size="12" fill="currentColor" x="'+point(i,116)[0]+'" y="'+(point(i,116)[1]+4)+'">'+x+' '+counts[i]+'</text>').join('')+'</svg><small>累計の行動回数 ・ 勇気には復帰も含む</small><h2>称号を装備</h2>'+titles.map((x,i)=>unlock[i]?B(x,'q.title=this.textContent;save()',q.title===x?'primary':''):'<p>◇ '+x+' ／ '+['','','30日活動','知恵50回','創造力1回','復帰30回','7日以上空け再開','日誌30日'][i]+'</p>').join('')+'</article>'}

const failed=()=>alert('読み書きできません。形式と空き容量をご確認ください。')
const ready=new Promise((resolve,reject)=>{let r=indexedDB.open('LifeQuestMedia',1);r.onupgradeneeded=()=>r.result.createObjectStore('media');r.onsuccess=()=>resolve(r.result);r.onerror=reject})
async function media(id,file){let d=await ready;return new Promise((resolve,reject)=>{let tx=d.transaction('media',file?'readwrite':'readonly'),store=tx.objectStore('media'),r=file?store.put(file,id):store.get(id);tx.oncomplete=()=>resolve(r.result);tx.onabort=reject})}
async function storeFile(file){let id=uid();await media(id,file);return id}
async function picture(el,id){try{let f=await media(id);if(!el.isConnected)return;let url=URL.createObjectURL(f);el.src=url;el.onload=el.onerror=()=>URL.revokeObjectURL(url)}catch{el.alt='画像なし'}}
function library(){return '<article><div class=row><h2>Treasure ・ '+q.items.length+'</h2>'+B('＋ 登録','treasure()','primary')+'</div><input id=searchBox placeholder="タイトル・タグ・気分で検索" oninput="listItems()"><div class=row><select id=modeFilter onchange="listItems()">'+options(['全モード',...worlds])+'</select><select id=kind onchange="listItems()">'+options(['すべて',...types])+'</select></div><label><input type=checkbox id=star onchange="listItems()">お気に入り</label>'+B('↝ シャッフル','shuffle()')+B('取り込み','prefs()')+'<div id=items></div></article>'}
function listItems(){
randomList=[];$('items').innerHTML=q.items.map((x,i)=>{
if(!openItem(x))return '<p>✉ '+E(x.date)+' に開封'+B('削除','dropItem('+i+')')+'</p>'
if($('star').checked&&!x.fav||$('modeFilter').selectedIndex&&!x.modes.includes($('modeFilter').value)||$('kind').selectedIndex&&x.kind!==$('kind').value||![x.name,x.tags,x.note,x.task].join(' ').toLowerCase().includes($('searchBox').value.toLowerCase()))return ''
randomList.push(i);return '<div class="row card">'+(x.files.length?'<img id="cover'+i+'" loading=lazy>':'')+B(E(x.name)+'<br><small>'+E(x.kind+' ・ '+x.files.length+'枚　'+(x.tags||''))+'</small>','readItem('+i+')')+B(x.fav?'♥':'♡','fav('+i+')')+B('編集','treasure('+i+')')+'</div>'}).join('')||'<p>該当する宝物はありません。</p>'
for(let i of randomList)if($('cover'+i))picture($('cover'+i),q.items[i].files[0])}
function fav(i){q.items[i].fav=!q.items[i].fav;persist();listItems()}
function shuffle(){randomList=randomList.filter(i=>q.items[i]&&openItem(q.items[i]));if(!randomList.length)randomList=q.items.map((x,i)=>openItem(x)?i:-1).filter(i=>i>=0);if(randomList.length)readItem(randomList[Math.floor(Math.random()*randomList.length)])}
function treasure(i){
let x=q.items[i]||{modes:[worlds[q.mode]],files:[]};draft=[...x.files]
form('宝物',field('name','タイトル',x.name,'text','required')+sel('kind','種類',types,x.kind)+worlds.map(w=>'<label><input type=checkbox name="'+w+'" '+(x.modes.includes(w)?'checked':'')+'>'+w+'</label>').join('')+area('note','心に残った理由・本文',x.note)+field('tags','タグ・気分',x.tags)+sel('task','関連クエスト',['',...s.tasks.map(t=>t.name)],x.task)+sel('period','時間帯',['','朝','昼','夜'],x.period)+field('date','開封日（手紙など）',x.date,'date')+'画像を追加<input type=file multiple accept="image/*" onchange="draft.push(...this.files);this.value=\'\';order()"><div id=orderBox></div>'+(i!=null?B('削除','dropItem('+i+')'):'') ,()=>{})
order()
editor.onsubmit=async e=>{e.preventDefault();let v=Object.fromEntries(new FormData(editor)),files=[];editor.lastElementChild.disabled=true
try{for(let f of draft)files.push(typeof f==='string'?f:await storeFile(f))
let item={...x,...v,modes:worlds.filter(w=>v[w]),files};if(i==null)q.items.unshift(item);else q.items[i]=item;modal.close();save();release(x.files)}catch{failed()}finally{editor.lastElementChild.disabled=false}}}
let drag
function order(){$('orderBox').innerHTML=draft.map((f,i)=>'<div draggable=true ondragstart="drag='+i+'" ondragover="event.preventDefault()" ondrop="reorder(drag,'+i+')">'+(i+1)+' '+E(f.name||'保存済み '+f.slice(-4))+B('↑','reorder('+i+','+(i-1)+')')+B('↓','reorder('+i+','+(i+1)+')')+B('×','draft.splice('+i+',1);order()')+'</div>').join('')}
function reorder(i,j){if(j>=0&&j<draft.length){draft.splice(j,0,draft.splice(i,1)[0]);order()}}
function inspire(resume=false){let period=hour()<11?'朝':hour()<18?'昼':'夜',a=q.items.map((x,i)=>({i,x,w:Math.random()+(x.task&&x.task===active()?.name?3:0)+(x.period===period?2:0)})).filter(({x})=>openItem(x)&&x.modes.includes(worlds[q.mode])).sort((a,b)=>b.w-a.w)
if(a.length)return readItem(a[0].i)
popup(worlds[q.mode],'<p>'+E(q.mode===3&&q.custom?.challenge||tips[q.mode])+'</p>'+B('一歩進む','focusPlan()','primary')+B('宝物を登録','treasure()'))}
modal.addEventListener('close',()=>modal.classList.remove('reader'))
function readItem(i,n=0){let x=q.items[i];if(!x||!openItem(x))return
scene=x.name;x.read=true;persist();let l=x.files.length
popup(E(x.name),'<div class=row>'+B('‹ 前','flip(-1)')+(l?(n+1)+' / '+l:'')+B('次 ›','flip(1)')+B('集中へ','modal.classList.remove("reader");focusPlan()','active')+'</div>'+(l?'<img id=pageImage onclick="this.classList.toggle(\'zoom\')">':'')+'<p>'+E(x.note||'')+'</p>'+B('別の宝物','shuffle()'))
modal.classList.add('reader');modal.scrollTop=0;deck=i;pos=n
if(l){let el=$('pageImage'),start;picture(el,x.files[n]);el.ontouchstart=e=>start=e.touches[0].clientX;el.ontouchend=e=>{let dx=e.changedTouches[0].clientX-start;if(!el.className&&Math.abs(dx)>60)flip(dx<0?1:-1)}}}
function flip(k){if(q.items[deck]?.files[pos+k])readItem(deck,pos+k)}
async function backup(){
try{let ids=[...new Set([...q.items.flatMap(x=>x.files),...Object.values(q.journal).map(x=>x.photo).filter(Boolean)])],parts=[],sizes=[]
for(let id of ids){let f=await media(id);parts.push(f);sizes.push([id,f.size,f.type])}
let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({state:s,sizes})+'\n',...parts]));a.download='LifeQuest-'+today+'.lq';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}catch{failed()}}
async function loadFile(file){
if(!file)return
if(file.name.endsWith('.json'))return restore(file)
try{
let head=new Uint8Array(await file.slice(0,12000000).arrayBuffer()),off=head.indexOf(10)+1,{state,sizes,pack,custom}=JSON.parse(new TextDecoder().decode(head.slice(0,off)))
if(!Array.isArray(sizes)||sizes.some(([id,n,t])=>!Number.isSafeInteger(n)||n<0||typeof t!=='string')||off+sizes.reduce((n,x)=>n+x[1],0)!==file.size)throw Error()
let items=pack||state.quest.items
if(!items.every(x=>Array.isArray(x.files)&&Array.isArray(x.modes)&&typeof x.name==='string'))throw Error()
if(pack&&!confirm(pack.length+'件の宝物を追加しますか？'))return
let map=new Map();editor.insertAdjacentHTML('beforeend','<p id=progress>画像の取り込み中…</p>')
for(let [id,n,type] of sizes){map.set(id,await storeFile(file.slice(off,off+n,type)));off+=n;if($('progress'))$('progress').textContent=map.size+' / '+sizes.length+' 枚'}
for(let x of items)x.files=x.files.map(id=>map.get(id))
if(pack){if(custom)q.custom=custom;q.items.push(...pack.filter(x=>!q.items.some(y=>y.name===x.name)));modal.close();save();release([...map.values()]);go(2)}
else{for(let j of Object.values(state.quest.journal))if(j.photo)j.photo=map.get(j.photo);await restore(new Blob([JSON.stringify(state)]))}
}catch{failed()}}
init();render()

function panorama(m,land){
const dots=(n,color,y=0)=>Array.from({length:n},(_,i)=>'<rect x="'+(i*53%158)+'" y="'+(y+i*17%34)+'" width="1" height="1" fill="'+color+'"/>').join('')
const castle='<path fill="#211e39" d="M88 57V38h4V26l4-9 4 9v10h4V22l5-12 5 12v9h4v-6l3-7 3 7v11h6v-8l4-7 4 7v23z"/><path stroke="#ffda8a" stroke-dasharray="2 3" d="M96 28v11m13-15v14m12-10v10m13-7v9"/>'
const peaks='<path fill="#455074" d="M61 48L91 18l9 10 8-6 27 28z"/><path fill="#ffe9cf" d="M80 29l11-11 9 10 8-6 8 8-8-3-7 6-9-8z"/>'
let tree=Array.from({length:7},(_,i)=>'<path fill="#123432" transform="translate('+(90+i*11)+' '+(26+i*7%14)+')" d="M0 0l-6 13h3l-6 10h18L3 13h3z"/>').join('')
const details=[dots(33,'#ffb460',12),tree,dots(40,'white')+castle,castle,dots(18,'#ffe885',19)]
const lands=['','<path fill="#578ba2" d="M75 55h85v13H82z"/><path stroke="#bfedfc" stroke-dasharray="5 7" d="M80 59h80m-68 4h55"/>',peaks,dots(65,'#ffffbf'),castle.replace('#211e39','#9d5e2b')]
return '<svg aria-hidden="true" class=land viewBox="0 0 160 80" shape-rendering="crispEdges">'+details[m]+(lands[land]||'')+'<g transform="translate(108 49)"><path fill="#151329" d="M0 0h8v3h2v6H8v7h2v6H6v-5H3v5h-4v-6h2V8h-3V3h2z"/><path fill="#ffd899" d="M1 4h7v3H1z"/><path fill="#e66038" d="M0 8h9v2H1l-9 4 2-4z"/><path fill="#221827" d="M5 4h1v2H5z"/></g></svg>'
}
async function release(ids){
const used=new Set([...q.items.flatMap(x=>x.files),...Object.values(q.journal).map(x=>x.photo)])
let d=await ready,tx=d.transaction('media','readwrite')
for(let id of ids)if(id&&!used.has(id))tx.objectStore('media').delete(id)
}
function dropItem(i){
if(!confirm('画像も含めて削除しますか？'))return
let [x]=q.items.splice(i,1);modal.close();save();release(x.files)
}
