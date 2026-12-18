const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let H=[],S={on:true,rate:1,url:'',model:'gpt-4o-mini',key:''};
try{H=JSON.parse(localStorage.sv_h||'[]');S={...S,...JSON.parse(localStorage.sv_s||'{}')}}catch{}
const save=()=>{try{localStorage.sv_h=JSON.stringify(H.slice(0,100));localStorage.sv_s=JSON.stringify(S)}catch{}};
const TABS=[['home','Home'],['message','Message'],['call','Call'],['link','Link'],['image','Image'],['video','Video'],['hist','History'],['set','Settings']];
$('#nav').innerHTML=TABS.map(([i,l])=>`<button data-t="${i}">${l}</button>`).join('');
function go(id){$$('section').forEach(s=>s.classList.toggle('on',s.id==id));$$('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.t==id));render();scrollTo(0,0)}
$$('#nav button').forEach(b=>b.onclick=()=>go(b.dataset.t));$$('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
$$('[data-s]').forEach(b=>b.onclick=()=>{const[i,v]=b.dataset.s.split('|');$('#'+i).value=v});

/* voice */
const VOICE={message:'Warning! This message may be a scam. Please be careful.',call:'Alert! This may be a spam call. Do not answer.',link:'Warning! This link may be unsafe. Do not click it.',image:'Warning! This image may contain a scam or manipulation. Please be careful.',video:'Warning! This video may contain a scam or manipulation. Please be careful.'};
function say(t,force){if((!S.on&&!force)||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.rate=S.rate;speechSynthesis.speak(u)}
$$('[data-say]').forEach(b=>b.onclick=()=>say(VOICE[b.dataset.say],true));

/* scoring and results */
const lvl=s=>s>=60?'bad':s>=30?'sus':'safe',LBL={safe:'Safe',sus:'Suspicious',bad:'Dangerous / Scam'};
function result(el,type,score,reasons,extra='',upd,low){score=Math.min(100,Math.round(score));const l=lvl(score),prev=upd&&H[0]&&H[0].type==type?H[0].l:null;
el.innerHTML=`<div class="res ${l}"><span class="tag">${low&&l=='safe'?'Safe — low confidence':LBL[l]}</span> <small>risk ${score}/100</small><div class="bar"><i style="width:${score}%"></i></div><ul>${reasons.map(r=>`<li>${esc(r)}</li>`).join('')||'<li>No common scam signals found.</li>'}</ul>${low&&l!='bad'?'<p class="mu"><b>Limited check:</b> text reading and AI review did not run, so this does not prove the file is safe. Paste the caption above or turn on AI review.</p>':''}${extra}</div>`;
const e={type,l,score,t:Date.now(),d:reasons[0]||'No signals found'};if(prev)H[0]=e;else H.unshift(e);save();if(l=='bad'&&prev!='bad')say(VOICE[type]);render()}
const RULES=[[/\botp\b|one.?time (pass|code)|verification code|\bcvv\b|\bpin\b/i,30,'Asks for an OTP, PIN or code'],
[/urgent|immediately|within \d+ ?(hours?|mins?)|last chance|act now|expires? (today|soon)/i,18,'Pressures you to act fast'],
[/\bwon\b|winner|prize|lottery|congratulations|reward|gift ?card|free (gift|iphone)/i,25,'Fake prize or reward offer'],
[/account.{0,25}(block|suspend|clos|verif)|kyc|update (your )?(pan|aadhaar|bank)/i,25,'Account suspension or KYC threat'],
[/bitcoin|crypto|usdt|(investment|invest).{0,25}(return|profit)|double your/i,22,'Crypto or investment bait'],
[/(send|transfer|pay).{0,20}(fee|₹|\$|rs\.?|inr)|processing fee/i,20,'Asks for a payment or fee'],
[/https?:\/\/|www\.|bit\.ly|tinyurl/i,12,'Contains a link'],
[/work from home|earn .{0,12}(daily|per day)|part.?time job/i,20,'Too-good-to-be-true job offer'],
[/\b(police|customs|courier|fedex|dhl|cbi|arrest)\b.{0,40}(parcel|case|illegal|warrant)/i,25,'Pretends to be police or a courier']];
const ruleScan=t=>{let s=0,r=[];RULES.forEach(([re,w,m])=>{if(re.test(t)){s+=w;r.push(m)}});return[Math.min(s,100),r]};
/* Final text score = half keyword rules + half Naive Bayes spam probability */
function textScan(t){const[rs,r]=ruleScan(t),p=NB.prob(t),pct=Math.round(p*100);
 if(p>=.5)r.unshift('Naive Bayes classifier: '+pct+'% chance this is spam');
 return[Math.min(100,Math.round(rs*.5+p*100*.5+(rs>=60?15:0))),r,pct]}
function linkScan(u){let s=0,r=[],x;try{x=new URL(/^[a-z]+:\/\//i.test(u)?u:'http://'+u)}catch{return[50,['Not a valid URL']]}
const h=x.hostname;
if(x.protocol!='https:'){s+=20;r.push('Does not use HTTPS')}
if(/^\d+\.\d+\.\d+\.\d+$/.test(h)){s+=35;r.push('Uses an IP address instead of a domain')}
if(/\.(xyz|top|tk|click|gq|ml|cf|work|loan|zip|icu|rest)$/i.test(h)){s+=25;r.push('Unusual top-level domain')}
if(h.includes('xn--')){s+=30;r.push('Lookalike (punycode) characters in the domain')}
if(x.href.includes('@')){s+=25;r.push('Contains @, which can hide the real destination')}
if((h.match(/-/g)||[]).length>=2){s+=12;r.push('Many hyphens in the domain')}
if(h.split('.').length>4){s+=12;r.push('Too many subdomains')}
if(/bit\.ly|tinyurl|t\.co|goo\.gl|cutt\.ly|is\.gd/i.test(h)){s+=15;r.push('URL shortener hides the destination')}
if(/paypa1|g00gle|amaz0n|faceb00k|micros0ft|sbi-|hdfc-|icici-|(login|verify|secure|update|bank|wallet).*(login|verify|secure|update|bank|wallet)/i.test(h)){s+=30;r.push('Brand lookalike or phishing keywords in the domain')}
return[Math.min(s,100),r]}
function numScan(n){const d=n.replace(/\D/g,'');let s=0,r=[];if(d.length<7)return[40,['Too short to be a valid number']];
if(/^(1?800|1?888|1?877|140)/.test(d)||/^91140/.test(d)){s+=35;r.push('Toll-free or telemarketing prefix')}
if(/(\d)\1{4,}/.test(d)){s+=20;r.push('Repeated digit pattern')}
if(/555/.test(d)){s+=15;r.push('Number in the fictional 555 range')}
if(d.length>13){s+=15;r.push('Unusually long number')}
return[s,r]}
$('#msgGo').onclick=()=>{const t=$('#msgIn').value.trim();if(!t)return;const[s,r,p]=textScan(t);
 result($('#msgOut'),'message',s,r,`<p class="mu">Naive Bayes spam probability: <b>${p}%</b> (spam vs. safe, trained on built-in examples).</p>`)};
$('#numGo').onclick=()=>{const t=$('#numIn').value.trim();if(!t)return;const[s,r]=numScan(t);result($('#numOut'),'call',s,r)};
$('#urlGo').onclick=()=>{const t=$('#urlIn').value.trim();if(!t)return;const[s,r]=linkScan(t);result($('#urlOut'),'link',s,r)};

/* media helpers */
const loadScript=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=no;document.head.appendChild(s)});
const LIBS={jsQR:'https://cdnjs.cloudflare.com/ajax/libs/jsQR/1.4.0/jsQR.min.js',Tesseract:'https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/5.1.1/tesseract.min.js'};
const lib=async n=>{if(!window[n])await loadScript(LIBS[n])};
function toCanvas(src,w,h,max=900){const k=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));c.getContext('2d').drawImage(src,0,0,c.width,c.height);return c}
async function qr(c){try{await lib('jsQR');const x=c.getContext('2d').getImageData(0,0,c.width,c.height),q=jsQR(x.data,c.width,c.height);return q&&q.data}catch{return null}}
async function ocr(c,note){try{await lib('Tesseract');
 const p=Tesseract.recognize(c,'eng',{logger:m=>{if(note&&m.status)note(m.status+(m.progress?' '+Math.round(m.progress*100)+'%':''))}});
 const t=await Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),45000))]);return t.data.text.trim()}catch{return null}}
async function meta(f){const t=new TextDecoder('latin1').decode(new Uint8Array(await f.slice(0,300000).arrayBuffer())),r=[];
if(/Photoshop|Adobe|GIMP|Canva|Snapseed|Lightroom|CapCut|Premiere/i.test(t))r.push(['Editing software tag in metadata',10]);
if(/Midjourney|DALL.?E|Stable ?Diffusion|Firefly|c2pa|jumbf|trainedAlgorithmicMedia|ComfyUI|Leonardo|Sora|Runway/i.test(t))r.push(['AI-generation marker in metadata',40]);
if(f.type=='image/jpeg'&&!/Exif/.test(t))r.push(['No camera data in this JPEG (typical of screenshots, edits or AI images)',5]);return r}
async function ela(c){const j=await new Promise(r=>c.toBlob(r,'image/jpeg',.9)),im=await createImageBitmap(j),d=document.createElement('canvas');d.width=c.width;d.height=c.height;const g=d.getContext('2d');g.drawImage(im,0,0);
const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data,b=g.getImageData(0,0,c.width,c.height).data,B=16,bw=Math.ceil(c.width/B),bh=Math.ceil(c.height/B),m=new Float32Array(bw*bh),n=new Float32Array(bw*bh);
for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4,e=(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]))/3,k=((y/B)|0)*bw+((x/B)|0);m[k]+=e;n[k]++}
const v=[...m].map((s,i)=>s/n[i]),mean=v.reduce((p,q)=>p+q,0)/v.length,sd=Math.sqrt(v.reduce((p,q)=>p+(q-mean)**2,0)/v.length);return mean?sd/mean:0}
const VPROMPT='You are a scam and deepfake analyst. These images are frames from one image or video. In at most 4 short lines say: (1) any scam, phishing or fraud content, such as fake giveaways, guaranteed investment returns, fake celebrity or news endorsements, fake bank, KYC or courier notices, or QR codes asking for payment; (2) any signs the media is AI-generated, a deepfake or edited. End with "RISK: n" where n is 0-100 (0 = harmless, 60 or more = likely scam).';
const AI_OFF='AI review is off. Connect an AI endpoint in Settings for deepfake and scam checks on images and video frames.';
const parseAI=t=>{const m=/RISK:\s*(\d+)/i.exec(t);return{text:t.replace(/RISK:\s*\d+/i,'').trim(),risk:m?+m[1]:null}};
async function vision(cs){
 if(S.url&&S.key){try{const r=await fetch(S.url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+S.key},body:JSON.stringify({model:S.model,messages:[{role:'user',content:[{type:'text',text:VPROMPT},...cs.map(c=>({type:'image_url',image_url:{url:c.toDataURL('image/jpeg',.7)}}))]}]})});return parseAI((await r.json()).choices[0].message.content)}catch{return{text:'The AI endpoint could not be reached. Check the URL and key in Settings.',risk:null}}}
 try{const sm=window.claude&&await window.claude.use('sample');if(!sm)return null;const lim=await sm.limits().catch(()=>null);if(!lim||!lim.images)return null;
  const bl=await Promise.all(cs.slice(0,lim.images.maxCount).map(c=>new Promise(r=>c.toBlob(r,'image/jpeg',.8))));
  return parseAI((await sm(VPROMPT,{images:bl})).text)}catch(e){return{text:e&&e.code=='not_granted'?'AI review was declined.':'AI review could not run right now.',risk:null}}}
function wireDrop(dropId,inId,fn){const d=$(dropId),i=$(inId);d.onclick=()=>i.click();d.onkeydown=e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();i.click()}};
const run=f=>Promise.resolve().then(()=>fn(f)).catch(e=>{const o=d.parentElement.querySelector('[id$=Out]');if(o)o.innerHTML='<div class="res bad"><span class="tag">Scan failed</span><p>'+esc(e&&e.message||e)+'</p></div>'});
i.onchange=()=>{if(i.files[0])run(i.files[0]);i.value=''};
d.ondragover=e=>{e.preventDefault();d.classList.add('h')};d.ondragleave=()=>d.classList.remove('h');
d.ondrop=e=>{e.preventDefault();d.classList.remove('h');if(e.dataTransfer.files[0])run(e.dataTransfer.files[0])}}
function absorb(r,add,list){list.forEach(([m,w])=>{r.push(m);add(w)})}
const aiBlock=a=>a?`<h3 style="margin-top:12px">AI vision review</h3><pre>${esc(a.text)}</pre>`:'';

/* image detection: result shows right away; text reading is added when it finishes */
let scanId=0;
const FINE='<p class="mu">Local checks are signals, not proof. Real photos can look edited and good fakes can pass.</p>';
const ocrStatus=m=>{const n=$('#ocrNote');if(n)n.textContent='Reading text: '+m+'…'};
const OCR_OFF='Text reading could not load here, so text was not checked.';
wireDrop('#imgDrop','#imgIn',async f=>{const out=$('#imgOut'),id=++scanId;
if(!f.type.startsWith('image/')){out.innerHTML='<p>Choose an image file.</p>';return}
out.innerHTML='<p class="mu">Analyzing image…</p>';
let s=0,r=[],t='',a=null,note='Reading text in the image…',aiMsg='AI review in progress…',cap=$('#imgCap').value.trim();const url=URL.createObjectURL(f),im=new Image();im.src=url;
try{await im.decode()}catch{out.innerHTML='<p>This image could not be opened.</p>';return}
const c=toCanvas(im,im.naturalWidth,im.naturalHeight);
absorb(r,w=>s+=w,await meta(f));
try{if(await ela(c)>1.6){s+=15;r.push('Uneven compression across the image, which can mean edited regions')}}catch{}
const q=await qr(c);if(q){const[ls,lr]=linkScan(q);s+=ls*.8;r.push('QR code found: '+q);lr.forEach(x=>r.push('QR link: '+x))}
if(cap){const[cs,cr]=textScan(cap);s+=cs;cr.forEach(x=>r.push('Caption: '+x))}
const draw=u=>{if(id==scanId)result(out,'image',s,r,`<img class="pv" src="${url}" alt="Uploaded image">`+(t?`<h3 style="margin-top:12px">Text found in image</h3><pre>${esc(t)}</pre>`:`<p class="mu" id="ocrNote">${note}</p>`)+(a?aiBlock(a):`<p class="mu">${aiMsg}</p>`)+FINE,u,!(t||cap||(a&&a.risk!=null)))};
draw();
const pa=vision([c]).then(x=>{a=x;if(x&&x.risk!=null){s=Math.max(s,x.risk);if(x.risk>=30)r.push('AI vision review flagged this image')}if(!x)aiMsg=AI_OFF;draw(true)});
const o=await ocr(c,ocrStatus);
if(o){t=o;const[ts,tr]=textScan(t);s+=ts;tr.forEach(x=>r.push('Text in image: '+x))}else note=o===null?OCR_OFF:'No readable text found.';
draw(true);await pa});

/* video detection */
wireDrop('#vidDrop','#vidIn',async f=>{const out=$('#vidOut'),id=++scanId;
if(!f.type.startsWith('video/')){out.innerHTML='<p>Choose a video file.</p>';return}
out.innerHTML='<p class="mu">Loading video…</p>';
const url=URL.createObjectURL(f),v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.src=url;
try{await new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=no;setTimeout(()=>no(),15000)})}catch{out.innerHTML='<p>This video format cannot be read by your browser. Try an MP4 (H.264) file.</p>';return}
if(!v.videoWidth){out.innerHTML='<p>This video has no readable picture. Try an MP4 (H.264) file.</p>';return}
await new Promise(r=>{if(v.readyState>=2)r();else{v.onloadeddata=r;setTimeout(r,5000)}});
const seek=t=>new Promise(r=>{const done=()=>{v.onseeked=null;r()};v.onseeked=done;setTimeout(done,4000);v.currentTime=t});
const N=8,d=v.duration||1,fr=[];
for(let i=0;i<N;i++){out.innerHTML='<p class="mu">Extracting frame '+(i+1)+' of '+N+'…</p>';await seek(Math.min(Math.max(d-.05,0),d*(i+.5)/N));fr.push(toCanvas(v,v.videoWidth,v.videoHeight,640))}
let s=0,r=[],txt='',a=null,note='Reading on-screen text…',aiMsg='AI review in progress…',cap=$('#vidCap').value.trim();absorb(r,w=>s+=w,await meta(f));
const tiny=c=>{const t=document.createElement('canvas');t.width=t.height=32;t.getContext('2d').drawImage(c,0,0,32,32);return t.getContext('2d').getImageData(0,0,32,32).data};
const T=fr.map(tiny),ds=[];for(let i=1;i<T.length;i++){let x=0;for(let j=0;j<T[i].length;j+=4)x+=Math.abs(T[i][j]-T[i-1][j]);ds.push(x/1024)}
if(ds.filter(x=>x>45).length>=4){s+=10;r.push('Many abrupt scene changes, common in spliced or montage videos')}
if(ds.every(x=>x<1.5)){s+=5;r.push('Nearly still frames throughout, common in slideshow-style scam videos')}
const qs=new Set();for(const c of fr){const q=await qr(c);if(q)qs.add(q)}
qs.forEach(q=>{const[ls,lr]=linkScan(q);s+=ls*.8;r.push('QR code in video: '+q);lr.forEach(x=>r.push('QR link: '+x))});
const th=fr.map(c=>`<img src="${c.toDataURL('image/jpeg',.5)}" alt="Sampled frame">`).join('');
if(cap){const[cs,cr]=textScan(cap);s+=cs;cr.forEach(x=>r.push('Caption: '+x))}
const draw=u=>{if(id==scanId)result(out,'video',s,r,`<video class="pv" src="${url}" controls></video><div class="thumbs">${th}</div>`+(txt?`<h3 style="margin-top:12px">On-screen text</h3><pre>${esc(txt)}</pre>`:`<p class="mu" id="ocrNote">${note}</p>`)+(a?aiBlock(a):`<p class="mu">${aiMsg}</p>`)+'<p class="mu">Audio is not analyzed. Local checks are signals, not proof.</p>',u,!(txt||cap||(a&&a.risk!=null)))};
draw();
const pa=vision([0,1,3,4,6,7].map(i=>fr[i])).then(x=>{a=x;if(x&&x.risk!=null){s=Math.max(s,x.risk);if(x.risk>=30)r.push('AI vision review flagged this video')}if(!x)aiMsg=AI_OFF;draw(true)});
let off=false;for(const i of [1,4,6]){const o=await ocr(fr[i],ocrStatus);if(id!=scanId)return;if(o===null){off=true;break}if(o.length>8)txt+=o+'\n'}
if(txt){const[ts,tr]=textScan(txt);s+=ts;tr.forEach(x=>r.push('On-screen text: '+x))}else note=off?OCR_OFF:'No readable on-screen text found.';
draw(true);await pa});

/* views */
const row=h=>`<tr><td>${new Date(h.t).toLocaleString()}</td><td>${h.type}</td><td class="${h.l}">${LBL[h.l]}</td><td>${esc(h.d)}</td></tr>`;
function render(){const n=t=>H.filter(h=>h.type==t).length;
$('#stats').innerHTML=[['Messages',n('message')],['Calls',n('call')],['Links',n('link')],['Images',n('image')],['Videos',n('video')],['Threats found',H.filter(h=>h.l=='bad').length]].map(([a,b])=>`<div class="card stat"><b>${b}</b><small>${a}</small></div>`).join('');
$('#recent').innerHTML=H.slice(0,5).map(row).join('')||'<tr><td class="mu">Nothing checked yet. Scan an image or video to start.</td></tr>';
const f=$('#hf').value;$('#hrows').innerHTML=H.filter(h=>!f||h.type==f).map(row).join('')||'<tr><td class="mu">No history yet.</td></tr>'}
$('#hf').onchange=render;$('#hClear').onclick=()=>{H=[];save();render()};
$('#vOn').checked=S.on;$('#vRate').value=S.rate;$('#aUrl').value=S.url;$('#aModel').value=S.model;$('#aKey').value=S.key;
$('#vOn').onchange=e=>{S.on=e.target.checked;save()};$('#vRate').onchange=e=>{S.rate=+e.target.value;save()};
$('#aSave').onclick=()=>{S.url=$('#aUrl').value.trim();S.model=$('#aModel').value.trim()||'gpt-4o-mini';S.key=$('#aKey').value.trim();save();$('#aSave').textContent='Saved';setTimeout(()=>$('#aSave').textContent='Save',1500)};
go('home');