// All card data lives in the fragment. Only deliberate shares leave the page.
const occasions = ['christmas', 'newyear'];
const messages = [
  ['Home is wherever we all laugh together.', 'जहाँ हम साथ हँसते हैं, वहीं घर है।', 'Jahaan hum saath hanste hain, wahi ghar hai.'],
  ['You gave me every warm memory I carry into winter.', 'सर्दियों की हर प्यारी याद आपने दी है।', 'Meri har sardiyon ki yaad mein aap ho.'],
  ['Save me a seat and a cup of chai for one more long talk.', 'एक और लंबी बात के लिए मेरी चाय बचा कर रखना।', 'Meri chai rakhna, abhi bahut baatein baaki hain.'],
  ['I would still split the last piece of cake with you.', 'केक का आख़िरी टुकड़ा आज भी तुम्हारे साथ बाँटूँगा।', 'Cake ka last piece aaj bhi aadha tumhara hai.'],
  ['Every winter, I keep choosing your hand in mine.', 'हर सर्दी में बस तुम्हारा हाथ थामना है।', 'Har sardi mein bas tumhara haath thaamna hai.'],
  ['Thank you for seeing a spark in me before I saw it.', 'मेरी प्रतिभा को मुझसे पहले पहचानने के लिए धन्यवाद।', 'Mujhse pehle mujh par yakeen karne ke liye shukriya.'],
  ['Someday we will miss even those Monday mornings.', 'एक दिन हमें सोमवार की सुबह भी याद आएगी।', 'Ek din Monday mornings bhi yaad aayengi.']
];
const titles = [
  ['Merry Christmas', 'क्रिसमस की शुभकामनाएँ', 'Christmas mubarak'],
  ['Happy New Year', 'नया साल मुबारक', 'Naya saal mubarak']
];

function valid(data) {
  return Array.isArray(data) && data.length === 6 &&
    occasions.includes(data[0]) && [0,1,2].includes(data[1]) &&
    [0,1].includes(data[2]) && data.slice(3).every((s,i) =>
      typeof s === 'string' && s.length <= [32,32,180][i] &&
      !/[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u.test(s));
}
function linkFor(data) {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  return location.origin + location.pathname + '#wish=' +
    btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
function decode(hash) {
  if (!/^#wish=[\w-]{1,2400}$/.test(hash)) return null;
  const bytes = atob(hash.slice(6).replaceAll('-','+').replaceAll('_','/'));
  const data = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(bytes,c => c.charCodeAt(0))));
  return valid(data) ? data : null;
}

// A sixfold crystal, with branch lengths and forks seeded by the words.
function draw(canvas, data, portrait, sample) {
  const [event,lang,theme,from,to,message] = data;
  const year = event === 'newyear';
  const h = portrait ? 1920 : 1080;
  canvas.width = 1080;
  canvas.height = h;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('No canvas');
  let seed = 2166136261;
  for (const char of JSON.stringify(data)) seed = Math.imul(seed ^ char.codePointAt(0),16777619);
  const random = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296);
  const gold = '#ffd999', ice = '#fff4dd';
  const sky = c.createLinearGradient(0,0,0,h);
  [theme ? '#431627' : '#06132c',theme ? '#812c37' : '#124951', theme ? '#b25441' : '#367676']
    .forEach((v,i)=>sky.addColorStop(i/2,v));
  c.fillStyle = sky;
  c.fillRect(0,0,1080,h);
  c.strokeStyle = gold;
  c.lineWidth = 2;
  c.strokeRect(30,30,1020,h-60);
  c.strokeRect(39,39,1002,h-78);
  const cy = portrait ? 480 : 229;
  c.save();
  c.translate(540,cy);
  c.scale(portrait ? 2 : 1, portrait ? 2 : 1);
  const glow = c.createRadialGradient(0,0,2,0,0,243);
  glow.addColorStop(0,'#ffe4a84d');
  glow.addColorStop(1,'#ffe4a800');
  c.fillStyle = glow;
  c.fillRect(-243,-243,486,486);
  const arm = new Path2D();
  arm.moveTo(0,0);
  arm.lineTo(0,-115);
  for (const side of [-1,1]) {
    arm.moveTo(0,-54);
    arm.lineTo(side*20,-31);
    arm.lineTo(0,-11);
  }
  for (let i=0;i<6;i++) {
    const y = 31+i*14, length = 7+random()*29;
    for (const side of [-1,1]) {
      arm.moveTo(0,-y);
      arm.lineTo(length*side,-y-length);
      arm.moveTo(length*side*.7,-y-length*.7);
      arm.lineTo(length*side*.7,-y-length*1.1);
    }
  }
  c.strokeStyle = ice;
  c.lineWidth = 3;
  c.lineCap = 'round';
  for (let i=0;i<6;i++) {
    c.stroke(arm);
    c.fillStyle = gold;
    c.fillRect(-3,-129,6,6);
    c.rotate(Math.PI/3);
  }
  c.restore();
  for (let i=0;i<360;i++) {
    const x=random()*1080, y=random()*h;
    if (x>72 && x<1008 && (y<100 || y>cy && y<h-182)) continue;
    c.fillStyle = i%4 ? '#fff7' : gold;
    c.beginPath();
    c.arc(x,y,1+random()*3,0,Math.PI*2);
    c.fill();
  }
  // Forest silhouettes, framing the handwritten part of the card.
  for (let layer=0;layer<2;layer++) {
    c.fillStyle = theme ? ['#57182b','#301324'][layer] : ['#0f393e','#08212c'][layer];
    c.fillRect(0,h-141+layer*35,1080,141-layer*35);
    for (let x=0;x<1100;x+=19) {
      const size = random()*52+26+Math.pow(Math.abs(x-540)/540,12)*185;
      const base = h-140+layer*35;
      for (let j=0;j<3;j++) {
        c.beginPath();
        c.moveTo(x,base-size*(1-j*.21));
        c.lineTo(x-size*.16,base-size*(.42-j*.22));
        c.lineTo(x+size*.16,base-size*(.42-j*.22));
        c.fill();
      }
    }
  }
  c.fillStyle = ice;
  c.textAlign = 'center';
  const write = (str,y,size,color=ice) => {
    c.fillStyle = color;
    c.font = size+'px Georgia, "Noto Serif Devanagari", serif';
    c.fillText(str,540,y,886);
  };
  write((sample?'SAMPLE   ✦   ':'') + (year?'01 JANUARY 2027':'25 DECEMBER 2026'),86,28,gold);
  write(titles[+year][lang],portrait ? 900 : 441,portrait ? 94 : 77);
  write(to,portrait ? 1000 : 516,50,gold);
  const units = typeof Intl.Segmenter === 'function' ?
    Array.from(new Intl.Segmenter().segment(message),s=>s.segment) : Array.from(message);
  let size = portrait ? 56 : 42, lines;
  do {
    lines = [''];
    c.font = size+'px Georgia, "Noto Serif Devanagari", serif';
    for (const unit of units) {
      const i=lines.length-1;
      if (c.measureText(lines[i]+unit).width<=875) lines[i]+=unit;
      else {
        const split=lines[i].lastIndexOf(' ');
        if (split>lines[i].length*.65) {
          lines.push(lines[i].slice(split+1)+unit);
          lines[i]=lines[i].slice(0,split);
        } else lines.push(unit);
      }
    }
    if (lines.length*size*1.42 <= (portrait?540:280)) break;
    size-=1;
  } while (size>14);
  lines.forEach((line,i)=>write(line,(portrait?1280:674)+(i-(lines.length-1)/2)*size*1.42,size));
  write(from?'— '+from:'',h-219,43,gold);
  write('✦     December.exe     ✦',h-54,36);
}

const modal = document.createElement('dialog');
modal.id='wish-studio';
modal.setAttribute('aria-labelledby','wish-title');
document.body.append(modal);
const $ = s => modal.querySelector(s);
function page(title,html) {
  // Only fixed UI templates go through innerHTML.
  modal.innerHTML = '<button class="chip" id="wish-close" aria-label="Close">×</button><h2 tabindex="-1" id="wish-title"></h2>'+html+'<p role="status"></p>';
  $('#wish-title').textContent=title;
  $('#wish-close').onclick=()=>modal.close();
  if (!modal.open) modal.showModal();
  $('#wish-title').focus({preventScroll:true});
  modal.scrollTop=0;
}
function status(text) { $('[role=status]').textContent=text; }
function compose(data=['christmas',0,0,'','','']) {
  page('Send a snowflake',`
    <p>Your words grow a one-of-a-kind snowflake. Leave the message blank to make a commemorative print.</p>
    <form>
      <label>Occasion<select name="day"><option value="christmas">Christmas</option><option value="newyear">New Year</option></select></label>
      <label>Language<select name="language"><option>English</option><option>हिन्दी</option><option>Hinglish</option></select></label>
      <label>From<input name="sender" maxlength="32" autocomplete="off"></label>
      <label>To<input name="recipient" maxlength="32" autocomplete="off"></label>
      <label>Theme<select name="theme"><option>Pine</option><option>Cranberry</option></select></label>
      <label>Insert a wish<select name="template"><option>Custom</option><option>Family</option><option>Parents</option><option>Friends</option><option>Siblings</option><option>Partner</option><option>Teacher</option><option>Classmates</option></select></label>
      <label>Message (optional)<textarea name="message" maxlength="180" rows="3"></textarea></label>
      <p>Anyone with the link can read your words and names. Avoid sensitive details.</p>
      <button class="btn primary">Grow my snowflake</button>
    </form>`);
  const form=$('form'), f=form.elements;
  f.day.value=data[0];
  f.language.selectedIndex=data[1];
  f.theme.selectedIndex=data[2];
  f.sender.value=data[3];
  f.recipient.value=data[4];
  f.message.value=data[5];
  f.message.oninput=()=>f.template.selectedIndex=0;
  f.template.onchange=f.language.onchange=()=>{
    if (f.template.selectedIndex) f.message.value=messages[f.template.selectedIndex-1][f.language.selectedIndex];
  };
  form.onsubmit=e=>{
    e.preventDefault();
    const card=[f.day.value,f.language.selectedIndex,f.theme.selectedIndex,
      ...[f.sender,f.recipient,f.message].map(field=>field.value.trim().replace(/\s+/gu,' '))];
    if (!valid(card)) return status('Please remove control characters and check the length.');
    show(card,true);
  };
}
function show(data,editing=false,sample=false) {
  const [event,lang,,from,to,msg]=data;
  const caption=[titles[+(event==='newyear')][lang],to,msg,from?'— '+from:''].filter(Boolean).join('\n');
  const url=linkFor(data);
  page(sample?'Sample keepsake':'Your snowflake',`
    <figure><canvas role="img"></canvas></figure>
    <div class="wish-actions">
      <button class="btn" id="square">Save square</button>
      <button class="btn" id="story">Save story</button>
    </div>
    <p>Anyone with this link can read the card. Sharing sends it to the service you choose.</p>
    <div class="wish-actions">
      <button class="btn primary" id="wish-share">Share</button>
      <button class="btn" id="wish-link">Copy link</button>
      <button class="btn" id="wish-text">Copy text</button>
      <a class="btn" target="_blank" rel="noopener noreferrer">WhatsApp</a>
      <a class="btn" target="_blank" rel="noopener noreferrer">X</a>
    </div>
    <button class="btn" id="again">Send another</button>
    <button class="btn" id="edit">Edit</button>`);
  const canvas=$('canvas');
  canvas.setAttribute('aria-label',caption);
  try { draw(canvas,data,false,sample); }
  catch { $('figure').textContent=caption; status('Artwork unavailable. You can still share your words.'); }
  function save(portrait) {
    try {
      const output=document.createElement('canvas');
      draw(output,data,portrait,sample);
      output.toBlob(blob=>{
        if (!blob) return status('Export failed. Try sharing a link.');
        const a=document.createElement('a');
        a.download='december-'+event+(portrait?'-story':'')+'.png';
        a.href=URL.createObjectURL(blob);
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),60000);
      });
    } catch { status('Export failed. Try sharing a link.'); }
  }
  $('#square').onclick=()=>save(false);
  $('#story').onclick=()=>save(true);
  const copy=async text=>{
    try { await navigator.clipboard.writeText(text); status('Copied.'); }
    catch {
      status('Select and copy manually.');
      const box=document.createElement('textarea');
      box.readOnly=true;
      box.setAttribute('aria-label','Copy manually');
      box.value=text;
      $('[role=status]').append(box);
      box.select();
    }
  };
  $('#wish-link').onclick=()=>copy(url);
  $('#wish-text').onclick=()=>copy(caption);
  $('#wish-share').onclick=async()=>{
    try { await navigator.share({title:'December.exe',text:'A snowflake for you',url}); }
    catch(e) { if (e.name!=='AbortError') await copy(url); }
  };
  $('a').href='https://wa.me/?text='+encodeURIComponent('A snowflake for you '+url);
  $('a:last-child').href='https://twitter.com/intent/tweet?url='+encodeURIComponent(url);
  $('#again').onclick=()=>compose();
  $('#edit').hidden=!editing;
  $('#edit').onclick=()=>compose(data);
}
function reveal(data,sample=false) {
  page(sample?'Sample greeting':'Someone thought of you today.',`
    <button class="btn primary" id="unwrap"></button>`);
  $('#unwrap').classList.add(data[0]);
  $('#unwrap').textContent=data[0]==='christmas'?'Open your gift':'Unseal your letter';
  $('#unwrap').onclick=()=>show(data,false,sample);
}
function receive() {
  if (!location.hash.startsWith('#wish=')) return;
  let data;
  try { data=decode(location.hash); } catch { data=null; }
  if (data) reveal(data);
  else {
    compose();
    status('This wish link is damaged or incomplete. Ask the sender for a new link.');
  }
}
document.querySelector('#wishes').addEventListener('click',()=>compose());
window.addEventListener('sample-wish',({detail})=>reveal([detail,0,0,'December','You',messages[2][0]],true));
window.addEventListener('hashchange',receive);
receive();
