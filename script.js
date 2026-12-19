(() => {
"use strict";
const $=id=>document.getElementById(id);
const intro=$("intro"),wrap=$("wrap"),paper=$("paper"),flap=$("flap"),seal=$("seal"),hint=$("hint"),actions=$("actions"),soundBtn=$("sound"),soundLabel=$("soundLabel"),notice=$("notice"),languageBtn=$("language"),scrollHint=$("scrollHint");
let started=false,opened=false,dragStart=null,audioCtx=null,master=null,musicTimer=null,musicMuted=false,lang="kk";
const eventInfo={date:"2027-03-23",time:"18:00",venue:"«Інжу-Маржан»",addressKk:"Жамбыл даңғылы, 44, Тараз қаласы",addressRu:"проспект Жамбыла, 44, город Тараз"};
const translations={
kk:{eyebrow:"Махаббатпен және қуанышпен",coverNames:"Бахтияр & Нұрила",coverText:"Сізді ерекше күніміздің куәсі болуға шақырамыз",tap:"Экранға басыңыз",small:"Қуанышымызға ортақ болыңыз",greeting:"Құрметті қонақ!",message:"Сізді Бахтияр мен Нұриланың үйлену тойына арналған ақ дастарханымыздың қадірлі қонағы болуға шақырамыз!",names:"Бахтияр <span>&amp;</span> Нұрила",dateLabel:"Күні",date:"23 наурыз 2027 жыл",timeLabel:"Уақыты",time:"18:00",placeLabel:"Мейрамхана",venue:"«Інжу-Маржан» мейрамханасы",addressLabel:"Мекенжайы",address:eventInfo.addressKk,sign:"Ізгі ниетпен, той иелері",thanks:"Қуанышымызды бірге бөліскеніңізге қуаныштымыз!",copy:"♡　Күні, уақыты және мекенжайын көшіру",calendar:"Күнтізбеге қосу",copied:"Шақыру мәліметтері көшірілді ✓",copyError:"Көшіру мүмкін болмады. Қайта көріңіз.",calendarDone:"Күнтізбе файлы дайын ✓",footer:"Бахтияр & Нұрила · Махаббатпен",soundOn:"Қосулы",soundOff:"Өшірулі"},
ru:{eyebrow:"С любовью и радостью",coverNames:"Бахтияр & Нурила",coverText:"Приглашаем вас разделить с нами этот особенный день",tap:"Нажмите на экран",small:"Разделите с нами этот счастливый день",greeting:"Дорогой гость!",message:"Приглашаем вас стать дорогим гостем на свадебном торжестве Бахтияра и Нурилы!",names:"Бахтияр <span>&amp;</span> Нурила",dateLabel:"Дата",date:"23 марта 2027 года",timeLabel:"Время",time:"18:00",placeLabel:"Ресторан",venue:"Ресторан «Инжу Маржан»",addressLabel:"Адрес",address:eventInfo.addressRu,sign:"С теплом и уважением, семьи молодожёнов",thanks:"Будем счастливы разделить этот день вместе с вами!",copy:"♡　Скопировать дату, время и адрес",calendar:"Добавить в календарь",copied:"Данные приглашения скопированы ✓",copyError:"Не удалось скопировать. Попробуйте ещё раз.",calendarDone:"Файл календаря готов ✓",footer:"Бахтияр & Нурила · С любовью",soundOn:"Включена",soundOff:"Выключена"}
};
function applyLanguage(){
 const data=translations[lang];document.documentElement.lang=lang;
 document.querySelectorAll("[data-i18n]").forEach(el=>{const value=data[el.dataset.i18n];if(value!==undefined)el.innerHTML=value});
 languageBtn.textContent=lang==="kk"?"RU":"ҚАЗ";
 languageBtn.setAttribute("aria-label",lang==="kk"?"Переключить на русский":"Қазақ тіліне ауысу");
 soundLabel.textContent=musicMuted?data.soundOff:data.soundOn;
}
languageBtn.addEventListener("click",()=>{lang=lang==="kk"?"ru":"kk";applyLanguage()});
applyLanguage();
function updateSoundButton(){soundLabel.textContent=musicMuted?translations[lang].soundOff:translations[lang].soundOn;soundBtn.setAttribute("aria-label",musicMuted?"Музыканы қосу":"Музыканы өшіру")}
function playNote(f,t,d,v){
 const oscillator=audioCtx.createOscillator(),gain=audioCtx.createGain();
 oscillator.type="sine";oscillator.frequency.setValueAtTime(f,t);
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(v,t+.18);gain.gain.exponentialRampToValueAtTime(.0001,t+d);
 oscillator.connect(gain);gain.connect(master);oscillator.start(t);oscillator.stop(t+d+.04);
}
function startMusic(){
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  audioCtx=audioCtx||new AC();if(audioCtx.state==="suspended")audioCtx.resume().catch(()=>{});
  if(master)return;
  master=audioCtx.createGain();master.gain.value=musicMuted?0:.012;master.connect(audioCtx.destination);
  const chords=[[261.63,329.63,392],[220,261.63,329.63],[174.61,220,261.63],[196,246.94,293.66]],melody=[523.25,493.88,440,392,440,523.25,587.33,523.25,440,392,349.23,392];let step=0;
  const phrase=()=>{if(!audioCtx||!master)return;const now=audioCtx.currentTime;chords[step%4].forEach((f,i)=>playNote(f,now+i*.16,3.8,.018));playNote(melody[step%melody.length],now+.45,2.8,.026);step++};
  phrase();musicTimer=window.setInterval(phrase,3800);
 }catch(error){/* Audio is optional; the invitation remains usable. */}
}
function begin(){if(started)return;started=true;intro.classList.add("hidden");wrap.classList.add("show");if(!musicMuted)startMusic();window.setTimeout(()=>{if(!opened)hint.classList.add("visible")},750)}
function openLetter(){
 if(!started){begin();return}if(opened)return;opened=true;hint.classList.remove("visible");
 wrap.classList.add("hearting");seal.classList.add("gone");
 window.setTimeout(()=>flap.classList.add("open"),350);
 window.setTimeout(()=>paper.classList.add("rising"),750);
 window.setTimeout(()=>wrap.classList.add("falling"),3850);
 window.setTimeout(()=>{actions.classList.add("visible");scrollHint.hidden=false},5050);
}
intro.addEventListener("click",begin);
wrap.addEventListener("pointerdown",event=>{if(!started){begin();return}if(opened)return;dragStart=event.clientY});
wrap.addEventListener("pointerup",event=>{if(dragStart!==null&&dragStart-event.clientY>12)openLetter();dragStart=null});
wrap.addEventListener("pointercancel",()=>{dragStart=null});
wrap.addEventListener("click",()=>{if(started&&!opened)openLetter()});
soundBtn.addEventListener("click",()=>{
 musicMuted=!musicMuted;
 if(!musicMuted){startMusic();if(audioCtx&&master)master.gain.setTargetAtTime(.012,audioCtx.currentTime,.25)}
 else if(audioCtx&&master)master.gain.setTargetAtTime(0,audioCtx.currentTime,.25);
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
function icsEscape(value){return value.replace(/\\/g,"\\\\").replace(/\n/g,"\\n").replace(/,/g,"\\,").replace(/;/g,"\\;")}
$("calendar").addEventListener("click",()=>{
 const title=lang==="kk"?"Бахтияр мен Нұриланың үйлену тойы":"Свадьба Бахтияра и Нурилы";
 const location=lang==="kk"?eventInfo.addressKk:eventInfo.addressRu;
 const now=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
 const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Wedding Invitation//KK-RU","CALSCALE:GREGORIAN","METHOD:PUBLISH","BEGIN:VEVENT","UID:bakhtiyar-nurila-20270323T180000@invitation","DTSTAMP:"+now,"DTSTART:20270323T130000Z","DTEND:20270323T140000Z","SUMMARY:"+icsEscape(title),"LOCATION:"+icsEscape(eventInfo.venue+", "+location),"DESCRIPTION:"+icsEscape(title+" · 23.03.2027 · 18:00"),"END:VEVENT","END:VCALENDAR"];
 const blob=new Blob([lines.join("\r\n")],{type:"text/calendar;charset=utf-8"}),url=URL.createObjectURL(blob),link=document.createElement("a");
 link.href=url;link.download="Bakhtiyar-Nurila-23-03-2027.ics";link.style.display="none";document.body.appendChild(link);link.click();link.remove();
 window.setTimeout(()=>URL.revokeObjectURL(url),3000);notice.textContent=translations[lang].calendarDone;
});
scrollHint.addEventListener("click",()=>actions.scrollIntoView({behavior:"smooth",block:"center"}));
window.addEventListener("pagehide",()=>{if(musicTimer)window.clearInterval(musicTimer);if(audioCtx&&audioCtx.state!=="closed")audioCtx.close().catch(()=>{})});
})();