'use strict';
// Immutable snapshots form a history. Concurrent writes leave two heads for the next merge.
const driveSync=(()=>{
const root='https://www.googleapis.com/',scope=root+'auth/drive.appdata',prefix=key+'.drive.'
const get=k=>localStorage.getItem(prefix+k),set=(k,v)=>localStorage.setItem(prefix+k,v)
const json=JSON.stringify,eq=(a,b)=>json(a)===json(b),obj=v=>v&&typeof v==='object'&&!Array.isArray(v)
let token='',expires=0,busy=false,blocked=false,timeout,clientId='409730039809-qicu3hru2n2rvaul279h490advgi42pr.apps.googleusercontent.com',message=get('account')?'再接続してください':'端末内のみ'
const ids=v=>[...new Set([...v.quest.items.flatMap(x=>x.files),...Object.values(v.quest.journal).map(x=>x.photo).filter(Boolean)])]
function status(msg){
 message=msg
 for(const id of ['syncText','syncInfo'])if($(id))$(id).textContent=msg
}
function merge(base,a,b,resolve,path=''){
 if(eq(a,b)||eq(b,base))return a
 if(eq(a,base))return b
 if(path==='/start')return a<b?a:b
 if(path==='/since')return a
 if(obj(a)&&obj(b)){
  let out={}
  for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
   if(['__proto__','constructor','prototype'].includes(k))throw Error()
   let v=merge(base?.[k],a[k],b[k],resolve,path+'/'+k)
   if(v!==undefined)out[k]=v
  }
  return out
 }
 if(Array.isArray(a)&&Array.isArray(b)){
  if(path==='/quest/rules'&&a.length===b.length)return a.map((r,i)=>merge(base?.[i],r,b[i],resolve,path+'/'+i))
  if(/^\/quest\/done\//.test(path))return [...new Set([...a,...b])].filter(n=>!base?.includes(n)||a.includes(n)&&b.includes(n))
  if(path==='/tasks'||path.startsWith('/log/')||['/quest/items','/quest/events','/quest/ideas'].includes(path)){
   let index=list=>new Map((list||[]).map((x,i)=>[x.id??x.syncId??json(x),x]))
   let [old,left,right]=[base,a,b].map(index),out=[]
   for(const id of new Set([...left.keys(),...right.keys()])){
    let l=left.get(id),r=right.get(id)
    let v=path.startsWith('/log/')&&l&&r?l:merge(old.get(id),l,r,resolve,path+'/'+id)
    if(v!==undefined)out.push(v)
   }
   return out
  }
 }
 if(path.endsWith('/since'))return a<b?a:b
 return resolve(path,a,b)
}
function normalize(data){
 let v=structuredClone(data)
 delete v.quest.timer
 for(const k of ['events','ideas','items'])for(let x of v.quest[k])x.syncId??=crypto.randomUUID()
 return v
}
async function api(path,options={}){
 if(!token||Date.now()>=expires)throw Error('再接続してください')
 let r=await fetch(root+path,{...options,headers:{Authorization:'Bearer '+token,...options.headers},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(120000)})
 if(!r.ok){if(r.status===401)token='';throw Error(r.status===401?'再接続してください':'Drive エラー '+r.status)}
 return r
}
async function list(){
 let all=[],page=''
 do{
  let query=new URLSearchParams({spaces:'appDataFolder',q:"trashed=false and name contains 'lq21-'",fields:'nextPageToken,incompleteSearch,files(id,name,description,createdTime)',pageSize:'1000'})
  if(page)query.set('pageToken',page)
  let data=await (await api('drive/v3/files?'+query)).json()
  if(data.incompleteSearch)throw Error('一覧取得を再試行')
  all.push(...data.files);page=data.nextPageToken
 }while(page)
 return all
}
async function upload(name,data,parents=[]){
 const boundary=crypto.randomUUID(),type=data.type||'application/octet-stream'
 const meta={name,parents:['appDataFolder'],description:json(parents),mimeType:type}
 const body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',json(meta),'\r\n--'+boundary+'\r\nContent-Type: '+type+'\r\n\r\n',data,'\r\n--'+boundary+'--\r\n'],{type:'multipart/related; boundary='+boundary})
 return (await (await api('upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',body})).json()).id
}
const download=id=>api('drive/v3/files/'+encodeURIComponent(id)+'?alt=media')
async function images(v,files){
 let map=new Map(files.map(x=>[x.name,x.id])),refs=ids(v)
 for(let [i,id] of refs.entries()){
  let name='lq21-image-'+id,remote=map.get(name),local=await media(id)
  if(local&&remote)continue
  status('画像 '+(i+1)+' / '+refs.length)
  if(local)await upload(name,local)
  else if(remote)await media(id,await (await download(remote)).blob())
  else throw Error('画像が見つかりません')
 }
}
function conflict(path,a,b){
 if(!manual){blocked=true;throw Error('競合あり・手動で確認')}
 let short=v=>(json(v)??'削除').slice(0,300)
 let answer=prompt('同じ項目に変更があります '+path.slice(0,60)+'\n1 この端末　'+short(a)+'\n2 Drive　'+short(b)+'\n番号を入力。キャンセルで同期を保留')
 if(answer==='1')return a
 if(answer==='2')return b
 blocked=true;throw Error('競合を保留中')
}
async function historyView(){
 if(busy||!token)return
 try{
  const versions=(await list()).filter(x=>x.name==='lq21-state').sort((a,b)=>b.createdTime.localeCompare(a.createdTime))
  if(!modal.open)return
  popup('保存履歴','<p>以前の記録を画像込みのバックアップとして保存できます。</p><div id="versionList"></div>')
  for(const row of versions){
   let btn=document.createElement('button')
   btn.textContent=new Date(row.createdTime).toLocaleString('ja-JP')+' ↓'
   btn.className='wide active'
   btn.onclick=async()=>{
    btn.disabled=true
    try{
     let v=await (await download(row.id)).json()
     validateQuest(v)
     let parts=[],sizes=[]
     for(let id of ids(v)){
      let f=await media(id)
      if(!f){
       let image=(await list()).find(x=>x.name==='lq21-image-'+id)
       f=await (await download(image.id)).blob()
      }
      sizes.push([id,f.size,f.type]);parts.push(f)
     }
     let a=document.createElement('a')
     a.href=URL.createObjectURL(new Blob([json({state:v,sizes})+'\n',...parts]))
     a.download='LifeQuest-'+row.createdTime.slice(0,10)+'.lq'
     a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
    }catch{failed()}finally{btn.disabled=false}
   }
   $('versionList').append(btn)
  }
 }catch{failed()}
}
let manual=false
async function sync(user=false){
 if(busy||!token||!user&&(blocked||document.hidden||modal.open))return
 if(!navigator.onLine)return status('オフライン・端末に保存')
 busy=true;manual=user
 try{
  status('確認中…')
  const original=json(s),stored=localStorage.getItem(key)
  const guard=()=>{if(!token||json(s)!==original||stored!==localStorage.getItem(key)||modal.open)throw Error('変更あり・再試行待ち')}
  const files=await list(),history=files.filter(x=>x.name==='lq21-state')
  const parents=new Map(history.map(x=>[x.id,JSON.parse(x.description||'[]')]))
  const retired=new Set([...parents.values()].flat()),heads=history.map(x=>x.id).filter(id=>!retired.has(id)).sort()
  let last=get('last')
  if(last&&!parents.has(last))throw Error('同期元を確認できません')
  const memo=new Map()
  async function read(id){
   if(!id)return undefined
   if(!memo.has(id)){
    let data=await (await download(id)).json()
    validateQuest(data)
    memo.set(id,data)
   }
   return memo.get(id)
  }
  function lineage(id){
   let seen=new Set([id]);for(let v of seen)for(let x of parents.get(v)||[])seen.add(x)
   return seen
  }
  
  let value=normalize(s),known=lineage(last)
  if(!last&&heads.length&&user){
   await media('initial-local',new Blob([original]))
  }
  if(!last&&!user)throw Error('初回は手動で同期してください')
  if(!last&&heads.length){
   let remote=await read(heads[0])
   guard()
   let choice=prompt('初回同期　端末 '+s.tasks.length+'件 / Drive '+remote.tasks.length+'件\n1 両方を統合（変更が重なる項目は確認）\n2 Driveを使い端末の記録を置換（初期状態の端末向け）\nキャンセルで保留','1')
   if(choice==='2'){value=remote;known=lineage(heads[0])}
   else if(choice!=='1')throw Error('保留中')
  }
  for(let id of heads){
   let chain=lineage(id),base=[...chain].find(x=>known.has(x))
   let remote=await read(id)
   value=merge(await read(base),value,remote,conflict)
   for(let v of chain)known.add(v)
  }
  validateQuest(value)
  guard()
  let next=heads[0]
  if(heads.length!==1||!eq(value,await read(next))||last!==next||user)await images(value,files)
  guard()
  if(heads.length!==1||!eq(value,await read(next))){
   next=await upload('lq21-state',new Blob([json(value)],{type:'application/json'}),heads)
  }
  guard()
  if(q.timer)value.quest.timer=q.timer
  if(json(value)!==original||stored===null){
   await media('before-sync',new Blob([original]))
   guard()
   localStorage.setItem(key,json(value));s=value;q=s.quest;render()
  }
  set('last',next);set('time',new Date().toLocaleString('ja-JP'));blocked=false;status('同期済み')
 }catch(e){status(e.message||'同期保留')}finally{busy=false}
}
function panel(){
 const local=location.protocol==='file:'
 popup('Google Drive 同期',local?
 '<p>Macの旧版はこの端末内に保存されています。画像込みで書き出し、Web版の「設定」から復元してから接続してください。</p>'+B('画像込みで保存','backup()','primary')+'<p><a href="https://tagawashotaro.github.io/life-quest/" target="_blank" rel="noopener">Web版を開く</a></p>':
 '<p id=syncInfo>'+E(message)+'</p><p>最終同期　'+E(get('time')||'未同期')+'\n'+E(get('account')||'')+'</p><p>日誌・画像を含む全記録を専用領域に保存します。変更前の版と削除済み画像も履歴として残ります。実行中のタイマーは端末ごとに管理します。初回は記録の多い端末から。同期中は画面を開いたままにしてください。</p>'+
 (token&&Date.now()<expires?B('今すぐ同期','modal.close();driveSync.run(true)','primary')+B('保存履歴','driveSync.historyView()')+B('切断','driveSync.stop()'):B('Googleに接続','driveSync.login()','primary')+B('接続テスト（個人データなし）','driveSync.login(true)'))+
 B('バックアップ','prefs()')+'<p>接続中は保存時・画面復帰時・約1分ごとに同期します。認証が切れたら再接続してください。</p>')
 if(!local&&!window.google?.accounts&&!$('gis')){
  const script=document.createElement('script');script.id='gis';script.src='https://accounts.google.com/gsi/client'
  script.onerror=()=>{script.remove();status('Google接続を読み込めません')};document.head.append(script)
 }
}
function login(probe=false){
 if(!clientId)return status('Google認証の準備中')
 if(!window.google?.accounts)return status('読み込み後、もう一度押してください')
 google.accounts.oauth2.initTokenClient({
  client_id:clientId,scope:scope+' openid email',include_granted_scopes:false,
  error_callback:()=>status('接続をキャンセルしました'),
  callback:async result=>{
   if(!result.access_token)return status('接続できません')
   try{
    let r=await fetch(root+'oauth2/v3/userinfo',{headers:{Authorization:'Bearer '+result.access_token},cache:'no-store'})
    let u=await r.json()
    if(!r.ok||!u.email_verified||!u.email||get('account')&&get('account')!==u.email)return status('登録アカウントを確認してください')
    if(probe){
     if(busy)return status('同期中です')
     busy=true
     try{
      token=result.access_token;expires=Date.now()+result.expires_in*1000
      const data=json({test:crypto.randomUUID()})
      const id=await upload('lq21-probe',new Blob([data],{type:'application/json'}))
      const ok=(await (await download(id)).text())===data&&(await list()).some(f=>f.id===id)
      status(ok?'接続テスト成功・書き込みと読み込みを確認':'テスト不一致')
     }catch(e){status('テスト失敗 '+e.message)}finally{token='';busy=false}
     return
    }
    if(!get('account')&&!confirm(u.email+' の専用領域に日誌と画像を含む全記録を同期しますか？'))return
    set('account',u.email);token=result.access_token;expires=Date.now()+result.expires_in*1000
    modal.close();sync(true)
   }catch{status('アカウント確認に失敗')}
  }
 }).requestAccessToken({prompt:'select_account'})
}
function stop(){token='';blocked=true;status('切断済み');modal.close()}
function changed(){if(!token)return;status('変更あり');clearTimeout(timeout);timeout=setTimeout(()=>sync(),2000)}
document.querySelector('header').insertAdjacentHTML('afterend','<div style="text-align:center"><button onclick="driveSync.panel()">☁ 2.1　<span id="syncText"></span></button></div>')
status(message)
setInterval(()=>sync(),60000)
addEventListener('online',()=>sync())
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
addEventListener('storage',e=>{if(e.key===key){if(!modal.open)location.reload();else{stop();alert('別の画面で更新されました。再読み込みしてください。');location.reload()}}})
return {historyView,panel,login,stop,run:sync,changed}
})()
