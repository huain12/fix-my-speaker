
(function(){
"use strict";
// Theme
var saved=null; try{saved=localStorage.getItem('fms-theme');}catch(e){}
if(saved)document.documentElement.setAttribute('data-theme',saved);
document.addEventListener('click',function(e){
  if(e.target.id==='themeBtn'){var cur=document.documentElement.getAttribute('data-theme')==='light'?'dark':'light';document.documentElement.setAttribute('data-theme',cur);try{localStorage.setItem('fms-theme',cur);}catch(err){}}
  if(e.target.id==='burger'){var n=document.getElementById('navlinks');if(n)n.classList.toggle('open');}
});
// Tool search
var search=document.getElementById('toolSearch');
if(search){search.addEventListener('input',function(){var q=search.value.toLowerCase();document.querySelectorAll('.toolcard').forEach(function(c){c.style.display=c.textContent.toLowerCase().indexOf(q)>-1?'':'none';});});}

// ---- Audio engine (single session, no overlap) ----
var AC=window.AudioContext||window.webkitAudioContext;
var ctx=null,osc=null,gain=null,analyser=null,noiseSrc=null,panner=null;
var playing=false,paused=false,timer=null,remain=0,total=0,raf=null,pulseInt=null,sweepNodes=null,seqGen=0,seqTimeout=null,drawing=false;
function $(id){return document.getElementById(id);}
function setStatus(t){var s=$('status');if(s)s.textContent=t;}
function fmt(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2);}
function ensureCtx(){if(!AC){setStatus('Web Audio is not supported in this browser.');return false;}if(!ctx){ctx=new AC();analyser=ctx.createAnalyser();analyser.fftSize=2048;analyser.connect(ctx.destination);}if(ctx.state==='suspended')ctx.resume();return true;}
function vol(){var v=$('volume');return v?Math.min(0.6,parseFloat(v.value)):0.15;}
function freq(){var f=$('freqNum');if(f&&f.value)return Math.min(20000,Math.max(20,parseFloat(f.value)||165));var r=$('freq');return r?parseFloat(r.value):165;}
function dur(){var d=$('duration');if(!d)return 30;if(d.value==='custom'){var c=$('customDur');return Math.min(600,Math.max(1,parseFloat(c&&c.value)||30));}return parseFloat(d.value)||30;}
function draw(){
  if(drawing)return;var cv=$('wave');if(!cv||!analyser)return;drawing=true;var g=cv.getContext('2d');
  function frame(){raf=requestAnimationFrame(frame);var w=cv.width=cv.offsetWidth*2,h=cv.height=280;g.fillStyle='#03060f';g.fillRect(0,0,w,h);
    var mode=cv.getAttribute('data-mode')||'wave';
    if(mode==='spectrum'){var fd=new Uint8Array(analyser.frequencyBinCount);analyser.getByteFrequencyData(fd);var bars=64,bw=w/bars;for(var i=0;i<bars;i++){var v=fd[Math.floor(i*fd.length/bars/2)]/255;var bh=v*h;var gr=g.createLinearGradient(0,h,0,h-bh);gr.addColorStop(0,'#1e90ff');gr.addColorStop(1,'#8b5cff');g.fillStyle=gr;g.fillRect(i*bw+2,h-bh,bw-4,bh);}}
    else{var td=new Uint8Array(analyser.fftSize);analyser.getByteTimeDomainData(td);g.lineWidth=4;g.strokeStyle='#19e3ff';g.beginPath();for(var j=0;j<td.length;j++){var x=j/td.length*w,y=td[j]/255*h;if(j===0)g.moveTo(x,y);else g.lineTo(x,y);}g.stroke();}
  }frame();
}
function cleanup(){
  seqGen++;if(seqTimeout)clearTimeout(seqTimeout);seqTimeout=null;drawing=false;
  if(timer)clearInterval(timer);timer=null;
  if(pulseInt)clearInterval(pulseInt);pulseInt=null;
  if(raf)cancelAnimationFrame(raf);raf=null;
  [osc,noiseSrc].forEach(function(n){if(n){try{n.stop();}catch(e){}try{n.disconnect();}catch(e){}}});
  osc=null;noiseSrc=null;
  if(gain){try{gain.disconnect();}catch(e){}gain=null;}
  if(panner){try{panner.disconnect();}catch(e){}panner=null;}
  playing=false;paused=false;
}
function stopAll(msg){
  seqGen++;if(seqTimeout)clearTimeout(seqTimeout);seqTimeout=null;
  if(gain&&ctx){var t=ctx.currentTime;try{gain.gain.cancelScheduledValues(t);gain.gain.setValueAtTime(gain.gain.value,t);gain.gain.linearRampToValueAtTime(0.0001,t+0.25);}catch(e){}}
  setTimeout(cleanup,280);
  setStatus(msg||'Stopped.');updateUI();
}
function updateUI(){
  var cd=$('countdown');if(cd)cd.textContent=fmt(remain);
  var pr=$('progress');if(pr){pr.max=total||1;pr.value=(total-remain)||0;}
  var fd=$('freqDisplay');if(fd)fd.textContent=Math.round(freq())+' Hz';
  var pb=$('pauseBtn');if(pb)pb.textContent=paused?'Resume':'Pause';
}
function startTimer(){
  total=dur();remain=total;updateUI();
  if(timer)clearInterval(timer);
  timer=setInterval(function(){if(paused)return;remain-=0.25;updateUI();if(remain<=0){stopAll('Session finished.');}},250);
}
function makeGain(pan){
  gain=ctx.createGain();gain.gain.value=0.0001;
  var dest=analyser;
  if(typeof pan==='number'&&ctx.createStereoPanner){panner=ctx.createStereoPanner();panner.pan.value=pan;panner.connect(analyser);dest=panner;}
  gain.connect(dest);
  gain.gain.linearRampToValueAtTime(vol(),ctx.currentTime+0.4);
  return gain;
}
function startTone(opts){
  opts=opts||{};if(playing){stopAll('Restarting…');setTimeout(function(){startTone(opts);},320);return;}
  if(!ensureCtx())return;
  var f=opts.frequency||freq();
  osc=ctx.createOscillator();osc.type=opts.wave||(($('waveType')||{}).value)||'sine';osc.frequency.value=f;
  osc.connect(makeGain(opts.pan));osc.start();
  playing=true;paused=false;setStatus('Playing '+Math.round(f)+' Hz…');draw();startTimer();updateUI();
  if(opts.pulse){var on=true;pulseInt=setInterval(function(){if(!gain||paused)return;on=!on;gain.gain.linearRampToValueAtTime(on?vol():0.0001,ctx.currentTime+0.15);},600);}
  if(opts.sweep){var end=opts.sweepEnd||1000;osc.frequency.linearRampToValueAtTime(end,ctx.currentTime+dur());}
}
function startNoise(pink){
  if(playing){stopAll('Restarting…');setTimeout(function(){startNoise(pink);},320);return;}
  if(!ensureCtx())return;
  var len=ctx.sampleRate*2,buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
  var b0=0,b1=0,b2=0;
  for(var i=0;i<len;i++){var w=Math.random()*2-1;
    if(pink){b0=0.997*b0+0.029591*w;b1=0.985*b1+0.032534*w;b2=0.95*b2+0.048056*w;d[i]=(b0+b1+b2+w*0.05)*3.2;}
    else d[i]=w*0.6;}
  noiseSrc=ctx.createBufferSource();noiseSrc.buffer=buf;noiseSrc.loop=true;
  noiseSrc.connect(makeGain());noiseSrc.start();
  playing=true;paused=false;setStatus('Playing '+(pink?'pink':'white')+' noise…');draw();startTimer();updateUI();
}
function sequence(list){
  if(playing){stopAll();setTimeout(function(){sequence(list);},320);return;}
  if(!ensureCtx())return;
  var gen=++seqGen,i=0;
  total=list.reduce(function(a,x){return a+(x.ms||2000)/1000;},0);remain=total;
  if(timer)clearInterval(timer);
  timer=setInterval(function(){if(paused||gen!==seqGen)return;remain-=0.25;updateUI();},250);
  function next(){
    if(gen!==seqGen)return;
    if(i>=list.length){remain=0;updateUI();stopAll('Test sequence finished.');return;}
    var item=list[i++];setStatus(item.label+' \u2014 '+item.f+' Hz');
    osc=ctx.createOscillator();osc.type='sine';osc.frequency.value=item.f;
    osc.connect(makeGain(item.pan));osc.start();
    playing=true;paused=false;draw();updateUI();
    var left=item.ms||2000;
    (function step(){
      seqTimeout=setTimeout(function(){
        if(gen!==seqGen)return;
        if(paused){step();return;}
        left-=250;if(left>0){step();return;}
        if(osc){try{osc.stop();}catch(e){}try{osc.disconnect();}catch(e){}}osc=null;
        if(gain){try{gain.disconnect();}catch(e){}gain=null;}
        if(panner){try{panner.disconnect();}catch(e){}panner=null;}
        playing=false;next();
      },250);
    })();
  }
  next();
}

var boostSrc=null,boostGain=null,boostComp=null;
function startBoost(){
  if(!ensureCtx())return;
  var fileEl=$('audioFile'),boostEl=$('boost');
  var boost=boostEl?parseFloat(boostEl.value)||1.5:1.5;
  if(fileEl&&fileEl.files&&fileEl.files[0]){
    if(boostSrc){try{boostSrc.pause();}catch(e){}}
    boostSrc=new Audio(URL.createObjectURL(fileEl.files[0]));
    var src=ctx.createMediaElementSource(boostSrc);
    boostGain=ctx.createGain();boostGain.gain.value=boost;
    boostComp=ctx.createDynamicsCompressor();
    src.connect(boostGain);boostGain.connect(boostComp);boostComp.connect(analyser);
    boostSrc.play();playing=true;paused=false;draw();
    setStatus('Playing your file at '+boost.toFixed(1)+'x browser gain. This cannot raise your device system volume beyond its maximum.');
    total=dur();remain=total;startTimer();updateUI();return;
  }
  startTone({frequency:440});
  setStatus('Demo tone playing. Choose an audio file to hear browser gain boost on your own sound.');
}
document.addEventListener('input',function(e){
  if(e.target.id==='boost'){var b=$('boostDisplay');if(b)b.textContent=parseFloat(e.target.value).toFixed(1)+'x';
    if(boostGain&&ctx)boostGain.gain.linearRampToValueAtTime(parseFloat(e.target.value),ctx.currentTime+0.1);}
  if(e.target.className&&String(e.target.className).indexOf('diag-check')>-1){
    var boxes=document.querySelectorAll('.diag-check'),ok=0;boxes.forEach(function(x){if(x.checked)ok++;});
    var r=$('diagResult');if(r)r.textContent=ok+' of '+boxes.length+' checks passed. '+(ok===boxes.length?'Your speaker passed every listening check.':ok>=4?'Most checks passed — try the cleaner or water eject tool, then test again.':'Several checks failed — clean the grille gently, remove any case, restart the device, and seek repair if it stays the same.');
  }
});
// Wire controls if present
document.addEventListener('DOMContentLoaded',function(){
  var tool=document.body.getAttribute('data-tool')||'cleaner';
  var start=$('startBtn'),stop=$('stopBtn'),pause=$('pauseBtn'),restart=$('restartBtn');
  function doStart(){
    if(tool==='white-noise')return startNoise(false);
    if(tool==='pink-noise')return startNoise(true);
    if(tool==='speaker-test'||tool==='headphone-test')return sequence([{f:100,label:'Low'},{f:440,label:'Mid'},{f:1000,label:'High-mid'},{f:4000,label:'High'}]);
    if(tool==='left-right-test'){var m=($('channel')||{}).value||'both';
      if(m==='left')return startTone({frequency:440,pan:-1});
      if(m==='right')return startTone({frequency:440,pan:1});
      if(m==='alt')return sequence([{f:440,label:'Left',pan:-1},{f:440,label:'Right',pan:1},{f:440,label:'Left',pan:-1},{f:440,label:'Right',pan:1}]);
      return startTone({frequency:440,pan:0});}
    if(tool==='frequency-sweep'){var s=parseFloat(($('sweepStart')||{}).value)||100,e=parseFloat(($('sweepEnd')||{}).value)||1000;var desc=($('sweepMode')||{}).value==='desc';return startTone({frequency:desc?e:s,sweep:true,sweepEnd:desc?s:e});}
    if(tool==='dust-removal')return sequence([{f:120,label:'Dust pulse low',ms:3000},{f:165,label:'Dust pulse',ms:3000},{f:220,label:'Dust pulse high',ms:3000},{f:165,label:'Dust pulse',ms:3000}]);
    if(tool==='speaker-diagnostic')return sequence([{f:100,label:'Step 1 low tone',ms:2500},{f:440,label:'Step 2 mid tone',ms:2500},{f:1000,label:'Step 3 voice range',ms:2500},{f:4000,label:'Step 4 high tone',ms:2500},{f:440,label:'Step 5 left channel',pan:-1,ms:2500},{f:440,label:'Step 6 right channel',pan:1,ms:2500}]);
    if(tool==='volume-booster')return startBoost();
    if(tool==='speaker-cleaner'||tool==='water-eject'){var pulse=$('pulseMode')&&$('pulseMode').checked;return startTone({pulse:!!pulse});}
    return startTone({});
  }
  if(start)start.addEventListener('click',doStart);
  if(stop)stop.addEventListener('click',function(){stopAll('Stopped.');});
  if(restart)restart.addEventListener('click',function(){stopAll('Restarting…');setTimeout(doStart,340);});
  if(pause)pause.addEventListener('click',function(){
    if(!ctx||!playing)return;paused=!paused;
    if(paused)ctx.suspend();else ctx.resume();
    setStatus(paused?'Paused.':'Playing…');updateUI();});
  document.querySelectorAll('.preset').forEach(function(b){b.addEventListener('click',function(){
    document.querySelectorAll('.preset').forEach(function(x){x.classList.remove('active');});b.classList.add('active');
    var v=b.getAttribute('data-freq');var r=$('freq'),n=$('freqNum');if(r)r.value=v;if(n)n.value=v;
    if(osc)osc.frequency.linearRampToValueAtTime(parseFloat(v),ctx.currentTime+0.2);
    updateUI();});});
  ['freq','freqNum','volume','duration','customDur'].forEach(function(id){var el=$(id);if(!el)return;el.addEventListener('input',function(){
    if(id==='freq'&&$('freqNum'))$('freqNum').value=el.value;
    if(id==='freqNum'&&$('freq'))$('freq').value=el.value;
    if(id==='volume'&&gain&&!paused)gain.gain.linearRampToValueAtTime(vol(),ctx.currentTime+0.1);
    if((id==='freq'||id==='freqNum')&&osc)osc.frequency.linearRampToValueAtTime(freq(),ctx.currentTime+0.15);
    updateUI();});});
  document.querySelectorAll('[data-test-freq]').forEach(function(b){b.addEventListener('click',function(){startTone({frequency:parseFloat(b.getAttribute('data-test-freq'))});});});
  updateUI();
});
})();
