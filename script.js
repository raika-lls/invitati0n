(() => {
"use strict";
const $=id=>document.getElementById(id);
const intro=$("intro"),wrap=$("wrap"),paper=$("paper"),flap=$("flap"),seal=$("seal"),hint=$("hint"),actions=$("actions"),soundBtn=$("sound"),notice=$("notice");
let started=false,opened=false,dragStart=null,audioCtx=null,master=null,musicTimer=null,musicMuted=false;
const eventInfo={title:"Бахтияр мен Нұриланың үйлену тойы",date:"",time:"",address:""};
function startMusic(){
 try{
  const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)return;
  audioCtx=audioCtx||new AudioContext();if(audioCtx.state==="suspended")audioCtx.resume().catch(()=>{});
  if(master)return;master=audioCtx.createGain();master.gain.value=.022;master.connect(audioCtx.destination);
  const chords=[[261.63,329.63,392],[220,261.63,329.63],[174.61,220,261.63],[196,246.94,293.66]];
  const melody=[523.25,493.88,440,392,440,523.25,587.33,523.25,440,392,349.23,392];let step=0;
  const note=(frequency,when,duration,volume)=>{const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type="sine";osc.frequency.setValueAtTime(frequency,when);gain.gain.setValueAtTime(.0001,when);gain.gain.exponentialRampToValueAtTime(volume,when+.18);gain.gain.exponentialRampToValueAtTime(.0001,when+duration);osc.connect(gain);gain.connect(master);osc.start(when);osc.stop(when+duration+.05)};
  const phrase=()=>{if(!audioCtx||!master)return;const now=audioCtx.currentTime,chord=chords[step%chords.length];chord.forEach((freq,i)=>note(freq,now+i*.2,3.4,.035));note(melody[step%melody.length],now+.55,2.4,.04);step++};
  phrase();musicTimer=window.setInterval(phrase,3600);soundBtn.classList.add("visible");soundBtn.textContent="♫ Музыка: қосулы";
 }catch(error){soundBtn.textContent="♫ Музыка қолжетімсіз"}
}
function begin(){if(started)return;started=true;intro.classList.add("hidden");wrap.classList.add("show");startMusic();window.setTimeout(()=>{if(!opened)hint.classList.add("visible")},900)}
function openLetter(){if(!started){begin();return}if(opened)return;opened=true;hint.classList.remove("visible");seal.classList.add("gone");flap.classList.add("open");paper.classList.add("rising");window.setTimeout(()=>wrap.classList.add("falling"),1550);window.setTimeout(()=>actions.classList.add("visible"),3150)}
intro.addEventListener("click",begin);
wrap.addEventListener("pointerdown",event=>{if(!started){begin();return}if(opened)return;dragStart=event.clientY});
wrap.addEventListener("pointerup",event=>{if(dragStart!==null&&dragStart-event.clientY>18)openLetter();dragStart=null});
wrap.addEventListener("pointercancel",()=>{dragStart=null});
wrap.addEventListener("click",()=>{if(started&&!opened)openLetter()});
soundBtn.addEventListener("click",()=>{if(!master||!audioCtx)return;musicMuted=!musicMuted;master.gain.setTargetAtTime(musicMuted?0:.022,audioCtx.currentTime,.2);soundBtn.textContent=musicMuted?"♫ Музыка: өшірулі":"♫ Музыка: қосулы"});
$("copy").addEventListener("click",async()=>{const text=eventInfo.title+"\nКүні: "+(eventInfo.date||"Әзірге нақтыланады")+"\nУақыты: "+(eventInfo.time||"Әзірге нақтыланады")+"\nМекенжайы: "+(eventInfo.address||"Әзірге нақтыланады");try{await navigator.clipboard.writeText(text);notice.textContent="Шақыру мәліметтері көшірілді ✓"}catch(error){notice.textContent="Көшіру үшін браузерге рұқсат беріңіз"}});
$("calendar").addEventListener("click",()=>{if(!eventInfo.date||!eventInfo.time||!eventInfo.address){notice.textContent="Күнін, уақытын және мекенжайын қосқаннан кейін күнтізбеге сақтауға болады.";return}const date=eventInfo.date.replaceAll("-","");const time=eventInfo.time.replace(":","")+"00";const [hours,minutes]=eventInfo.time.split(":").map(Number);const endMinutes=hours*60+minutes+240;const endDate=new Date(2000,0,1,Math.floor(endMinutes/60),endMinutes%60);const endTime=String(endDate.getHours()).padStart(2,"0")+String(endDate.getMinutes()).padStart(2,"0")+"00";const ics=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Invitation//KK","BEGIN:VEVENT","UID:bakhtiyar-nurila-wedding@invitation","DTSTAMP:"+new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,""),"DTSTART:"+date+"T"+time,"DTEND:"+date+"T"+endTime,"SUMMARY:"+eventInfo.title,"LOCATION:"+eventInfo.address,"DESCRIPTION:Үйлену тойына шақыру","END:VEVENT","END:VCALENDAR"].join("\r\n");const blob=new Blob([ics],{type:"text/calendar;charset=utf-8"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="Bakhtiyar-Nurila-wedding.ics";document.body.appendChild(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);notice.textContent="Күнтізбе файлы дайын ✓"});
window.addEventListener("pagehide",()=>{if(musicTimer)window.clearInterval(musicTimer);if(audioCtx&&audioCtx.state!=="closed")audioCtx.close().catch(()=>{})});
})();