(() => {
"use strict";
const $=id=>document.getElementById(id);
const intro=$("intro"),wrap=$("wrap"),paper=$("paper"),flap=$("flap"),seal=$("seal"),hint=$("hint"),actions=$("actions"),soundBtn=$("sound");
let started=false,opened=false,dragStart=null,audioCtx=null,master=null,musicTimer=null,musicMuted=false;
const eventInfo={title:"Бахтияр мен Нұриланың үйлену тойы",date:"",time:"",address:""};
function startMusic(){
 try{
  const AudioContext=window.AudioContext||window.webkitAudioContext;
  if(!AudioContext)return;
  audioCtx=audioCtx||new AudioContext();
  if(audioCtx.state==="suspended")audioCtx.resume().catch(()=>{});
  if(master)return;
  master=audioCtx.createGain();master.gain.value=.026;master.connect(audioCtx.destination);
  // Gentle original major-key waltz-like arpeggio, synthesized locally.
  const chords=[[261.63,329.63,392,493.88],[220,261.63,329.63,392],[174.61,220,261.63,329.63],[196,246.94,293.66,392]];
  const melody=[523.25,493.88,440,392,440,523.25,587.33,523.25,440,392,349.23,392];
  let step=0;
  const note=(frequency,when,duration,volume)=>{
   const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();
   osc.type="sine";osc.frequency.setValueAtTime(frequency,when);
   gain.gain.setValueAtTime(.0001,when);
   gain.gain.exponentialRampToValueAtTime(volume,when+.12);
   gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
   osc.connect(gain);gain.connect(master);osc.start(when);osc.stop(when+duration+.05);
  };
  const phrase=()=>{
   if(!audioCtx||!master)return;
   const now=audioCtx.currentTime,chord=chords[step%chords.length];
   chord.forEach((freq,i)=>note(freq,now+i*.17,3.1,.045));
   note(melody[step%melody.length],now+.48,2.1,.055);
   note(melody[(step+3)%melody.length]*2,now+1.45,1.8,.018);
   step++;
  };
  phrase();musicTimer=window.setInterval(phrase,3200);
  soundBtn.classList.add("visible");soundBtn.textContent="♫ Музыка: қосулы";
 }catch(error){soundBtn.textContent="♫ Музыка қолжетімсіз"}
}
function begin(){
 if(started)return;
 started=true;intro.classList.add("hidden");wrap.classList.add("show");
 startMusic();
 window.setTimeout(()=>{if(!opened)hint.classList.add("visible")},850);
}
function openLetter(){
 if(!started){begin();return}
 if(opened)return;
 opened=true;hint.classList.remove("visible");seal.classList.add("gone");
 flap.classList.add("open");
 window.setTimeout(()=>{document.body.appendChild(paper);paper.classList.add("lifted")},360);
 window.setTimeout(()=>wrap.classList.add("falling"),2150);
 window.setTimeout(()=>actions.classList.add("visible"),3650);
}
intro.addEventListener("click",begin);
wrap.addEventListener("pointerdown",event=>{
 if(!started){begin();return}
 if(opened)return;
 dragStart=event.clientY;
});
wrap.addEventListener("pointerup",event=>{
 if(dragStart!==null&&dragStart-event.clientY>14)openLetter();
 dragStart=null;
});
wrap.addEventListener("pointercancel",()=>{dragStart=null});
wrap.addEventListener("click",()=>{if(started&&!opened)openLetter()});
soundBtn.addEventListener("click",()=>{
 if(!master||!audioCtx)return;
 musicMuted=!musicMuted;
 master.gain.setTargetAtTime(musicMuted?0:.026,audioCtx.currentTime,.18);
 soundBtn.textContent=musicMuted?"♫ Музыка: өшірулі":"♫ Музыка: қосулы";
});
$("copy").addEventListener("click",async()=>{
 const text=eventInfo.title+"\nКүні: "+(eventInfo.date||"нақтыланады")+"\nУақыты: "+(eventInfo.time||"нақтыланады")+"\nМекенжайы: "+(eventInfo.address||"нақтыланады");
 const button=$("copy");
 try{
  if(!navigator.clipboard||!window.isSecureContext)throw new Error("Clipboard unavailable");
  await navigator.clipboard.writeText(text);button.textContent="Көшірілді ✓";
 }catch(error){
  const field=document.createElement("textarea");field.value=text;field.setAttribute("readonly","");
  field.style.position="fixed";field.style.opacity="0";document.body.appendChild(field);field.select();
  try{document.execCommand("copy");button.textContent="Көшірілді ✓"}catch(copyError){button.textContent="Көшіру мүмкін болмады"}
  field.remove();
 }
});
$("calendar").addEventListener("click",()=>{
 const params=new URLSearchParams({action:"TEMPLATE",text:eventInfo.title,details:"Үйлену тойына шақыру"});
 if(eventInfo.date&&/^\d{4}-\d{2}-\d{2}$/.test(eventInfo.date)){
  params.set("dates",eventInfo.date.replaceAll("-","")+"T100000/"+eventInfo.date.replaceAll("-","")+"T140000");
 }
 const url="https://calendar.google.com/calendar/render?"+params.toString();
 window.open(url,"_blank","noopener,noreferrer");
});
window.addEventListener("pagehide",()=>{
 if(musicTimer)window.clearInterval(musicTimer);
 if(audioCtx&&audioCtx.state!=="closed")audioCtx.close().catch(()=>{});
});
})();