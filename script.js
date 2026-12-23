(() => {
"use strict";
const $=id=>document.getElementById(id);
const intro=$("intro"),wrap=$("wrap"),paper=$("paper"),flap=$("flap"),seal=$("seal"),hint=$("hint"),actions=$("actions"),soundBtn=$("sound"),soundLabel=$("soundLabel"),notice=$("notice"),languageBtn=$("language"),scrollHint=$("scrollHint");
let started=false,opened=false,dragStart=null,audioCtx=null,master=null,musicTimer=null,musicMuted=false,lang="kk";
const eventInfo={date:"2027-03-23",time:"18:00",venue:"«Інжу-Маржан»",addressKk:"Жамбыл даңғылы, 44, Тараз қаласы",addressRu:"проспект Жамбыла, 44, город Тараз"};
const translations={
kk:{coverNames:"Бахтияр & Нурила",coverText:"Сізді ерекше күніміздің куәсі болуға шақырамыз",tap:"Экранға басыңыз",small:"Қуанышымызға ортақ болыңыз",greeting:"Құрметті қонақ!",message:"Сізді Бахтияр мен Нуриланың үйлену тойына арналған ақ дастарханымыздың қадірлі қонағы болуға шақырамыз!",names:"Бахтияр <span>&amp;</span> Нурила",dateLabel:"Күні",date:"23 наурыз 2027 жыл",timeLabel:"Уақыты",time:"18:00",placeLabel:"Мейрамхана",venue:"«Інжу-Маржан» мейрамханасы",addressLabel:"Мекенжайы",address:eventInfo.addressKk,sign:"Ізгі ниетпен, той иелері<span class=\"sign-names\">Қайрат &amp; Гульжан</span>",thanks:"Қуанышымызды бірге бөліскеніңізге қуаныштымыз!",copy:"♡　Күні, уақыты және мекенжайын көшіру",tugis:"2GIS-те көру",copied:"Шақыру мәліметтері көшірілді ✓",copyError:"Көшіру мүмкін болмады. Қайта көріңіз.",calendarDone:"Күнтізбе файлы дайын ✓",soundOn:"Қосулы",soundOff:"Өшірулі"},
ru:{coverNames:"Бахтияр & Нурила",coverText:"Приглашаем вас разделить с нами этот особенный день",tap:"Нажмите на экран",small:"Разделите с нами этот счастливый день",greeting:"Дорогой гость!",message:"Приглашаем вас стать дорогим гостем на свадебном торжестве Бахтияра и Нурилы!",names:"Бахтияр <span>&amp;</span> Нурила",dateLabel:"Дата",date:"23 марта 2027 года",timeLabel:"Время",time:"18:00",placeLabel:"Ресторан",venue:"Ресторан «Инжу Маржан»",addressLabel:"Адрес",address:eventInfo.addressRu,sign:"С теплом и уважением, семьи молодожёнов<span class=\"sign-names\">Кайрат и Гульжан</span>",thanks:"Будем счастливы разделить этот день вместе с вами!",copy:"♡　Скопировать дату, время и адрес",tugis:"Посмотреть в 2GIS",copied:"Данные приглашения скопированы ✓",copyError:"Не удалось скопировать. Попробуйте ещё раз.",calendarDone:"Файл календаря готов ✓",soundOn:"Включена",soundOff:"Выключена"}
};
/* Адрес воркера (без токена!). После деплоя замените YOUR-SUBDOMAIN и обновите connect-src в index.html. */
const RSVP_ENDPOINT="https://invitati0n.invitationr.workers.dev/rsvp";
Object.assign(translations.kk,{cueText:"Төмен жылжытыңыз - қатысуыңызды растаңыз",rsvpNote:"Бір отбасы бір рет қана толтырады: жалпы адам санын көрсетіңіз",rsvpTitle:"Біз сізді күтеміз ♡",rsvpSub:"Қатысуыңызды растауыңызды сұраймыз",nameLabel:"Аты-жөніңіз (ФИО)",guestsLabel:"Қанша адам келесіздер?",namePh:"Мысалы: Асанов Әли",rsvpSubmit:"♡　Я буду",rsvpUpdate:"♡　Жауапты жаңарту",sending:"Жіберілуде…",sent:"Рахмет! Жауабыңыз қабылданды ✓",updated:"Жауабыңыз жаңартылды ✓",sameAnswer:"Бұл жауап бұрыннан сақталған ✓",badName:"Аты-жөніңізді толық жазыңыз (тек әріптер).",rsvpError:"Жіберу мүмкін болмады. Қайта көріңіз.",rateLimited:"Тым жиі жіберілді. Сәл күтіп, қайта көріңіз."});
Object.assign(translations.ru,{cueText:"Листайте вниз - подтвердите присутствие",rsvpNote:"Одна семья заполняет анкету один раз: укажите общее количество человек",rsvpTitle:"Мы вас ждём ♡",rsvpSub:"Просим подтвердить ваше присутствие",nameLabel:"Ваше ФИО",guestsLabel:"Сколько человек придёт?",namePh:"Например: Асанов Али",rsvpSubmit:"♡　Я буду",rsvpUpdate:"♡　Обновить ответ",sending:"Отправляем…",sent:"Спасибо! Ваш ответ получен ✓",updated:"Ответ обновлён ✓",sameAnswer:"Такой ответ уже сохранён ✓",badName:"Укажите ФИО полностью (только буквы).",rsvpError:"Не удалось отправить. Попробуйте ещё раз.",rateLimited:"Слишком много попыток. Подождите немного и попробуйте снова."});
function applyLanguage(){
 const data=translations[lang];document.documentElement.lang=lang;
 document.querySelectorAll("[data-i18n]").forEach(el=>{const value=data[el.dataset.i18n];if(value!==undefined)el.innerHTML=value});
 $("rsvpName").placeholder=data.namePh;
 languageBtn.textContent=lang==="kk"?"RU":"ҚАЗ";
 languageBtn.setAttribute("aria-label",lang==="kk"?"Переключить на русский":"Қазақ тіліне ауысу");
 soundLabel.textContent=musicMuted?data.soundOff:data.soundOn;
}
languageBtn.addEventListener("click",()=>{lang=lang==="kk"?"ru":"kk";applyLanguage()});
applyLanguage();
function updateSoundButton(){soundLabel.textContent=musicMuted?translations[lang].soundOff:translations[lang].soundOn;soundBtn.setAttribute("aria-label",musicMuted?"Музыканы қосу":"Музыканы өшіру")}
const MUSIC_VOLUME=.48,FADE_SECONDS=7;
let song=null,fading=null,musicPlaying=false;
function fadeTo(v,sec){
 if(master&&audioCtx){const t=audioCtx.currentTime;master.gain.cancelScheduledValues(t);master.gain.setValueAtTime(master.gain.value,t);master.gain.linearRampToValueAtTime(v,t+sec);return}
 if(!song)return;window.clearInterval(fading);const from=song.volume,steps=Math.max(1,Math.round(sec*20));let n=0;
 fading=window.setInterval(()=>{n++;song.volume=Math.min(1,Math.max(0,from+(v-from)*n/steps));if(n>=steps)window.clearInterval(fading)},50);
}
function startMusic(){
 if(musicMuted)return;
 try{
  if(!song){
   song=new Audio("music.mp3");song.loop=true;song.preload="auto";song.volume=0;
   const AC=window.AudioContext||window.webkitAudioContext;
   if(AC){try{audioCtx=new AC();master=audioCtx.createGain();master.gain.value=0;audioCtx.createMediaElementSource(song).connect(master);master.connect(audioCtx.destination);song.volume=1}catch(e){audioCtx=null;master=null;song.volume=0}}
  }
  if(audioCtx&&audioCtx.state==="suspended")audioCtx.resume().catch(()=>{});
  const p=song.play();
  const ok=()=>{if(musicPlaying)return;musicPlaying=true;removeUnlock();fadeTo(MUSIC_VOLUME,FADE_SECONDS)};
  if(p&&p.then)p.then(()=>{if(!audioCtx||audioCtx.state==="running")ok();else audioCtx.resume().then(ok).catch(()=>{song.pause()})}).catch(()=>{});else ok();
 }catch(error){/* Audio is optional; the invitation remains usable. */}
}
const unlockEvents=["pointerdown","touchstart","touchend","click","keydown","wheel","scroll"];
function unlock(){if(!musicMuted)startMusic()}
function removeUnlock(){unlockEvents.forEach(e=>window.removeEventListener(e,unlock,true))}
unlockEvents.forEach(e=>window.addEventListener(e,unlock,{capture:true,passive:true}));
startMusic();
function stopMusic(){musicPlaying=false;fadeTo(0,.4);window.setTimeout(()=>{if(musicMuted&&song)song.pause()},600)}
function begin(){if(started)return;started=true;intro.classList.add("hidden");wrap.classList.add("show");if(!musicMuted)startMusic();window.setTimeout(()=>{if(!opened)hint.classList.add("visible")},750)}
function openLetter(){
 if(!started){begin();return}if(opened)return;opened=true;hint.classList.remove("visible");
 wrap.classList.add("hearting");seal.classList.add("gone");
 window.setTimeout(()=>flap.classList.add("open"),350);
 window.setTimeout(()=>paper.classList.add("rising"),750);
 window.setTimeout(()=>wrap.classList.add("falling"),3850);
 window.setTimeout(()=>{actions.classList.add("visible");window.setTimeout(showCue,600)},5050);
}
intro.addEventListener("click",begin);
wrap.addEventListener("pointerdown",event=>{if(!started){begin();return}if(opened)return;dragStart=event.clientY});
wrap.addEventListener("pointerup",event=>{if(dragStart!==null&&dragStart-event.clientY>12)openLetter();dragStart=null});
wrap.addEventListener("pointercancel",()=>{dragStart=null});
wrap.addEventListener("click",()=>{if(started&&!opened)openLetter()});
soundBtn.addEventListener("click",()=>{
 musicMuted=!musicMuted;
 if(!musicMuted)startMusic();else stopMusic();
 updateSoundButton();
});
async function copyText(text){
 if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(text);return true}
 const field=document.createElement("textarea");field.value=text;field.setAttribute("readonly","");field.style.position="fixed";field.style.opacity="0";field.style.pointerEvents="none";document.body.appendChild(field);field.select();field.setSelectionRange(0,field.value.length);let ok=false;try{ok=document.execCommand("copy")}catch(error){ok=false}field.remove();if(!ok)throw new Error("copy failed");return true;
}
$("copy").addEventListener("click",async()=>{
 const d=translations[lang];const content=(lang==="kk"?"Үйлену тойына шақыру":"Свадебное приглашение")+"\n"+d.dateLabel+": "+d.date+"\n"+d.timeLabel+": "+d.time+"\n"+d.placeLabel+": "+d.venue+"\n"+d.addressLabel+": "+d.address;
 try{await copyText(content);notice.textContent=d.copied}catch(error){notice.textContent=d.copyError}
});
/* ---------- RSVP ---------- */
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
function getClientId(){
 let id=store.get("rsvpClientId");
 if(!id||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)){
  if(window.crypto&&crypto.randomUUID)id=crypto.randomUUID();
  else{const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;const h=[...b].map(x=>x.toString(16).padStart(2,"0")).join("");id=h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20)}
  store.set("rsvpClientId",id);
 }
 return id;
}
const rsvpForm=$("rsvp"),rsvpName=$("rsvpName"),rsvpGuests=$("rsvpGuests"),rsvpSubmit=$("rsvpSubmit"),rsvpNotice=$("rsvpNotice");
const NAME_RE=/^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u;
function setSubmitLabel(){rsvpSubmit.dataset.i18n=store.get("rsvpSent")?"rsvpUpdate":"rsvpSubmit";rsvpSubmit.innerHTML=translations[lang][rsvpSubmit.dataset.i18n]}
(function restore(){
 const n=store.get("rsvpName"),g=store.get("rsvpGuestsValue");
 if(n)rsvpName.value=n;
 if(g&&[...rsvpGuests.options].some(o=>o.value===g))rsvpGuests.value=g;
 setSubmitLabel();
})();
languageBtn.addEventListener("click",setSubmitLabel);
rsvpForm.addEventListener("submit",async event=>{
 event.preventDefault();
 const d=translations[lang],name=rsvpName.value.normalize("NFKC").trim().replace(/\s+/g," "),guests=Number(rsvpGuests.value);
 rsvpName.removeAttribute("aria-invalid");
 if(name.length<2||name.length>80||!NAME_RE.test(name)){rsvpName.setAttribute("aria-invalid","true");rsvpNotice.textContent=d.badName;rsvpName.focus();return}
 rsvpSubmit.disabled=true;rsvpNotice.textContent=d.sending;
 const controller=new AbortController(),timer=window.setTimeout(()=>controller.abort(),12000);
 let code="network";
 try{
  const res=await fetch(RSVP_ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,guests,clientId:getClientId(),website:$("rsvpWebsite").value}),signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer"});
  const out=await res.json().catch(()=>({}));
  code=res.status+(out&&out.error?" "+out.error:"")+(out&&out.missing?" "+out.missing.join("+"):"");
  if(res.status===429){rsvpNotice.textContent=d.rateLimited;return}
  if(!res.ok||!out.ok)throw new Error("rsvp failed");
  const wasSent=!!store.get("rsvpSent");
  store.set("rsvpSent","1");store.set("rsvpName",name);store.set("rsvpGuestsValue",String(guests));
  rsvpNotice.textContent=out.updated===false&&wasSent?d.sameAnswer:(out.updated?d.updated:d.sent);
  setSubmitLabel();
 }catch(error){rsvpNotice.textContent=d.rsvpError+" ["+code+"]"}
 finally{window.clearTimeout(timer);rsvpSubmit.disabled=false}
});
/* ---------- Подсказка «листайте вниз» к форме ---------- */
const cue=$("scrollCue");let cueDone=false;
function showCue(){if(cueDone||!cue)return;cue.hidden=false;window.requestAnimationFrame(()=>cue.classList.add("visible"))}
function hideCue(){cueDone=true;if(!cue)return;cue.classList.remove("visible");window.setTimeout(()=>{cue.hidden=true},500)}
if("IntersectionObserver" in window)new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))hideCue()},{threshold:.3}).observe(rsvpForm);
cue.addEventListener("click",()=>{hideCue();rsvpForm.scrollIntoView({behavior:"smooth",block:"center"})});
scrollHint.addEventListener("click",()=>actions.scrollIntoView({behavior:"smooth",block:"center"}));
document.addEventListener("visibilitychange",()=>{if(!song)return;if(document.hidden){song.pause();musicPlaying=false}else if(!musicMuted)startMusic()});
window.addEventListener("pagehide",()=>{if(song)song.pause();if(audioCtx&&audioCtx.state!=="closed")audioCtx.close().catch(()=>{})});
})();