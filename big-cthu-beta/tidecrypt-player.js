/* Radio du phare : deux compositions originales, synthétisées hors ligne. */
(function(){
'use strict';
const radio=document.getElementById('tidecrypt-radio');
const selector=document.getElementById('tidecrypt-track');
const player=document.getElementById('tidecrypt-audio');
if(!radio||!selector||!player)return;

const tracks={
 phare:{
  step:.32,
  lead:[69,72,76,null,74,72,69,null,67,71,74,null,72,71,67,null,65,69,72,76,74,null,72,69,64,68,71,null,74,71,68,null],
  bass:[45,43,41,40]
 },
 corail:{
  step:.38,
  lead:[62,null,65,69,68,65,null,62,60,null,63,67,66,63,null,60,58,null,62,65,67,65,62,null,57,61,64,null,67,64,61,null],
  bass:[38,36,34,33]
 }
};
let source='';
const hz=n=>440*2**((n-69)/12);
function wave(song){
 const sampleRate=11025,N=Math.round(song.step*sampleRate),frames=N*song.lead.length;
 const wav=new ArrayBuffer(44+2*frames),view=new DataView(wav);
 function tag(offset,value){for(let i=0;i<value.length;i++)view.setUint8(offset+i,value.charCodeAt(i))}
 tag(0,'RIFF');view.setUint32(4,36+2*frames,true);tag(8,'WAVE');tag(12,'fmt ');
 view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
 view.setUint32(24,sampleRate,true);view.setUint32(28,2*sampleRate,true);
 view.setUint16(32,2,true);view.setUint16(34,16,true);tag(36,'data');view.setUint32(40,2*frames,true);
 for(let i=0;i<song.lead.length;i++){
  const note=song.lead[i],lead=note===null?0:hz(note),bass=hz(song.bass[Math.floor(i/8)]+(i%4===2?12:0));
  for(let n=0;n<N;n++){
   const t=n/sampleRate,envelope=Math.min(1,t/.014,(N-n)/(sampleRate*.075));
   const pulse=lead===0?0:((t*lead)%1<.27?1:-.37)*.16;
   const triangle=(4*Math.abs(((t*bass)%1)-.5)-1)*.075;
   view.setInt16(44+2*(i*N+n),(pulse+triangle)*envelope*32767,true);
  }
 }
 return new Blob([wav],{type:'audio/wav'});
}
function unload(){
 if(!source)return;
 player.pause();
 player.removeAttribute('src');
 player.load();
 URL.revokeObjectURL(source);
 source='';
}
function pick(){
 unload();
 const song=Object.prototype.hasOwnProperty.call(tracks,selector.value)?tracks[selector.value]:tracks.phare;
 source=URL.createObjectURL(wave(song));
 player.src=source;
}
radio.addEventListener('toggle',()=>{if(radio.open){if(!source)pick()}else unload()});
selector.addEventListener('change',()=>{if(radio.open)pick()});
new MutationObserver(()=>{
 if(document.documentElement.dataset.cthuTheme!=='tidecrypt'&&radio.open){radio.open=false;unload()}
}).observe(document.documentElement,{attributes:true,attributeFilter:['data-cthu-theme']});
window.addEventListener('pagehide',()=>{radio.open=false;unload()});
})();
