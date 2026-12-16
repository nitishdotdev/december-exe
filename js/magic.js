import { MIDNIGHTS } from "./countdown.js";

const panel = document.createElement('dialog');
panel.id = 'magic-panel';
panel.setAttribute('aria-label', 'Preview Magic');
panel.innerHTML = `
  <form method="dialog"><button class="chip">Close</button></form>
  <h2>Preview Magic</h2>
  <p>Sample scenes only. Your real countdowns stay on local time.</p>
  <label>Light
    <select id="light">
      <option value="08">Morning</option><option value="14">Afternoon</option>
      <option value="17">Evening</option><option value="22" selected>Night</option>
    </select>
  </label>
  <label>Season
    <select id="season">
      <option value="2026-12-24">Christmas Eve</option><option value="2026-12-25">Christmas Day</option>
      <option value="2026-12-28">Reflection</option><option value="2026-12-31">December 31</option>
      <option value="2027-01-01">January 1</option>
    </select>
  </label>
  <label>Snow
    <select id="density">
      <option value="">Your preference</option><option>off</option><option>light</option>
      <option>normal</option><option>heavy</option>
    </select>
  </label>
  <button class="btn primary" id="sample-scene">View cabin</button>
  <h3>Greeting reveals</h3>
  <button class="chip" data-sample="christmas">Christmas</button>
  <button class="chip" data-sample="newyear">New Year</button>
  <h3>Midnight films · spoilers</h3>
  <label><input type="checkbox" id="chime"> Play bells</label>
  <button class="chip" data-film="christmas">Christmas</button>
  <button class="chip" data-film="newyear">New Year</button>`;
const film = document.createElement('dialog');
film.id = 'midnight-film';
film.setAttribute('aria-label','Midnight celebration');
film.innerHTML = `
  <canvas aria-hidden="true"></canvas>
  <div class="film-copy" role="status"></div>
  <small></small>
  <div class="film-tools">
    <button class="chip" id="replay">Replay</button>
    <button class="chip" id="clean">Hide controls</button>
    <button class="chip" id="exit-film">Exit</button>
  </div>`;
const exit = document.createElement('button');
exit.id = 'exit-scene';
exit.className = 'chip';
exit.textContent = 'Preview · Exit';
exit.hidden = true;
document.body.append(panel, film, exit);
const $ = id => document.getElementById(id);
const send = (name,detail) => window.dispatchEvent(new CustomEvent(name,{detail}));
$('magic').onclick = () => panel.showModal();
$('sample-scene').onclick = () => {
  panel.close();
  document.body.dataset.preview = $('season').value + 'T' + $('light').value + ':00:00';
  send('preview-snow',$('density').value || null);
  window.scrollTo({top:0,behavior:'instant'});
  exit.hidden = false;
  exit.focus({preventScroll:true});
};
function reset() {
  if (exit.hidden) return;
  delete document.body.dataset.preview;
  send('preview-snow',null);
  exit.hidden = true;
}
exit.onclick = () => { reset(); $('magic').focus(); };
for (const button of panel.querySelectorAll('[data-sample]')) {
  button.onclick = () => { reset(); panel.close(); send('sample-wish',button.dataset.sample); };
}

const canvas = film.querySelector('canvas');
const ctx = canvas.getContext('2d');
const copy = film.querySelector('.film-copy');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let frame, timer, audio, current, sample, midnight;

function bells() {
  if (!window.AudioContext) return;
  try {
    audio = new AudioContext();
    [659, 988, 1318, 880, 1175, 1318].forEach((hz,i) => {
      const osc = audio.createOscillator();
      const amp = audio.createGain();
      const start = audio.currentTime + Math.max(0,(midnight-Date.now())/1000) + i*.42;
      osc.frequency.value = hz;
      amp.gain.setValueAtTime(.001,start);
      amp.gain.linearRampToValueAtTime(.06,start+.02);
      amp.gain.exponentialRampToValueAtTime(.0001,start+2);
      osc.connect(amp).connect(audio.destination);
      osc.start(start);
      osc.stop(start+2);
    });
  } catch { /* Silent playback remains available. */ }
}

function stop() {
  cancelAnimationFrame(frame);
  clearTimeout(timer);
  audio?.close().catch(()=>{});
  audio = null;
}
function play(key, target) {
  stop();
  panel.close();
  reset();
  sample = target == null;
  current = key;
  midnight = target ?? (Date.now() + 10000);
  film.querySelector('small').textContent = sample ? 'Preview · December.exe' : 'December.exe';
  film.classList.remove('clean');
  copy.textContent = '';
  if (!film.open) film.showModal();
  send("film-volume", .18);
  $('exit-film').focus();
  if (sample && $('chime').checked) bells();
  render();
}
for (const button of panel.querySelectorAll('[data-film]')) {
  button.onclick = () => play(button.dataset.film);
}
$('exit-film').onclick = () => film.close();
$('replay').onclick = () => play(current);
$('clean').onclick = () => {
  film.classList.add('clean');
  film.focus();
};
function restore() {
  if (film.classList.contains('clean')) {
    film.classList.remove('clean');
    $('clean').focus();
  }
}
canvas.onclick = restore;
film.onkeydown = event => { if (event.key === 'Tab' || event.key === 'Enter') restore(); };
film.onclose = () => { stop(); send('film-volume',1); };

const shown = new Set();
function check() {
  if (document.hidden) return;
  for (const event of Object.values(MIDNIGHTS)) {
    const when = +event.target();
    const delta = Date.now() - when;
    if (delta >= -10000 && delta < 10000 && !shown.has(event.key)) {
      shown.add(event.key);
      play(event.key,when);
    }
  }
}
setInterval(check,250);
document.addEventListener('visibilitychange',check);

function render() {
  if (!film.open) return;
  const elapsed = (Date.now()-midnight)/1000;
  const xmas = current === 'christmas';
  const still = reduced.matches || document.body.classList.contains('paused');
  const t = still ? (elapsed<0 ? -1 : 5.2) : Math.min(10,elapsed);
  const w = film.clientWidth, h = film.clientHeight;
  const d = Math.min(devicePixelRatio, 1.5);
  if (canvas.width !== Math.round(w*d) || canvas.height !== Math.round(h*d)) {
    canvas.width = Math.round(w*d);
    canvas.height = Math.round(h*d);
  }
  const scale = Math.min(w/390,h/560);
  ctx.setTransform(scale*d,0,0,scale*d,w*d/2,h*d/2);
  draw(t,w/scale/2,h/scale/2,xmas,Math.ceil(-elapsed));
  if (t >= (xmas ? 5 : 2) && !copy.textContent) {
    copy.textContent = xmas ? 'Merry Christmas' : MIDNIGHTS.newyear.doneCopy;
  }
  if (elapsed < 10 && (!still || elapsed < 0)) {
    timer = setTimeout(()=>{ frame = requestAnimationFrame(render); },still ? 250 : 25);
  }
}
window.addEventListener('resize',()=>{ if(film.open) { clearTimeout(timer); cancelAnimationFrame(frame); render(); } });

const clamp = n => Math.min(1,Math.max(0,n));
const ink = '#081727', gold = '#ffcf78', snow = '#fff4db', red = '#bd3432';
function dot(x,y,r,c) {
  ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fillStyle=c; ctx.fill();
}
function box(x,y,w,h,c) {
  ctx.fillStyle=c; ctx.fillRect(x,y,w,h);
}
function shape(path,c,stroke,width=2) {
  const p = new Path2D(path);
  if(c){ ctx.fillStyle=c;ctx.fill(p); }
  if(stroke){ctx.lineWidth=width; ctx.strokeStyle=stroke;ctx.stroke(p);}
}
function haze(x,y,r,c=gold) {
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,c+'99');g.addColorStop(1,c+'00');
  dot(x,y,r,g);
}
function place(x,y,s,fn) {
  ctx.save(); ctx.translate(x,y);ctx.scale(s,s);fn();ctx.restore();
}
function label(str,y,size,color=snow) {
  ctx.font = 'italic '+size+'px Georgia, serif';
  ctx.fillStyle=color;ctx.textAlign='center';ctx.fillText(str,0,y);
}
function fir() {
  box(-3,-10,6,13,ink);
  shape('M0 -90L-18 -52L-9 -55L-26 -30L-14 -33L-33 -5Q0 1 33 -5L14 -33L26 -30L9 -55L18 -52Z','#0a2b34');
  shape('M0 -90L-18 -52L-3 -68L8 -58ZM-9 -55L-26 -30L-5 -48ZM-14 -33L-33 -5L-12 -22Z','#9bb8c5');
}
function village(w,h) {
  box(-w,65,w*2,h,'#547489');
  for(let i=-Math.ceil(w/65);i<=w/65;i++) {
    place(i*65,78+Math.sin(i*3.8)*11,.9,()=>{
      box(-20,-29,40,29,'#193043');
      box(8,-49,6,22,ink);
      shape('M-26 -26L0 -54L26 -26Z','#24354a');
      shape('M-26 -26L0 -54L26 -26',null,snow,5);
      for(const x of [-12,8]){
        haze(x,-14,19);
        box(x-2,-19,8,10,gold);box(x+1,-19,1,10,ink);
      }
      place(28,6,.54,fir);
    });
  }
  shape('M-1000 90Q-300 130 0 83T1000 98V1200H-1000Z','#9ab4c9');
  for(const side of [-1,1]) {
    for(let i=0;i<w/65;i++)place(side*(145+i*65),116+16*Math.cos(i),1.3+.6*Math.sin(i*7),fir);
  }
  shape('M-1600 80Q-600 55 0 146Q600 64 1600 80V1500H-1600Z',ink);
}
function chair(t) {
  shape('M-56 15Q-7 42 48 15M-37 -94L-25 21M-30 -10L25 -10L36 20M-31 -36L28 -36L28 -10',null,'#a16c45',6);
  if(t>1)return;
  ctx.globalAlpha *= clamp(1-t);
  const y = Math.sin(t*2)*1.5-10*clamp(t+3);
  place(0,y,1,()=>{
    box(1,-18,29,25,ink);box(1,1,42,9,ink);
    dot(0,-36,32,red);
    shape('M-28 -90Q-9 -150 35 -104Q17 -115 22 -88Z',red);
    dot(35,-104,7,snow);
    dot(-3,-80,25,snow);
    dot(3,-80,18,'#eb976c');
    box(-25,-98,50,10,snow);
    dot(10,-81,t<-3 ? 1 : 2,ink);
    dot(20,-75,6,'#f46950');
    shape('M-22 -84Q0 -58 20 -70Q32 -38 5 -35Q-29 -51 -22 -84',snow);
    dot(-12,-39,10,'#751e24');
  });
}
function sleigh() {
  shape('M-66 2L-27 5L-12 -4Q-14 18 -46 13Z',red,gold);
  shape('M-68 16Q-12 26 -8 7M-15 5Q28 23 68 -7',null,gold);
  dot(-42,-5,9,red);dot(-39,-14,6,snow);
  shape('M-46 -17L-50 -29L-34 -17Z',red);
  for(const x of [18,62])place(x,-x*.21,1,()=>{
    shape('M-18 -7L-10 -3L6 -3L12 -16L22 -12L14 -9L10 2L22 11L5 4L-7 5L-22 11L-13 2Z',ink);
    shape('M14 -13L7 -21L7 -27M8 -21L2 -23M13 -16L15 -23',null,ink);
    dot(22,-12,2,red);
  });
}

function draw(t,w,h,xmas,count) {
  const sky=ctx.createLinearGradient(0,-280,0,92);
  sky.addColorStop(0,ink);sky.addColorStop(.72,'#1e4463');sky.addColorStop(1,xmas?'#e78d65':'#698a9c');
  box(-w,-h,2*w,2*h,sky);
  for(let i=0;i<180;i++)dot(w*Math.sin(i*31),-h+((i*127)%(h+55)),.4+i%3*.26,snow);
  haze(109,-130,95);
  dot(109,-130,28,snow);
  village(w,h);
  if(xmas) {
    haze(-75,78,128);
    place(-64,95,.95,()=>chair(t));
    place(55,116,1.45,()=>{
      fir();
      for(let i=0;i<21;i++){
        const x=Math.sin(i*2.1)*(4+i), y=-74+i*3.2;
        if(t>0) haze(x,y,9);
        dot(x,y,2,t>0?gold:red);
      }
      haze(0,-91,24);
      dot(0,-91,4,snow);
    });
    place(15,124,1,()=>{
      const lift=clamp(t-4);
      box(-20,-30,40,30,red);box(-3,-30,6,30,gold);
      if(lift)haze(0,-30,lift*68);
      box(-22,-34-lift*18,44,9,gold);
      shape(lift ? 'M-5 -14V-21Q-10 -31 -15 -21V-19' : 'M-5 -14V-21Q0 -31 5 -21V-14',null,snow);
      box(-8,-17,16,12,snow);dot(0,-11,2,ink);
    });
    if(t>0) {
      const x=(w+100)*(2*clamp((t-.5)/8)-1);
      const y=v=> -96-Math.sin(v*.009)*35;
      for(let i=0;i<126;i++) {
        const p=x-i*2-44;
        dot(p,y(p)+Math.sin(i*24)*i*.18+10,1.8-i*.012,gold);
      }
      place(x,y(x),.97,sleigh);
    }
  } else {
    for(let i=0;i<12;i++){
      const age=t-.77*i;
      if(age<0||age>2.7) continue;
      const x=w*.65*Math.sin(i*2), y=-127+55*Math.cos(i*8);
      const c=[gold,'#ff9890','#93f7e9'][i%3];
      ctx.save();
      ctx.globalAlpha=clamp((2.7-age)/2);
      haze(x,y,90,c);
      for(let j=0;j<48;j++){
        const a=j*Math.PI/24;
        for(let k=0;k<6;k++){
          const r=(1-Math.exp(-age*1.5))*(72+j%3*18-k*4);
          dot(x+r*Math.sin(a),y+r*Math.cos(a)+13*age*age,1.9-k*.28,c);
        }
      }
      ctx.restore();
    }
    place(0,68,.95,()=>{
      ctx.scale(1,Math.max(.03,Math.abs(2*clamp(t+.5)-1)));
      box(-59,-48,118,84,snow);box(-59,-48,118,26,red);
      label(t<0?'DEC 31':'JAN 01',-28,17);
      label(t<0?'2026':'2027',19,42,ink);
    });
  }
  const level = document.body.dataset.snow || 'normal';
  const density = {off:0,light:35,normal:90,heavy:160}[level];
  for(let i=0;i<density*(1+clamp(t));i++) {
    dot(w*Math.sin(i*456)+10*Math.sin(i+t), ((i*117+(t+10)*(20+i%49))%(h*2))-h, .4+i%4*.35,'#fff9');
  }
  if(t<1){
    ctx.save();
    ctx.globalAlpha=clamp(1-t);
    box(-w,-h,w*2,h*2,'#05091588');
    place(0,-86,1+.16*clamp(t+1),()=>{
      haze(0,0,122);
      dot(0,0,74,gold);dot(0,0,71,ink);
      for(let i=0;i<60;i++){
        box(-.8,-67,1.6,i%5?3:9,gold);
        ctx.rotate(Math.PI/30);
      }
      label(count>0?count:'12',20,64);
    });
    ctx.restore();
  }
}
check();
