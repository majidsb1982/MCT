/**
 * MCT Core — تقویم شمسی، ذخیره، UI پایه
 */
"use strict";

/* ============ تقویم شمسی (jalaali) ============ */
const Jalali=(()=>{const br=[-61,9,38,199,426,686,756,818,1111,1181,1210,1635,2060,2097,2192,2262,2324,2394,2456,3178];
const div=(a,b)=>~~(a/b),mod=(a,b)=>a-~~(a/b)*b;
function cal(jy){let gy=jy+621,lJ=-14,jp=br[0],jm,jump=0,n,i;
for(i=1;i<br.length;i++){jm=br[i];jump=jm-jp;if(jy<jm)break;lJ+=div(jump,33)*8+div(mod(jump,33),4);jp=jm;}
n=jy-jp;lJ+=div(n,33)*8+div(mod(n,33)+3,4);
if(mod(jump,33)===4&&jump-n===4)lJ++;
const lG=div(gy,4)-div((div(gy,100)+1)*3,4)-150,march=20+lJ-lG;
if(jump-n<6)n=n-jump+div(jump+4,33)*33;
let leap=mod(mod(n+1,33)-1,4);if(leap===-1)leap=4;
return{leap,gy,march};}
const g2d=(gy,gm,gd)=>{let d=div((gy+div(gm-8,6)+100100)*1461,4)+div(153*mod(gm+9,12)+2,5)+gd-34840408;return d-div(div(gy+100100+div(gm-8,6),100)*3,4)+752;};
const d2g=j=>{let jj=4*j+139361631;jj=jj+div(div(4*j+183187720,146097)*3,4)*4-3908;const i=div(mod(jj,1461),4)*5+308;return{gd:div(mod(i,153),5)+1,gm:mod(div(i,153),12)+1,gy:div(jj,1461)-100100+div(8-(mod(div(i,153),12)+1),6)};};
function d2j(jdn){const gy=d2g(jdn).gy;let jy=gy-621;const r=cal(jy),j1=g2d(gy,3,r.march);let k=jdn-j1;
if(k>=0){if(k<=185)return{jy,jm:1+div(k,31),jd:mod(k,31)+1};k-=186;}
else{jy--;k+=179;if(r.leap===1)k++;}
return{jy,jm:7+div(k,30),jd:mod(k,30)+1};}
const toG=(jy,jm,jd)=>{const r=cal(jy);return d2g(g2d(r.gy,3,r.march)+(jm-1)*31-div(jm,7)*(jm-7)+jd-1);};
const mLen=(jy,jm)=>jm<=6?31:jm<=11?30:(cal(jy).leap===0?30:29);
const MN=["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"];
const DN=["شنبه","یکشنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنجشنبه","جمعه"];
const toFa=s=>String(s).replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[d]);
const fmt=j=>toFa(j.jy+"/"+String(j.jm).padStart(2,"0")+"/"+String(j.jd).padStart(2,"0"));
const today=()=>{const d=new Date();return toJ(d.getFullYear(),d.getMonth()+1,d.getDate());};
const toKey=j=>j.jy+"-"+String(j.jm).padStart(2,"0")+"-"+String(j.jd).padStart(2,"0");
const fromKey=k=>{const p=k.split("-");return{jy:+p[0],jm:+p[1],jd:+p[2]};};
const dow=j=>{const g=toG(j.jy,j.jm,j.jd);return(new Date(g.gy,g.gm-1,g.gd).getDay()+1)%7;};
const toJ=(gy,gm,gd)=>d2j(g2d(gy,gm,gd));
return{toJ,toG,mLen,today,fmt,toFa,toKey,fromKey,dow,MN,DN};})();
function fmtClock(ts){if(!ts)return"";try{const d=new Date(ts);return Jalali.toFa(d.getHours())+":"+Jalali.toFa(String(d.getMinutes()).padStart(2,"0"));}catch(e){return"";}}
let _toastT=null;
function toastUx(msg,type,ms){const existing=document.querySelector(".toast.show");if(existing){existing.classList.remove("show");setTimeout(()=>existing.remove(),300);}const t=document.createElement("div");t.className="toast show"+(type?" "+type:"");t.textContent=msg;document.body.appendChild(t);if(_toastT)clearTimeout(_toastT);_toastT=setTimeout(()=>{t.classList.remove("show");setTimeout(()=>t.remove(),300);},ms);return t;}
// Debounce utility for search/filter
function debounce(fn,wait){let t;return function(...a){if(t)clearTimeout(t);t=setTimeout(()=>fn.apply(this,a),wait);};}
// ============ Lifecycle Management ============
const MCT_LIFECYCLE={listeners:[],blobs:[],timers:[],abortControllers:[]};
function on(event,handler,options){window.addEventListener(event,handler,options);MCT_LIFECYCLE.listeners.push({target:window,event,handler,options});}
function onEl(el,event,handler,options){el.addEventListener(event,handler,options);MCT_LIFECYCLE.listeners.push({target:el,event,handler,options});}
function trackBlob(url){if(url)MCT_LIFECYCLE.blobs.push(url);}
function untrackBlob(url){const i=MCT_LIFECYCLE.blobs.indexOf(url);if(i>=0){MCT_LIFECYCLE.blobs.splice(i,1);URL.revokeObjectURL(url);}}
function trackTimer(id){MCT_LIFECYCLE.timers.push(id);}
function clearAllTimers(){MCT_LIFECYCLE.timers.forEach(clearTimeout);MCT_LIFECYCLE.timers=[];}
function cleanupAll(){MCT_LIFECYCLE.listeners.forEach(l=>{try{l.target.removeEventListener(l.event,l.handler,l.options);}catch(e){}});MCT_LIFECYCLE.listeners=[];MCT_LIFECYCLE.blobs.forEach(u=>{try{URL.revokeObjectURL(u);}catch(e){}});MCT_LIFECYCLE.blobs=[];clearAllTimers();MCT_LIFECYCLE.abortControllers.forEach(c=>c.abort());MCT_LIFECYCLE.abortControllers=[];}
window.addEventListener("beforeunload",cleanupAll);
window.addEventListener("pagehide",cleanupAll);
// Offline/online indicator — از عنصر موجود index.html استفاده می‌کند؛ عنصر تکراری با id یکسان ساخته نمی‌شود
(function initOfflineIndicator(){
  let bar=document.getElementById("offlineBar");
  if(!bar){bar=document.createElement("div");bar.id="offlineBar";bar.className="offline-indicator";document.body.appendChild(bar);}
  bar.textContent=navigator.onLine?"🟢 آنلاین — داده‌ها روی همین دستگاه ذخیره می‌شوند":"🔴 آفلاین — برنامه بدون اینترنت هم کار می‌کند؛ اطلاعات روی همین دستگاه ذخیره می‌شوند";
  on("online",()=>{bar.className="offline-indicator show online";bar.textContent="🟢 آنلاین شدید — همه‌چیز آماده است";setTimeout(()=>bar.classList.remove("show"),3000);});
  on("offline",()=>{bar.className="offline-indicator show";bar.textContent="🔴 آفلاین — برنامه ادامه می‌دهد و داده‌ها روی دستگاه ذخیره می‌شوند";});
  if(!navigator.onLine){bar.classList.add("show");}
})();
// Keyboard shortcuts
on("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&e.key==="k"){e.preventDefault();if(typeof openCommandPalette==="function")openCommandPalette();}
  if((e.ctrlKey||e.metaKey)&&e.key==="b"){e.preventDefault();if(typeof backup==="function")backup();}
  if((e.ctrlKey||e.metaKey)&&e.key==="/"){e.preventDefault();const s=document.querySelector('input[name="list-filter"]');if(s){s.focus();s.select();}}
  if(e.key==="Escape"){const ov=document.querySelector(".overlay");if(ov)ov.remove();}
},true);

/* کش کلید «جلسه بعدی» — با هر ذخیره‌سازی داده باطل می‌شود تا پس از ویرایش کلاس‌ها
   مقدار کهنه به UI نشود (رجرسی نسخه‌های قبلی: ثبت حضور روی جلسه اشتباه) */
let _sessionKeyCache={key:null,ts:0};
/* ============ لایه داده (نسخه ۱۹) ============ */
const Store=(()=>{const KEY="mct:data";
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const DEF={v:25,members:[],classes:[{dow:3,start:"19:00",end:"21:00"}],extra:[],sessions:{},fees:{},homework:[],tasks:[],
groups:["عمومی"],
users:[{id:"u-admin",name:"مدیر",pin:"0000",role:"admin"}],
currentUserId:null,
period:{title:"دوره جاری",attendIds:[],feeIds:[],hwIds:[],note:""},
doorChecks:{},
activityLog:[],
assignments:{attend:{},fee:{}},
pinned:[],
sessionNotes:{},
undoStack:[],
settings:{theme:null,fs:"m",color:"blue",alarmTimes:[15,8,5,3],sound:false,className:"کلاس من",maxSessions:40,privacyMode:false,hidePrivateInReports:true,requireLogin:false,quickConfirm:true,feeDeadlineDays:1,lastBackupAt:null,autoTheme:false,a11y:false,focusMode:false,onlyMine:false,oled:false,smartSort:true},timer:null};
let data;
function load(){let raw=null;try{raw=localStorage.getItem(KEY);data=JSON.parse(raw)||null;}catch(e){data=null;if(raw){try{if(!localStorage.getItem(KEY+":recovery"))localStorage.setItem(KEY+":recovery",raw);}catch(recoveryError){console.error("MCT: failed to preserve corrupt data",recoveryError);}console.error("MCT: stored data is invalid JSON; a recovery copy was attempted.",e);}}
if(!data){data=JSON.parse(JSON.stringify(DEF));return;}
if(data.v<4){
(data.members||[]).forEach(m=>{if(m.phone&&!m.phones)m.phones=[m.phone];if(!m.phones)m.phones=[];});
data.extra=data.extra||[];data.v=4;}
if(data.v<5){
data.groups=data.groups||["عمومی"];
(data.members||[]).forEach(m=>{if(!m.group)m.group="عمومی";});
data.v=5;}
if(data.v<7){
(data.members||[]).forEach(m=>{
  if(m.privateNote==null)m.privateNote="";
  if(m.supporterId==null)m.supporterId=null;
  if(m.needs==null)m.needs=[];
  if(m.consentContact==null)m.consentContact=true;
  if(m.consentPhoto==null)m.consentPhoto=true;
  if(m.careFlag==null)m.careFlag=false;
});
data.v=7;}
if(data.v<8){
data.users=data.users&&data.users.length?data.users:[{id:"u-admin",name:"مدیر",pin:"0000",role:"admin"}];
if(!data.currentUserId)data.currentUserId=null;
data.v=8;}
if(data.v<9){
data.period=data.period||{title:"دوره جاری",attendIds:[],feeIds:[],hwIds:[],note:""};
data.doorChecks=data.doorChecks||{};
if(data.settings&&data.settings.feeDeadlineDays==null)data.settings.feeDeadlineDays=1;
data.v=9;}
if(data.v<11){
data.users=data.users&&data.users.length?data.users:[{id:"u-admin",name:"مدیر",pin:"0000",role:"admin"}];
data.period=data.period||{title:"دوره جاری",attendIds:[],feeIds:[],hwIds:[],note:""};
data.doorChecks=data.doorChecks||{};
(data.members||[]).forEach(m=>{
  if(!Array.isArray(m.phones))m.phones=m.phone?[m.phone]:[];
  if(!m.roles)m.roles=[];
  if(m.consentContact==null)m.consentContact=true;
  if(m.consentPhoto==null)m.consentPhoto=true;
});
data.v=11;}
if(data.v<12){
data.activityLog=data.activityLog||[];
if(data.settings&&data.settings.lastBackupAt===undefined)data.settings.lastBackupAt=null;
if(data.settings&&data.settings.autoTheme==null)data.settings.autoTheme=false;
data.v=12;}
if(data.v<13){
if(data.settings){if(data.settings.a11y==null)data.settings.a11y=false;if(data.settings.focusMode==null)data.settings.focusMode=false;}
(data.members||[]).forEach(m=>{if(m.streak==null)m.streak=0;});
data.v=13;}
if(data.v<14){
data.assignments=data.assignments||{attend:{},fee:{}};
if(!data.assignments.attend)data.assignments.attend={};
if(!data.assignments.fee)data.assignments.fee={};
if(data.settings&&data.settings.onlyMine==null)data.settings.onlyMine=false;
data.v=14;}
if(data.v<15){
data.pinned=data.pinned||[];
data.sessionNotes=data.sessionNotes||{};
if(data.settings){if(data.settings.oled==null)data.settings.oled=false;if(data.settings.smartSort==null)data.settings.smartSort=true;}
data.v=15;}
if(data.v<16){
data.undoStack=data.undoStack||[];
data.v=16;}
if(data.v<17){
data.v=17;}
if(data.v<18){
data.activityLog=data.activityLog||[];
data.assignments=data.assignments||{attend:{},fee:{}};
data.pinned=data.pinned||[];
data.sessionNotes=data.sessionNotes||{};
data.undoStack=data.undoStack||[];
data.v=18;}
if(data.v<19){data.v=19;}
if(data.v<20){data.v=20;}
if(data.v<21){data.v=21;}
if(data.v<22){data.v=22;}
if(data.v<23){data.pinnedMembers=data.pinnedMembers||[];data.v=23;}
if(data.v<24){data.pinnedMembers=data.pinnedMembers||data.pinned||[];data.v=24;}
if(data.v<25){data.tasks=data.tasks||[];data.v=25;}
data.settings=Object.assign({},DEF.settings,data.settings||{});
data.groups=data.groups||["عمومی"];}
const save=()=>{
  try{
    _sessionKeyCache={key:null,ts:0}; /* کش جلسه بعدی با تغییر داده باطل می‌شود */
    const raw=JSON.stringify(data);
    // localStorage.setItem is atomic for one key: if quota/security checks fail,
    // the previous value remains intact. Do not delete the last good copy first.
    localStorage.setItem(KEY,raw);
    try{broadcastDataChanged();}catch(e){}
    return true;
  }catch(e){
    console.error("MCT: Save failed",e);
    try{toastUx("⚠️ ذخیره‌سازی انجام نشد؛ فضای ذخیره یا دسترسی مرورگر را بررسی کنید","error");}catch(_){}
    return false;
  }
};
load();
registerNetworkSync();
initBroadcastChannel();
return{get:()=>data,save,reset(){const previous=data;data=JSON.parse(JSON.stringify(DEF));let saved=false;try{saved=save()!==false;}catch(e){saved=false;}if(!saved){data=previous;return false;}return true;},
importObj(input){
 if(!input||typeof input!=="object"||Array.isArray(input)||!Array.isArray(input.members))throw new Error("ساختار فایل پشتیبان معتبر نیست");
 let o;
 try{o=JSON.parse(JSON.stringify(input));}catch(e){throw new Error("محتوای فایل قابل پردازش نیست");}
 const isObj=v=>!!v&&typeof v==="object"&&!Array.isArray(v);
 o=Object.assign({},JSON.parse(JSON.stringify(DEF)),o);
 const arrayKeys=["members","classes","extra","homework","tasks","groups","users","pinned","pinnedMembers","activityLog","undoStack"];
 for(const k of arrayKeys)if(o[k]!=null&&!Array.isArray(o[k]))throw new Error("ساختار بخش «"+k+"» معتبر نیست");
 for(const k of ["sessions","fees","doorChecks","sessionNotes","assignments","period"])if(o[k]!=null&&!isObj(o[k]))throw new Error("ساختار بخش «"+k+"» معتبر نیست");
 if((o.homework||[]).some((item,index)=>!isObj(item)||(item.id!=null&&typeof item.id!=="string")||(item.text!=null&&typeof item.text!=="string")||(item.key!=null&&(typeof item.key!=="string"||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(item.key)))))throw new Error("ساختار تکلیف شماره «"+( (o.homework||[]).findIndex((item)=>!isObj(item)||(item.id!=null&&typeof item.id!=="string")||(item.text!=null&&typeof item.text!=="string")||(item.key!=null&&(typeof item.key!=="string"||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(item.key))))+1)+"» معتبر نیست");
 for(const k of ["sessions","fees"])for(const [key,bucket] of Object.entries(o[k]||{})){
   if(!isObj(bucket))throw new Error("ساختار رکورد جلسه «"+key+"» در بخش «"+k+"» معتبر نیست");
   for(const [id,entry] of Object.entries(bucket))if(!isObj(entry))throw new Error("ساختار رکورد عضو «"+id+"» در جلسه «"+key+"» معتبر نیست");
 }
 for(const [key,bucket] of Object.entries(o.doorChecks||{}))if(!isObj(bucket))throw new Error("ساختار پیگیری یادآوری جلسه «"+key+"» معتبر نیست");
 for(const [key,note] of Object.entries(o.sessionNotes||{}))if(typeof note!=="string")throw new Error("یادداشت جلسه «"+key+"» باید متن باشد");
 if(o.assignments!=null){
   if(!isObj(o.assignments))throw new Error("ساختار مسئولیت‌ها معتبر نیست");
   for(const k of ["attend","fee"])if(o.assignments[k]!=null&&!isObj(o.assignments[k]))throw new Error("ساختار مسئولیت‌های «"+k+"» معتبر نیست");
 }
 if(o.settings!=null&&!isObj(o.settings))throw new Error("ساختار تنظیمات معتبر نیست");
 if(o.members.some(m=>!isObj(m)||typeof m.name!=="string"||!m.name.trim()))throw new Error("یکی از اعضا ساختار یا نام معتبر ندارد");
 if((o.classes||[]).some(c=>!isObj(c)||!Number.isInteger(Number(c.dow))||Number(c.dow)<0||Number(c.dow)>6||typeof c.start!=="string"))throw new Error("تعریف یکی از کلاس‌های هفتگی معتبر نیست");
 o.members.forEach(m=>{
   if(m.phone&&!Array.isArray(m.phones))m.phones=[m.phone];
   if(!Array.isArray(m.phones))m.phones=[];
   if(!m.group)m.group="عمومی";
   if(m.privateNote==null)m.privateNote="";
   if(m.supporterId===undefined)m.supporterId=null;
   if(m.careFlag==null)m.careFlag=false;
   if(!Array.isArray(m.needs))m.needs=[];
   if(m.consentContact==null)m.consentContact=true;
   if(m.consentPhoto==null)m.consentPhoto=true;
   if(!Array.isArray(m.roles))m.roles=[];
   if(m.streak==null)m.streak=0;
 });
 o.v=25;
 o.classes=Array.isArray(o.classes)?o.classes:JSON.parse(JSON.stringify(DEF.classes));
 o.extra=Array.isArray(o.extra)?o.extra:[];
 o.homework=Array.isArray(o.homework)?o.homework:[];
 o.tasks=Array.isArray(o.tasks)?o.tasks:[];
 o.groups=Array.isArray(o.groups)&&o.groups.length?o.groups:["عمومی"];
 o.sessions=isObj(o.sessions)?o.sessions:{};
 o.fees=isObj(o.fees)?o.fees:{};
 o.doorChecks=isObj(o.doorChecks)?o.doorChecks:{};
 o.sessionNotes=isObj(o.sessionNotes)?o.sessionNotes:{};
 o.users=Array.isArray(o.users)&&o.users.length?o.users:[{id:"u-admin",name:"مدیر",pin:"0000",role:"admin"}];
 o.assignments=isObj(o.assignments)?o.assignments:{attend:{},fee:{}};
 o.assignments.attend=isObj(o.assignments.attend)?o.assignments.attend:{};
 o.assignments.fee=isObj(o.assignments.fee)?o.assignments.fee:{};
 o.period=isObj(o.period)?Object.assign({title:"دوره جاری",attendIds:[],feeIds:[],hwIds:[],note:""},o.period):{title:"دوره جاری",attendIds:[],feeIds:[],hwIds:[],note:""};
 o.pinned=Array.isArray(o.pinned)?o.pinned:[];
 o.pinnedMembers=Array.isArray(o.pinnedMembers)?o.pinnedMembers:o.pinned.slice();
 o.activityLog=Array.isArray(o.activityLog)?o.activityLog:[];
 o.undoStack=Array.isArray(o.undoStack)?o.undoStack:[];
 o.settings=Object.assign({},DEF.settings,isObj(o.settings)?o.settings:{});
 /* شناسه اعضای فایل پشتیبان در HTML و کلید رکوردهای حضور استفاده می‌شود؛ شناسه نامعتبر یا
    ناامن با شناسه تازه جایگزین و همه ارجاع‌ها بازنویسی می‌شوند تا داده از دست نرود. */
 /* نام‌های ویژه شیء هم شناسه نامعتبرند تا کلید رکوردها آلوده نشود */
 const reservedIds=["__proto__","prototype","constructor"];
 const validMemberId=id=>typeof id==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(id)&&!reservedIds.includes(id);
 const usedIds=new Set();
 const idMap=new Map();
 o.members.forEach(m=>{
   const original=m.id;
   if(validMemberId(original)&&!usedIds.has(original)){usedIds.add(original);return;}
   let id;do{id=newId();}while(usedIds.has(id));
   usedIds.add(id);
   m.id=id;
   if(!validMemberId(original)&&typeof original==="string"&&original&&!idMap.has(original))idMap.set(original,id);
 });
 if(idMap.size){
   const mapId=id=>idMap.get(id)||id;
   const remapBucket=bucket=>{
     const next={};
     Object.keys(isObj(bucket)?bucket:{}).forEach(id=>{next[mapId(id)]=bucket[id];});
     return next;
   };
   Object.keys(o.sessions||{}).forEach(key=>{o.sessions[key]=remapBucket(o.sessions[key]);});
   Object.keys(o.fees||{}).forEach(key=>{o.fees[key]=remapBucket(o.fees[key]);});
   ["attend","fee"].forEach(kind=>{if(isObj(o.assignments[kind]))o.assignments[kind]=remapBucket(o.assignments[kind]);});
   const remapIds=list=>[...new Set((Array.isArray(list)?list:[]).map(mapId))];
   if(isObj(o.period)){
     o.period.attendIds=remapIds(o.period.attendIds);
     o.period.feeIds=remapIds(o.period.feeIds);
     o.period.hwIds=remapIds(o.period.hwIds);
   }
   o.pinned=remapIds(o.pinned);
   o.pinnedMembers=remapIds(o.pinnedMembers);
   o.members.forEach(m=>{if(m.supporterId)m.supporterId=mapId(m.supporterId);});
   (o.tasks||[]).forEach(t=>{if(t&&t.mid)t.mid=mapId(t.mid);});
   (o.users||[]).forEach(u=>{if(u&&u.memberId)u.memberId=mapId(u.memberId);});
   (o.undoStack||[]).forEach(u=>{if(u&&u.mid)u.mid=mapId(u.mid);});
 }
 const previous=data;
 data=o;
 if(!save()){data=previous;throw new Error("فضای ذخیره کافی نیست؛ داده فعلی حفظ شد و بازیابی انجام نشد");}
 return true;
},
uid:newId};})();


/* ============ IndexedDB Layer for Large Media ============ */
/* عکس‌ها و فایل‌های صوتی بزرگ در localStorage ذخیره نمی‌شوند (محدود ۵MB).
   این لایه asynchronous با fallback به localStorage برای سازگاری گسترده است. */
const IDB_NAME="mct-media";
const IDB_STORE="media";
let _idb=null;
let _idbReady=null;
function openIDB(){
  if(_idbReady)return _idbReady;
  _idbReady=new Promise((resolve,reject)=>{
    if(!window.indexedDB){resolve(null);return;}
    const req=window.indexedDB.open(IDB_NAME,1);
    req.onupgradeneeded=()=>{req.result.createObjectStore(IDB_STORE,{keyPath:"id"});};
    req.onsuccess=()=>{_idb=req.result;resolve(_idb);};
    req.onerror=()=>{resolve(null);};
  });
  return _idbReady;
}
async function idbPut(key,blob){
  const db=await openIDB();
  if(!db)return null;
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(IDB_STORE,"readwrite");
    tx.objectStore(IDB_STORE).put({id:key,data:blob});
    tx.oncomplete=()=>resolve(key);
    tx.onerror=()=>reject(tx.error);
  });
}
async function idbGet(key){
  const db=await openIDB();
  if(!db)return null;
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(IDB_STORE,"readonly");
    const req=tx.objectStore(IDB_STORE).get(key);
    req.onsuccess=()=>resolve(req.result?req.result.data:null);
    req.onerror=()=>reject(tx.error);
  });
}
async function idbDel(key){
  const db=await openIDB();
  if(!db)return;
  const tx=db.transaction(IDB_STORE,"readwrite");
  tx.objectStore(IDB_STORE).delete(key);
}
/* یادداشت صوتی عضو: بزرگ است، در IndexedDB ذخیره می‌شود و در sessions فقط کلید نگهداری می‌شود */
async function storeVoice(memberId,audioBlob){
  const key="voice-"+memberId;
  await idbPut(key,audioBlob);
  return key;
}
async function getVoice(memberId){
  return await idbGet("voice-"+memberId);
}
async function removeVoice(memberId){
  await idbDel("voice-"+memberId);
}

/* عکس 멤버: العکس‌های بزرگ در IndexedDB، فقط URL/dataURL کوچک در localStorage */
async function storePhoto(photoDataURL){
  const key="photo-"+Date.now().toString(36);
  const blob=await fetch(photoDataURL).then(r=>r.blob());
  await idbPut(key,blob);
  return key;
}
async function getPhoto(key){
  const blob=await idbGet(key);
  if(!blob)return null;
  return URL.createObjectURL(blob);
}

/* بررسی فضای ذخیره‌سازی کل (localStorage + IndexedDB estimate) */
async function fullStorageInfo(){
  const local=storageInfo();
  let idbUsage=0,idbQuota=0;
  try{
    if(window.navigator.storage&&window.navigator.storage.estimate){
      const est=await window.navigator.storage.estimate();
      idbUsage=est.usage||0;idbQuota=est.quota||0;
    }
  }catch(e){}
  return{local,totalBytes:(local.bytes||0)+idbUsage,totalQuota:(local.quota||5e6)+idbQuota};
}

function storageInfo(){
  try{
    const raw=localStorage.getItem("mct:data");
    if(raw===null)return{ok:true,bytes:0,kb:0,mb:"0.00",pct:0,sessions:Object.keys(Store.get().sessions||{}).length,members:(Store.get().members||[]).length};
    const bytes=new Blob([raw]).size;
    const kb=Math.round(bytes/1024);
    const mb=(bytes/1048576).toFixed(2);
    // This is an estimate, not a browser-reported storage quota.
    const pct=Math.min(100,Math.round(bytes/5e6*100));
    const d=Store.get();
    return{ok:true,bytes,kb,mb,pct,sessions:Object.keys(d.sessions||{}).length,members:(d.members||[]).length};
  }catch(e){return{ok:false};}
}

/* ============ Encryption Layer for localStorage ============ */
/* داده‌های حساس (تلفن، یادداشت محرمانه، پروفایل) قبل از ذخیره در localStorage رمزگذاری می‌شوند.
   کلید رمزگذاری از رمز عبور کاربر یا کلید ذخیره‌شده در مرورجر استخراج می‌شود.
   اگر کلیدی تنظیم نشده باشد، داده‌ها بدون رمزگذاری ذخیره می‌شوند (وضعیت فعلی برای سازگاری با قبل). */
const ENC_KEY_NAME = "mct:enc:key";
let _encKey = null;

async function getEncKey(){
  if(_encKey)return _encKey;
  try{
    const stored = localStorage.getItem(ENC_KEY_NAME);
    if(stored){
      _encKey = await crypto.subtle.importKey(
        "jwk",
        JSON.parse(stored),
        {name:"AES-GCM", length:256},
        false,
        ["encrypt","decrypt"]
      );
      return _encKey;
    }
  }catch(e){/* fallback to no encryption */} 
  return null;
}

async function ensureEncKey(){
  if(_encKey)return _encKey;
  _encKey = await getEncKey();
  if(!_encKey){
    // Generate a new key and store it
    const key = await crypto.subtle.generateKey({name:"AES-GCM", length:256}, true, ["encrypt","decrypt"]);
    const jwk = await crypto.subtle.exportKey("jwk", key);
    localStorage.setItem(ENC_KEY_NAME, JSON.stringify(jwk));
    _encKey = key;
  }
  return _encKey;
}

async function encryptData(plaintext){
  try{
    const key = await ensureEncKey();
    if(!key)return plaintext; // fallback: no encryption
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(plaintext);
    const ciphertext = await crypto.subtle.encrypt({name:"AES-GCM", iv:iv}, key, encoded);
    const combined = new Uint8Array(iv.length + ciphertext.byteLength);
    combined.set(iv);
    combined.set(new Uint8Array(ciphertext), iv.length);
    return btoa(String.fromCharCode(...combined));
  }catch(e){
    return plaintext; // fallback
  }
}

async function decryptData(ciphertextB64){
  try{
    const key = await ensureEncKey();
    if(!key)return ciphertextB64; // fallback: no encryption
    const combined = new Uint8Array(atob(ciphertextB64).split('').map(c=>c.charCodeAt(0)));
    const iv = combined.slice(0,12);
    const ciphertext = combined.slice(12);
    const plaintext = await crypto.subtle.decrypt({name:"AES-GCM", iv:iv}, key, ciphertext);
    return new TextDecoder().decode(plaintext);
  }catch(e){
    return ciphertextB64; // fallback: return as-is if decryption fails
  }
}

function pruneSessions(keep,confirmed){
  const d=Store.get();
  const keys=Object.keys(d.sessions||{}).sort().reverse();
  const configured=Number(d.settings&&d.settings.maxSessions);
  const requested=keep==null?configured:Number(keep);
  const max=Number.isFinite(requested)?Math.max(0,Math.floor(requested)):40;
  const removedKeys=keys.slice(max);
  if(!removedKeys.length){try{toast("جلسه قدیمی برای پاکسازی وجود ندارد");}catch(e){}return 0;}
  const feeCount=removedKeys.filter(key=>d.fees&&Object.prototype.hasOwnProperty.call(d.fees,key)).length;
  if(confirmed!==true){
    const message="پاکسازی برگشت‌ناپذیر است. "+removedKeys.length+" جلسه قدیمی و اطلاعات حضور آن‌ها"+
      (feeCount?" به‌همراه شهریه "+feeCount+" جلسه":"")+" حذف می‌شود. قبل از ادامه از اطلاعات نسخه پشتیبان بگیرید. ادامه می‌دهید؟";
    if(typeof window.confirm!=="function"||!window.confirm(message))return 0;
  }
  const oldSessions={},oldFees={};
  removedKeys.forEach(key=>{
    oldSessions[key]=d.sessions[key];
    if(d.fees&&Object.prototype.hasOwnProperty.call(d.fees,key))oldFees[key]=d.fees[key];
  });
  removedKeys.forEach(key=>{delete d.sessions[key];});
  // Fees share session keys: only remove fees belonging to sessions actually pruned.
  removedKeys.forEach(key=>{if(d.fees&&Object.prototype.hasOwnProperty.call(d.fees,key))delete d.fees[key];});
  let saved=false;
  try{saved=Store.save()!==false;}catch(e){saved=false;}
  if(!saved){
    if(!d.sessions||typeof d.sessions!=="object")d.sessions={};
    Object.keys(oldSessions).forEach(key=>{d.sessions[key]=oldSessions[key];});
    if(Object.keys(oldFees).length){
      if(!d.fees||typeof d.fees!=="object")d.fees={};
      Object.keys(oldFees).forEach(key=>{d.fees[key]=oldFees[key];});
    }
    try{toast("⚠️ پاک‌سازی جلسات ذخیره نشد؛ اطلاعات جلسات و شهریه‌ها حفظ شد");}catch(e){}
    return 0;
  }
  try{toast("پاکسازی انجام شد؛ "+removedKeys.length+" جلسه قدیمی حذف شد");}catch(e){}
  return removedKeys.length;
}

/* ============ ابزارها ============ */
const $=(s,el=document)=>el.querySelector(s);
/* توجه: نقشه esc باید کلید «"» را داشته باشد؛ نسخه خراب‌شده دو کلید «'» داشت
   و در نتیجه کوتیشن دوتایی به رشته "undefined" تبدیل می‌شد و HTML را می‌شکست. */
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const escAttr=s=>String(s??"").replace(/[&<>"'\/]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const escJs=s=>String(s??"").replace(/[\\"'`\n\r\t]/g,c=>({"\\":"\\\\",'"':'\\"',"'":"\\'","`":"\\`","\n":"\\n","\r":"\\r","\t":"\\t"}[c]));
const safeHtml=s=>String(s??"").replace(/<(?!\/?(b|i|u|br)\b)[^>]*>/g,"");
/* دانلود فایل تولیدشده در مرورگر — لنگر باید به DOM متصل باشد (فایرفاکس) و URL پس از کلیک آزاد شود */
function downloadBlob(blob,filename){
  let url="";
  try{
    url=URL.createObjectURL(blob);
    const a=document.createElement("a");
    a.href=url;
    a.download=String(filename||"download");
    a.style.display="none";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(()=>{try{URL.revokeObjectURL(url);}catch(e){}},1500);
    return true;
  }catch(e){
    if(url)try{URL.revokeObjectURL(url);}catch(_){}
    return false;
  }
}
/* یکسان‌سازی ارقام فارسی/عربی به لاتین — رمز و شماره‌ها همیشه با ارقام لاتین بررسی می‌شوند */
const toLatinDigits=s=>String(s??"").replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d));
/* ساعت محلی به‌صورت "HH:MM" — فیلد time/time2 رکورد حضور باید رشته ساعت باشد نه timestamp */
const nowHHMM=()=>{const x=new Date();return String(x.getHours()).padStart(2,"0")+":"+String(x.getMinutes()).padStart(2,"0");};
/* نمایش فیلد ساعت — اگر داده قدیمی timestamp ۱۳ رقمی بود، به ساعت محلی تبدیل می‌شود (مهاجرت نرم) */
const fmtAttTime=v=>{if(v==null||v==="")return"";const s=String(v);if(/^\d{12,14}$/.test(s)){const x=new Date(+s);return String(x.getHours()).padStart(2,"0")+":"+String(x.getMinutes()).padStart(2,"0");}return s;};
/* امن‌سازی رسانه — فقط data-URL واقعیِ image/audio با محتوای base64 مجاز است (ضد XSS از مسیر import/همگام‌سازی) */
const safeMedia=(u,kind)=>{if(typeof u!=="string"||!u||u.length>6e6)return"";return new RegExp("^data:"+kind+"\\/[a-z0-9.+-]+(?:;[a-z0-9=.,+_-]+)*;base64,[A-Za-z0-9+/=]+$").test(u)?u:"";};
/* رمزنگاری PIN — PBKDF2-SHA256 با salt تصادفی؛ هرگز PIN متنی ذخیره نمی‌شود */
const PIN_ITER=600000;
const LEGACY_PIN_ITER=60000;
const randSalt=()=>{const a=new Uint8Array(16);(self.crypto||window.crypto).getRandomValues(a);return [...a].map(b=>b.toString(16).padStart(2,"0")).join("");};
async function hashPin(pin,saltHex,iter){
  try{
    if(!self.crypto||!self.crypto.subtle)return null;
    const rounds=Number(iter)||PIN_ITER;
    if(!Number.isInteger(rounds)||rounds<10000||rounds>1000000)return null;
    if(typeof saltHex!=="string"||!/^[0-9a-f]{32}$/i.test(saltHex))return null;
    const enc=new TextEncoder();
    const key=await self.crypto.subtle.importKey("raw",enc.encode(String(pin)),"PBKDF2",false,["deriveBits"]);
    const salt=Uint8Array.from(saltHex.match(/../g).map(h=>parseInt(h,16)));
    const bits=await self.crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:salt,iterations:rounds},key,256);
    return [...new Uint8Array(bits)].map(b=>b.toString(16).padStart(2,"0")).join("");
  }catch(e){return null;}
}
/* کدگذاری UTF-8 امن به base64 — جایگزین مدرن escape/unescape منسوخ؛ برای متن فارسی و حجیم امن است */
const utf8B64=s=>{const b=new TextEncoder().encode(String(s));let bin="";const CH=4096;for(let i=0;i<b.length;i+=CH)bin+=String.fromCharCode.apply(null,b.subarray(i,i+CH));return btoa(bin);};
const b64Utf8=s=>{const bin=atob(String(s).replace(/\s/g,""));const b=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);return new TextDecoder().decode(b);};
/* ============ Modern Performance: requestIdleCallback polyfill ============ */
/* کارهای غیرضروری (رندر پس‌زمینه، پیش‌بارگذاری) را در فرصت‌های idle مرورجر انجام می‌دهد */
const idleCallback=window.requestIdleCallback||function(cb){const start=Date.now();return setTimeout(()=>{cb({didTimeout:false,timeRemaining:()=>Math.max(0,50-(Date.now()-start))});},1);};
const clearIdleCallback=window.cancelIdleCallback||clearTimeout;
/* صف کارهای پس‌زمینه */
const idleQueue=[];
let idleScheduled=false;
function onIdle(fn){
  idleQueue.push(fn);
  if(!idleScheduled){idleScheduled=true;idleCallback(processIdleQueue);}
}
function processIdleQueue(deadline){
  while((deadline.timeRemaining()>0||deadline.didTimeout)&&idleQueue.length){
    const fn=idleQueue.shift();try{fn();}catch(e){}
  }
  if(idleQueue.length){idleScheduled=true;idleCallback(processIdleQueue);}else{idleScheduled=false;}
}
/* ============ Storage Quota Monitoring ============ */
/* هشدار زمانی که ذخیره-localStorage نزدیک به سهمیه مرورجر باشد (پیشگیری از از دست رفتن داده) */
function storageQuotaStatus(){
  const info=storageInfo();
  if(!info.ok)return{ok:false,pct:0,level:'unknown'};
  let level='safe';
  if(info.pct>=90)level='critical';
  else if(info.pct>=70)level='warn';
  return{ok:true,pct:info.pct,level,bytes:info.bytes,kb:info.kb,mb:info.mb};
}
/* ============ Network-Aware Sync Status ============ */
const NETWORK_STATUS={online:navigator.onLine,lastChange:Date.now()};
function registerNetworkSync(){
  function updateNetBar(){
    const bar=document.getElementById('networkStatus');
    if(!bar)return;
    if(!NETWORK_STATUS.online){bar.textContent='🔴 آفلاین — برنامه در حال کار است، تغییرات لوکالی ذخیره می‌شود';bar.className='network-status offline';}
    else{bar.textContent='🟢 آنلاین — داده‌ها همگام شده‌اند';bar.className='network-status online';setTimeout(()=>{bar.style.display='none';},2500);bar.style.display='block';}
  }
  on('online',()=>{NETWORK_STATUS.online=true;NETWORK_STATUS.lastChange=Date.now();updateNetBar();try{updateAppBadge();}catch(e){}});
  on('offline',()=>{NETWORK_STATUS.online=false;NETWORK_STATUS.lastChange=Date.now();updateNetBar();});
  updateNetBar();
}
/* ============ BroadcastChannel: همگام‌سازی چند-tab ============ */
/* وقتی در چندین پنل اپ باز است، تغییرات در یک پنل در بقیه منعکس می‌شود */
let _bc=null;
function initBroadcastChannel(){
  try{if(typeof BroadcastChannel!=='undefined'){_bc=new BroadcastChannel('mct-sync');
    _bc.onmessage=ev=>{try{const m=ev.data||{};if(m.type==='mct-data-changed'&&m.from!==window.location.origin){render?.();updateAppBadge?.();}}catch(e){}};
  }}catch(e){}}
function broadcastDataChanged(){
  try{if(_bc)_bc.postMessage({type:'mct-data-changed',from:window.location.origin,ts:Date.now()});}catch(e){}}
/* Badging API — شمارنده کارهای معلق روی آیکون اپ نصب‌شده (کروم اندروید/دسکتاپ)؛ در مرورگرهای دیگر بدون عملیات */
function updateAppBadge(){
  try{
    if(!navigator.setAppBadge&&!navigator.clearAppBadge)return;
    let n=0;
    try{const b=(typeof navBadges==="function")?navBadges():null;if(b)n=(b.attend||0)+(b.fees||0);}catch(e){}
    if(n>0)navigator.setAppBadge(n);else navigator.clearAppBadge();
  }catch(e){}
}
const ICONS={
home:'<svg viewBox="0 0 24 24"><path d="M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z"/></svg>',
check:'<svg viewBox="0 0 24 24"><path d="M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
coin:'<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-1H9v-2h4v-1h-3a1 1 0 01-1-1V9a1 1 0 011-1h2V7h2v1h2v2h-4v1h3a1 1 0 011 1v3a1 1 0 01-1 1h-2z"/></svg>',
book:'<svg viewBox="0 0 24 24"><path d="M18 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V4a2 2 0 00-2-2zm-1 9H7V9h10zm0-4H7V5h10z"/></svg>',
users:'<svg viewBox="0 0 24 24"><path d="M16 11a3 3 0 10-3-3 3 3 0 003 3zm-8 0a3 3 0 10-3-3 3 3 0 003 3zm0 2c-2.3 0-7 1.2-7 3.5V19h9v-2.5c0-.4.2-.8.5-1.2A13 13 0 008 13zm8 0c-.3 0-.6 0-1 .1 1.2.9 2 2 2 3.4V19h6v-2.5c0-2.3-4.7-3.5-7-3.5z"/></svg>',
gear:'<svg viewBox="0 0 24 24"><path d="M19.4 13a7.9 7.9 0 000-2l2.1-1.6a.5.5 0 00.1-.7l-2-3.4a.5.5 0 00-.6-.2l-2.5 1a7.7 7.7 0 00-1.7-1L14.4 2.4a.5.5 0 00-.5-.4h-4a.5.5 0 00-.5.4l-.4 2.7a7.7 7.7 0 00-1.7 1l-2.5-1a.5.5 0 00-.6.2l-2 3.4a.5.5 0 00.1.7L4.6 11a7.9 7.9 0 000 2l-2.1 1.6a.5.5 0 00-.1.7l2 3.4c.1.2.4.3.6.2l2.5-1a7.7 7.7 0 001.7 1l.4 2.7c0 .2.2.4.5.4h4c.2 0 .4-.2.5-.4l.4-2.7a7.7 7.7 0 001.7-1l2.5 1c.2.1.5 0 .6-.2l2-3.4a.5.5 0 00-.1-.7zM12 15.5a3.5 3.5 0 110-7 3.5 3.5 0 010 7z"/></svg>',
phone:'<svg viewBox="0 0 24 24" style="width:15px;height:15px;fill:currentColor"><path d="M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2a1 1 0 011-.2 11 11 0 003.6.6 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1 11 11 0 00.6 3.6 1 1 0 01-.3 1z"/></svg>',
wa:'<svg viewBox="0 0 24 24" style="width:15px;height:15px;fill:currentColor"><path d="M12 2a10 10 0 00-8.6 15L2 22l5.2-1.4A10 10 0 1012 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1112 20.2zm4.6-6.1c-.3-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.6.1a6.7 6.7 0 01-3.3-2.9c-.2-.4.2-.4.6-1.2.1-.2 0-.4 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7 1.9 2.9 4.6 4a15 15 0 001.5.6 3.7 3.7 0 001.7.1c.5-.1 1.5-.6 1.7-1.2s.2-1.1.2-1.2-.2-.2-.5-.3z"/></svg>'};

function toast(m){const t=$("#toast");t.className="toast";t.innerHTML=esc(m);t.classList.add("show");clearTimeout(t._x);t._x=setTimeout(()=>t.classList.remove("show"),2400);}
function celebrate(m){const t=$("#toast");t.className="toast celebrate";t.innerHTML=m;t.classList.add("show");
if(navigator.vibrate)navigator.vibrate([200,100,200,100,400]);
clearTimeout(t._x);t._x=setTimeout(()=>t.classList.remove("show"),3200);}
function toastUndo(m,fn){const t=$("#toast");t.className="toast";t.innerHTML=esc(m)+' <button id="toastUndoBtn">↩️ بازگشت</button>';t.classList.add("show");
clearTimeout(t._x);t._x=setTimeout(()=>t.classList.remove("show"),6000);
document.getElementById("toastUndoBtn").onclick=()=>{fn();t.classList.remove("show");};}
/* بازخورد لمسی هپتیک — تأیید فیزیکی کوتاه برای ثبت‌های تکراری (حضور/شهریه)؛ روی دستگاه‌های بدون لرزش‌گر بی‌اثر */
function haptic(ms){try{if(navigator.vibrate)navigator.vibrate(ms||10);}catch(e){}}
function copyTxt(t){if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(()=>toast("✅ کپی شد")).catch(()=>_cp(t));else _cp(t);}
function _cp(t){const a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.select();try{document.execCommand("copy");toast("✅ کپی شد");}catch(e){toast("کپی ناموفق");}a.remove();}
function shareTxt(t){if(navigator.share)navigator.share({text:t}).catch(()=>{});else copyTxt(t);}
function modal(h){
  const o=document.createElement("div");o.className="overlay";
  o.innerHTML='<div class="modal" role="dialog" aria-modal="true">'+h+"</div>";
  o.addEventListener("click",e=>{if(e.target===o)o.remove();});
  /* دسترس‌پذیری: Escape می‌بندد، فوکوس داخل مودال می‌ماند و در بستن به عنصر قبلی برمی‌گردد */
  const prevFocus=document.activeElement;
  o.addEventListener("keydown",e=>{if(e.key==="Escape"){e.stopPropagation();o.remove();}});
  const trap=e=>{
    if(e.key!=="Tab")return;
    if(!o.isConnected){document.removeEventListener("keydown",trap,true);return;}
    const f=[...o.querySelectorAll("button,input,select,textarea,a[href],[tabindex]:not([tabindex='-1'])")].filter(x=>!x.disabled&&x.offsetParent!==null);
    if(!f.length)return;
    const first=f[0],last=f[f.length-1];
    if(e.shiftKey&&(document.activeElement===first||!o.contains(document.activeElement))){last.focus();e.preventDefault();}
    else if(!e.shiftKey&&(document.activeElement===last||!o.contains(document.activeElement))){first.focus();e.preventDefault();}
  };
  document.addEventListener("keydown",trap,true);
  const mo=new MutationObserver(()=>{if(!o.isConnected){document.removeEventListener("keydown",trap,true);try{prevFocus&&prevFocus.focus&&prevFocus.focus();}catch(e){}mo.disconnect();}});
  mo.observe(document.body,{childList:true});
  document.body.appendChild(o);
  const fa=o.querySelector("input,select,textarea,button");try{fa&&fa.focus();}catch(e){}
  return o;
}
function confirm2(m,cb){const o=modal('<h3 style="font-weight:800">'+esc(m)+'</h3><div class="row" style="margin-top:14px"><button class="btn d" style="flex:1" id="cy">بله</button><button class="btn ghost" style="flex:1" id="cn">انصراف</button></div>');$("#cy",o).onclick=()=>{o.remove();cb();};$("#cn",o).onclick=()=>o.remove();}
const avatar=m=>{
  const ph=safeMedia(m.photo,"image");
  const showPhoto=ph&&m.consentPhoto!==false&&!(privacyOn()&&!m.consentPhoto);
  if(showPhoto&&!(privacyOn()))return'<img class="avatar" src="'+ph+'" alt="">';
  if(showPhoto&&privacyOn())return'<img class="avatar" src="'+ph+'" alt="" style="filter:blur(5px)">';
  return'<div class="avatar">'+esc((m.name||"؟").trim().charAt(0))+"</div>";
};
function waLink(p){if(!p)return"#";
let d=String(p).replace(/[۰-۹]/g,x=>"۰۱۲۳۴۵۶۷۸۹".indexOf(x)).replace(/\D/g,"");
if(d.startsWith("0"))d="98"+d.slice(1);else if(!d.startsWith("98"))d="98"+d;
return"https://wa.me/"+d;}

/* ============ ضبط و پخش صدا ============ */
let _au=null;
function playAud(src){try{if(!src)return;src=safeMedia(src,"audio");if(!src)return;if(_au){_au.pause();}_au=new Audio(src);_au.play();}catch(e){toast("پخش ناموفق");}}
const AUD={};let _ai=0;
function audBtn(src,label){if(!src)return"";const k="a"+(++_ai);AUD[k]=src;
return'<button class="btn sm ghost" data-aud="'+k+'" aria-label="'+esc(label||"پخش صدا")+'">▶️</button>';}
function recordVoice(cb,cur){
const o=modal('<h3 style="font-weight:800">🎙 ضبط صدا</h3><div style="text-align:center;padding:8px"><div class="rec-time" id="recT">۰:۰۰</div>'+
'<div class="row" style="justify-content:center;margin-top:10px"><button class="btn d" id="recGo" style="min-width:130px">● شروع ضبط</button>'+
(cur?'<button class="btn ghost" id="recPlay">▶️ پخش قبلی</button><button class="btn ghost" id="recDel">🗑 حذف</button>':"")+"</div>"+
'<p class="stat-line" style="margin-top:8px">حداکثر ۶۰ ثانیه — برای صرفه‌جویی در حافظه دستگاه</p></div>'+
'<div class="row" style="margin-top:10px"><button class="btn p" style="flex:1" id="recOk">تأیید</button><button class="btn ghost" id="recCl">انصراف</button></div>');
let result=cur||null,mr=null,chunks=[],t0=null,iv=null;
const tm=$("#recT",o);
 $("#recCl",o).onclick=()=>{if(mr&&mr.state==="recording")mr.stop();if(iv)clearInterval(iv);o.remove();};
 $("#recOk",o).onclick=()=>{const wasRec=mr&&mr.state==="recording";
if(wasRec)mr.stop();if(iv)clearInterval(iv);
o.remove();
if(wasRec)setTimeout(()=>cb(result),450);else cb(result);};
if(cur){$("#recPlay",o).onclick=()=>playAud(cur);
 $("#recDel",o).onclick=()=>{result=null;$("#recPlay",o).remove();$("#recDel",o).remove();toast("حذف شد");};}
 $("#recGo",o).onclick=async()=>{
if(mr&&mr.state==="recording"){mr.stop();return;}
try{
const st=await navigator.mediaDevices.getUserMedia({audio:true});
mr=new MediaRecorder(st);chunks=[];
mr.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
mr.onstop=()=>{st.getTracks().forEach(t=>t.stop());
if(!chunks.length)return;
const b=new Blob(chunks,{type:mr.mimeType||"audio/webm"});
const r=new FileReader();r.onload=()=>{if(r.result&&r.result.length>350000){toast("⚠️ صدا خیلی طولانی است (حداکثر حدود ۳۰ ثانیه)");result=null;return;}result=r.result;
const go=$("#recGo",o);if(go){go.textContent="● شروع مجدد";go.className="btn d";}};
r.readAsDataURL(b);};
mr.start();t0=Date.now();
const go=$("#recGo",o);go.textContent="■ توقف";go.className="btn ghost";
iv=setInterval(()=>{const s=~~((Date.now()-t0)/1000);
tm.textContent=~~(s/60)+":"+String(s%60).padStart(2,"0");
if(s>=60&&mr&&mr.state==="recording"){mr.stop();toast("⏱ حداکثر زمان ضبط");}},250);
}catch(e){toast("⚠️ دسترسی به میکروفون داده نشد");}};
}

/* ============ تمام‌صفحه ============ */
function toggleFS(){try{
if(document.fullscreenElement||document.webkitFullscreenElement){(document.exitFullscreen||document.webkitExitFullscreen).call(document);}
else{const e=document.documentElement;
if(e.requestFullscreen)e.requestFullscreen().catch(()=>{});
else if(e.webkitRequestFullscreen)e.webkitRequestFullscreen();}}catch(err){}}
function fsOn(){try{const e=document.documentElement;
if(e.requestFullscreen)e.requestFullscreen().catch(()=>{});
else if(e.webkitRequestFullscreen)e.webkitRequestFullscreen();}catch(err){}}
function fsOff(){try{if(document.fullscreenElement||document.webkitFullscreenElement)(document.exitFullscreen||document.webkitExitFullscreen).call(document);}catch(err){}}

/* ============ انتخابگر تاریخ شمسی (سال + ماه) ============ */
function datePick(cur,cb){let j=cur||Jalali.today(),m=j.jm,y=j.jy,sel=cur;
const o=modal('<div id="dp"></div>');
const years=()=>{let h="";for(let yy=1310;yy<=1470;yy++)h+='<option value="'+yy+'"'+(yy===y?" selected":"")+">"+Jalali.toFa(yy)+"</option>";return h;};
const draw=()=>{const L=Jalali.mLen(y,m),first=Jalali.dow({jy:y,jm:m,jd:1}),t=Jalali.today();
let h='<div class="row" style="gap:8px;margin-bottom:12px"><select id="py" style="flex:1;font-weight:700" aria-label="انتخاب سال">'+years()+'</select><select id="pm2" style="flex:1.4;font-weight:700" aria-label="انتخاب ماه">'+Jalali.MN.map((n,i)=>'<option value="'+(i+1)+'"'+(i+1===m?" selected":"")+">"+n+"</option>").join("")+"</select></div>"+'<div class="cal-grid">';
for(const d of Jalali.DN)h+='<div class="hd">'+d.slice(0,3)+"</div>";
for(let i=0;i<first;i++)h+="<div></div>";
for(let d=1;d<=L;d++){const cl=(sel&&sel.jy===y&&sel.jm===m&&sel.jd===d)?"sel":((t.jy===y&&t.jm===m&&t.jd===d)?"today":"");h+='<button class="'+cl+'" data-d="'+d+'">'+Jalali.toFa(d)+"</button>";}
h+='</div><div class="row" style="margin-top:14px"><button class="btn p" style="flex:1" id="ok">تأیید</button><button class="btn ghost" id="cl">انصراف</button></div>';
 $("#dp",o).innerHTML=h;
 $("#py",o).onchange=e=>{y=+e.target.value;draw();};$("#pm2",o).onchange=e=>{m=+e.target.value;draw();};
 $("#cl",o).onclick=()=>o.remove();$("#ok",o).onclick=()=>{o.remove();if(sel)cb(sel);};
o.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{sel={jy:y,jm:m,jd:+b.dataset.d};draw();});};draw();}

/* ============ جلسات: هفتگی + خاص ============ */
function sessionEndAt(day,start,end){
  const parse=v=>String(v||"").match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  const sp=parse(start);if(!sp)return null;
  const startAt=new Date(day);startAt.setHours(+sp[1],+sp[2],0,0);
  const ep=parse(end);
  if(!ep)return new Date(startAt.getTime()+2*3600e3);
  const endAt=new Date(day);endAt.setHours(+ep[1],+ep[2],0,0);
  if(endAt<=startAt)endAt.setDate(endAt.getDate()+1);
  return endAt;
}
function nextClass(){const d=Store.get();if(!d.classes.length&&!(d.extra||[]).length)return null;
const now=new Date();let best=null;
for(let i=0;i<8;i++){const dt=new Date(now);dt.setDate(now.getDate()+i);const dw=(dt.getDay()+1)%7;
const iso=dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0")+"-"+String(dt.getDate()).padStart(2,"0");
for(const c of d.classes){if(c.dow!==dw)continue;
if(c.startDate&&iso<c.startDate)continue;
if(c.endDate&&iso>c.endDate)continue;
const t=new Date(dt),parts=String(c.start||"").match(/^([01]\d|2[0-3]):([0-5]\d)$/);if(!parts)continue;
t.setHours(+parts[1],+parts[2],0,0);
const endAt=sessionEndAt(dt,c.start,c.end);
if(endAt&&endAt>now&&(!best||t<best.t))best={t,c,date:Jalali.toJ(dt.getFullYear(),dt.getMonth()+1,dt.getDate())};}}
for(const ex of d.extra||[]){const j=Jalali.fromKey(ex.key);const g=Jalali.toG(j.jy,j.jm,j.jd);
const start=ex.start||"19:00",day=new Date(g.gy,g.gm-1,g.gd),parts=String(start).match(/^([01]\d|2[0-3]):([0-5]\d)$/);if(!parts)continue;
const t=new Date(day);t.setHours(+parts[1],+parts[2],0,0);
const endAt=sessionEndAt(day,start,ex.end);
if(endAt&&endAt>now&&(!best||t<best.t))best={t,c:{dow:Jalali.dow(j),start,end:ex.end,date:j,extra:true},date:j};}
return best;}
function curKey(){const now=Date.now();if(_sessionKeyCache.key&&now-_sessionKeyCache.ts<5000)return _sessionKeyCache.key;const nc=nextClass();const key=nc?Jalali.toKey(nc.date):null;_sessionKeyCache={key,ts:now};return key;}
const STK=["present","delay","absent","problem","online"],STL=["حاضر","تأخیر","غایب","مشکل","آنلاین"];
const ST={lbl:{present:"حاضر",delay:"تأخیر",absent:"غایب",problem:"مشکل",online:"آنلاین",none:"ثبت‌نشده"},cls:{present:"b-ok",delay:"b-warn",absent:"b-bad",problem:"b-prob",online:"b-on",none:"b-m"}};
const ROLES=[["attend","پیگیری حضور"],["fee","شهریه"],["hw","تکالیف"],["support","حامی (عضو قدیمی)"]];
const ROLE_ICONS={attend:"📞",fee:"💰",hw:"📋",support:"🤝"};
const ROLE_SHORT={attend:"حضور",fee:"شهریه",hw:"تکلیف",support:"حامی"};
function roleIconsHTML(roles){
  return (roles||[]).map(r=>{
    const title=ROLE_SHORT[r]||(ROLES.find(x=>x[0]===r)||[r,r])[1];
    const ico=ROLE_ICONS[r]||"•";
    return '<span class="role-ico" title="'+title+'" aria-label="'+title+'">'+ico+'</span>';
  }).join("");
}

function validSessionKey(k){if(typeof k!=="string"||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(k))return false;const p=k.split("-").map(Number);return p[0]>=1&&p[1]>=1&&p[1]<=12&&p[2]>=1&&p[2]<=Jalali.mLen(p[0],p[1]);}
function sessionSel(){const d=Store.get();const storedKey=d._lastSession;if(storedKey&&validSessionKey(storedKey)){const known=storedKey===curKey()||Object.prototype.hasOwnProperty.call(d.sessions||{},storedKey)||Object.prototype.hasOwnProperty.call(d.fees||{},storedKey)||(Array.isArray(d.homework)&&d.homework.some(h=>h&&h.key===storedKey))||(Array.isArray(d.tasks)&&d.tasks.some(t=>t&&t.key===storedKey));if(known)return storedKey;}const ck=curKey();return ck||null;}
function curFeeKey(){return sessionSel()||(Store.get()._lastFee||Jalali.toKey(Jalali.today()));}
const needsCall=st=>st!=="present"&&st!=="online";
function absCount(id){const s=Store.get().sessions||{};let a=0;
for(const k in s){const memberSessions=s[k]||{};const sessionData=memberSessions[id]||{};const st=sessionData.p2||sessionData.p1;if(st==="absent")a++;}return a;}

/* ============ وضعیت UI ============ */

