import {features,validVector,trainedLabels,classify,validate,MIN_SAMPLES} from './model.js';
const $=id=>document.getElementById(id);
const phrases=[
 {id:'hello',en:'Hello',ur:'السلام علیکم',aliases:['hi','assalamualaikum']},
 {id:'yes',en:'Yes',ur:'جی ہاں',aliases:['haan','han']},
 {id:'no',en:'No',ur:'نہیں',aliases:['nahi']},
 {id:'thanks',en:'Thank you',ur:'شکریہ',aliases:['thanks','shukriya']},
 {id:'water',en:'Water, please',ur:'پانی چاہیے',aliases:['water','i need water','pani','مجھے پانی چاہیے']},
 {id:'help',en:'I need help',ur:'مجھے مدد چاہیے',aliases:['help','madad']},
 {id:'wait',en:'Please wait',ur:'انتظار کریں',aliases:['wait','intezar karein']},
 {id:'doctor',en:'I need a doctor',ur:'مجھے ڈاکٹر چاہیے',aliases:['doctor','doctor please','doctor chahiye']},
];
const phraseMap=Object.fromEntries(phrases.map(p=>[p.id,p]));
let dataset={}; try{dataset=cleanDataset(JSON.parse(localStorage.getItem('sb.dataset.v1')||'{}'))}catch{}
let history=[],stream=null,landmarker=null,loading=false,raf=0,latest=null,latestAt=0,candidate=null,streak=0,stable=null,capturing=false,lastFrame=-1,lastDraw=0,cameraGeneration=0,recognition=null,currentClipUrl=null;
let clips={};
function cleanDataset(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Invalid dataset');
 const out={};for(const p of phrases)if(Object.hasOwn(input,p.id)){
   if(!Array.isArray(input[p.id])||input[p.id].length>300||!input[p.id].every(validVector))throw Error('Invalid vectors for '+p.id);
   out[p.id]=input[p.id];
 }return out;
}
function save(){try{localStorage.setItem('sb.dataset.v1',JSON.stringify(dataset))}catch(e){$('dataset-status').textContent='Storage unavailable. Export your dataset before closing.'}}
function language(){return $('language').value}
function phraseText(p){return p?.[language()]||''}
function status(el,text,error=false){el.textContent=text;el.classList.toggle('error',error)}
function escapeText(text){return text}
const pages={translate:['Live translator','Turn supported signs into text and speech.'],voice:['Voice to sign','Find a verified sign clip for a spoken or typed phrase.'],lab:['Training lab','Build your local gesture dataset.'],dictionary:['Sign library','Manage supported phrases and verified video clips.']};
function navigate(page){
 if(!pages[page])page='translate';document.querySelectorAll('.page').forEach(el=>el.hidden=el.id!==page);
 document.querySelectorAll('.nav').forEach(el=>{el.classList.toggle('active',el.dataset.page===page);el.setAttribute('aria-current',el.dataset.page===page?'page':'false')});
 $('page-title').textContent=pages[page][0];$('page-desc').textContent=pages[page][1];window.scrollTo(0,0);
 if(page==='lab')updateCapture(); if(page==='dictionary')renderDictionary();
}
document.querySelectorAll('[data-page],[data-go]').forEach(el=>el.addEventListener('click',()=>navigate(el.dataset.page||el.dataset.go)));
function refreshNetwork(){$('network').textContent=navigator.onLine?'Network available':'Offline'}
window.addEventListener('online',refreshNetwork);window.addEventListener('offline',refreshNetwork);refreshNetwork();
function renderData(){
 const labels=trainedLabels(dataset);const total=Object.values(dataset).reduce((a,b)=>a+b.length,0);
 $('trained-stat').textContent=labels.length;$('sample-stat').textContent=total;$('model-status').textContent=labels.length>=2?'Model ready':'Untrained';
 $('dataset-list').replaceChildren();
 for(const p of phrases){const row=document.createElement('div');row.className='dataset-row';const name=document.createElement('b');name.textContent=p.en;const detail=document.createElement('span');detail.textContent=(dataset[p.id]?.length||0)+' samples'+(labels.includes(p.id)?' · trained':'');row.append(name,detail);$('dataset-list').append(row)}
 $('dataset-status').textContent=labels.length>=2?'Classifier ready. Test with a signer not seen during training.':'Collect at least 12 samples for each of two distinct labels.';
 updateCapture();
}
function updateCapture(){
 const ready=!!stream&&Date.now()-latestAt<600&&!!latest;
 $('capture-state').textContent=capturing?'Capturing… hold the selected pose.':ready?'Hand detected. Ready to capture.':stream?'Show one hand to the camera.':'Start the live camera first.';
 $('capture').disabled=!ready||!$('verified').checked||capturing;
 $('train-label').disabled=capturing;$('verified').disabled=capturing; $('reset-data').disabled=capturing;$('import-data').disabled=capturing;
}
function renderHistory(){
 $('history').replaceChildren();if(!history.length){const p=document.createElement('p');p.className='empty-line';p.textContent='Confirmed translations will appear here.';$('history').append(p)}
 for(const h of history.slice().reverse()){const row=document.createElement('div');row.className='history-row';const txt=document.createElement('b');txt.textContent=phraseText(phraseMap[h.id]);const time=document.createElement('time');time.textContent=h.time;row.append(txt,time);$('history').append(row)}
 $('message-stat').textContent=history.length;$('speak').disabled=!history.length;
}
function renderPrediction(result){
 const supported=result?.label&&phraseMap[result.label]; const p=supported?phraseMap[result.label]:null;
 const score=result?Math.round(result.score*100):0;
 $('prediction').textContent=p?phraseText(p):stream?(latest?(trainedLabels(dataset).length<2?'Train more signs':'Unknown sign'):'Waiting for a hand'):'Waiting for input';
 $('prediction-detail').textContent=p?(stable===result.label?'Stable match. Confirm to send.':'Hold your pose briefly.'):(stream?latest?'Only trained, distinct one-handed signs are supported.':'Keep one hand within the frame.':'Start camera and train supported signs.');
 $('meter-fill').style.width=score+'%';$('score').textContent=result?score+'%':'—';$('confirm').disabled=!stable||stable!==result?.label;
}
const links=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[0,9],[9,10],[10,11],[11,12],[9,13],[0,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]];
function draw(points){const video=$('video'), canvas=$('overlay');if(!video.videoWidth)return;if(canvas.width!==video.videoWidth||canvas.height!==video.videoHeight){canvas.width=video.videoWidth;canvas.height=video.videoHeight}const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);if(!points)return;ctx.strokeStyle='#79e5ba';ctx.fillStyle='#e6fff2';ctx.lineWidth=3;for(const [a,b] of links){ctx.beginPath();ctx.moveTo(points[a].x*canvas.width,points[a].y*canvas.height);ctx.lineTo(points[b].x*canvas.width,points[b].y*canvas.height);ctx.stroke()}for(const p of points){ctx.beginPath();ctx.arc(p.x*canvas.width,p.y*canvas.height,4,0,Math.PI*2);ctx.fill()}}
async function initModel(){
 if(landmarker)return landmarker;
 const {HandLandmarker,FilesetResolver}=await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/vision_bundle.mjs');
 const fileset=await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm');
 landmarker=await HandLandmarker.createFromOptions(fileset,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',delegate:'CPU'},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:0.6,minHandPresenceConfidence:0.6,minTrackingConfidence:0.6});
 return landmarker;
}
async function startCamera(){
 if(stream||loading)return;const generation=++cameraGeneration;loading=true;$('start-camera').disabled=true;$('camera-status').textContent='Loading vision';$('camera-error').hidden=true;
 try{
 if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera requires Chrome on localhost or HTTPS.');
 await initModel();
 const acquired=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},facingMode:'user'},audio:false});
 if(generation!==cameraGeneration){acquired.getTracks().forEach(t=>t.stop());return}
 stream=acquired;$('video').srcObject=stream;await $('video').play();$('camera-empty').hidden=true;$('stop-camera').disabled=false;$('camera-status').textContent='Live';lastFrame=-1;lastDraw=0;raf=requestAnimationFrame(tick);
 }catch(e){stopCamera();$('camera-error').hidden=false;status($('camera-error'),'Could not start camera / vision. Check webcam permissions and internet for the initial model download. '+(e.message||''),true)}
 finally{loading=false;$('start-camera').disabled=!!stream}
}
function tick(now){
 if(!stream)return;
 try{const v=$('video');if(v.readyState>=2&&v.currentTime!==lastFrame&&now-lastDraw>=65){
 lastFrame=v.currentTime;lastDraw=now;const result=landmarker.detectForVideo(v,now);const points=result.landmarks?.length===1?result.landmarks[0]:null;
 latest=points?features(points):null;latestAt=latest?Date.now():0;draw(points);$('hand-state').textContent=result.landmarks?.length>1?'Show one hand only':latest?'Hand detected · 21 points':'No hand detected';
 const prediction=latest?classify(latest,dataset):null;const label=prediction?.label||null;
 if(label&&label===candidate)streak++;else{candidate=label;streak=label?1:0}
 stable=streak>=5?label:null;
 renderPrediction(prediction);updateCapture();
 }}catch(e){stopCamera();$('camera-error').hidden=false;status($('camera-error'),'Vision processing stopped: '+e.message,true);return}
 raf=requestAnimationFrame(tick);
}
function stopCamera(){
 cameraGeneration++;if(raf)cancelAnimationFrame(raf);raf=0;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;latest=null;latestAt=0;candidate=null;stable=null;streak=0;$('video').srcObject=null;draw(null);const c=$('overlay');c.getContext('2d').clearRect(0,0,c.width,c.height);$('camera-empty').hidden=false;$('camera-status').textContent='Camera off';$('stop-camera').disabled=true;$('start-camera').disabled=loading;$('hand-state').textContent='No hand detected';renderPrediction(null);updateCapture();
}
$('start-camera').addEventListener('click',startCamera);$('stop-camera').addEventListener('click',stopCamera);
$('confirm').addEventListener('click',()=>{if(!stable||Date.now()-latestAt>600)return;history.push({id:stable,time:new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})});renderHistory();stable=null;streak=0;candidate=null;$('confirm').disabled=true});
$('clear-history').addEventListener('click',()=>{history=[];renderHistory()});
function speak(text){if(!('speechSynthesis' in window)){alert('Speech synthesis is not available in this browser.');return}const utterance=new SpeechSynthesisUtterance(text);utterance.lang=language()==='ur'?'ur-PK':'en-US';const voice=speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith(language()==='ur'?'ur':'en'));if(voice)utterance.voice=voice;else if(language()==='ur'){alert('No Urdu speech voice is installed. Please use the Urdu text.');return}speechSynthesis.cancel();speechSynthesis.speak(utterance)}
$('speak').addEventListener('click',()=>{const last=history.at(-1);if(last)speak(phraseText(phraseMap[last.id]))});
$('language').addEventListener('change',()=>{renderHistory();renderQuick();if(!stream)renderPrediction(null)});
for(const p of phrases){const option=document.createElement('option');option.value=p.id;option.textContent=p.en+' — '+p.ur;$('train-label').append(option)}
$('train-label').addEventListener('change',()=>{$('verified').checked=false;updateCapture()});$('verified').addEventListener('change',updateCapture);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
$('capture').addEventListener('click',async()=>{
 if(capturing||!stream||!latest||!$('verified').checked)return;
 const label=$('train-label').value;capturing=true;updateCapture();const samples=[];
 try{let attempts=0,last=0;while(samples.length<12&&attempts<45&&stream){await sleep(180);attempts++;if(latest&&Date.now()-latestAt<500&&latestAt!==last){samples.push([...latest]);last=latestAt;$('capture-progress').style.width=(samples.length/12*100)+'%'}}
 if(samples.length!==12){status($('dataset-status'),'Capture incomplete. Keep the hand visible and retry.',true);return}
 dataset[label]=[...(dataset[label]||[]),...samples].slice(-300);save();renderData();$('verified').checked=false;status($('dataset-status'),'Saved 12 samples for '+phraseMap[label].en+'.');
 }finally{capturing=false;updateCapture();$('capture-progress').style.width='0%'}
});
$('export-data').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({schema:1,labels:dataset},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='signbridge-dataset.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
$('import-data').addEventListener('change',async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>15*1024*1024)throw Error('File is too large');const decoded=JSON.parse(await file.text());if(decoded.schema!==1)throw Error('Unsupported schema');const imported=cleanDataset(decoded.labels);if(!confirm('Replace local samples with this dataset? Only import consented, verified samples.'))return;dataset=imported;save();renderData();status($('dataset-status'),'Dataset imported. Verify label mappings before use.')}catch(err){status($('dataset-status'),'Import failed: '+err.message,true)}finally{e.target.value=''}});
$('reset-data').addEventListener('click',()=>{if(confirm('Delete all local landmark samples? Export a backup first if needed.')){dataset={};save();renderData();renderPrediction(null)}});
$('validate').addEventListener('click',()=>{if(trainedLabels(dataset).length<2){status($('validation-result'),'Train at least 2 labels.');return}const result=validate(dataset);status($('validation-result'),result.total?result.correct+' / '+result.total+' correct ('+Math.round(result.correct/result.total*100)+'%). Internal consistency only; correlated samples may overstate performance.':'Each evaluated label needs at least 13 samples. Capture another batch.')});
function normalize(t){return t.normalize('NFKC').toLowerCase().replace(/[.,!?،؟؛۔]/g,'').replace(/\s+/g,' ').trim()}
function renderQuick(){$('quick-phrases').replaceChildren();for(const p of phrases){const b=document.createElement('button');b.textContent=phraseText(p);b.addEventListener('click',()=>{$('speech-input').value=phraseText(p);findSign()});$('quick-phrases').append(b)}}
function findSign(){
 const input=normalize($('speech-input').value);
 const p=phrases.find(p=>[p.en,p.ur,...p.aliases].some(a=>normalize(a)===input));
 const video=$('sign-video');video.pause();video.removeAttribute('src');video.load();video.hidden=true;$('clip-empty').hidden=false;if(currentClipUrl){URL.revokeObjectURL(currentClipUrl);currentClipUrl=null}
 if(!p){status($('sign-result'),'Phrase not supported. Use the text for communication or choose a catalog phrase.');return}
 if(!clips[p.id]){status($('sign-result'),'Matched phrase: '+phraseText(p)+'. No verified sign clip attached. Display text instead.');return}
 currentClipUrl=URL.createObjectURL(clips[p.id]);video.src=currentClipUrl;video.hidden=false;$('clip-empty').hidden=true;status($('sign-result'),'Verified clip attached by your team: '+phraseText(p));
}
$('find-sign').addEventListener('click',findSign);
$('record').addEventListener('click',()=>{
 const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SpeechRecognition){status($('speech-status'),'Speech recognition is unavailable. Type your message instead.',true);return}
 if(recognition){recognition.stop();return}
 try{recognition=new SpeechRecognition();recognition.lang=language()==='ur'?'ur-PK':'en-US';recognition.interimResults=false;recognition.onstart=()=>{$('record').textContent='Stop microphone';status($('speech-status'),'Listening…')};recognition.onresult=e=>{$('speech-input').value=e.results[0][0].transcript;findSign();status($('speech-status'),'Speech captured. Review the text before using it.');};recognition.onerror=e=>status($('speech-status'),'Speech recognition failed ('+e.error+'). Type the message instead.',true);recognition.onend=()=>{recognition=null;$('record').textContent='Start microphone'};recognition.start()}catch(e){recognition=null;status($('speech-status'),e.message,true)}
});
function openDB(){return new Promise((resolve,reject)=>{if(!window.indexedDB){reject(Error('Local clip storage unavailable'));return}const r=indexedDB.open('signbridge-clips',1);r.onupgradeneeded=()=>r.result.createObjectStore('clips');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function dbWrite(id,blob){const db=await openDB();await new Promise((resolve,reject)=>{const t=db.transaction('clips','readwrite'),store=t.objectStore('clips');if(blob)store.put(blob,id);else store.delete(id);t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)});db.close()}
async function loadClips(){try{const db=await openDB();await Promise.all(phrases.map(p=>new Promise((resolve,reject)=>{const r=db.transaction('clips','readonly').objectStore('clips').get(p.id);r.onsuccess=()=>{if(r.result)clips[p.id]=r.result;resolve()};r.onerror=()=>reject(r.error)})));db.close()}catch{}}
function renderDictionary(){
 $('dictionary-list').replaceChildren();
 for(const p of phrases){const row=document.createElement('div');row.className='dictionary-item';const title=document.createElement('h3');title.textContent=p.en;const ur=document.createElement('p');ur.textContent=p.ur;ur.dir='rtl';const stat=document.createElement('p');stat.textContent=clips[p.id]?'Clip attached locally':'No verified clip attached';const actions=document.createElement('div');actions.className='actions';const label=document.createElement('label');label.className='secondary file-btn';label.textContent='Attach verified clip';const file=document.createElement('input');file.type='file';file.accept='video/*';label.append(file);file.onchange=async()=>{const blob=file.files[0];if(!blob)return;if(!blob.type.startsWith('video/')||blob.size>30*1024*1024){alert('Select a video up to 30 MB.');return}if(!confirm('Confirm this is a verified PSL sign clip you have permission to use.')){file.value='';return}try{await dbWrite(p.id,blob);clips[p.id]=blob;renderDictionary()}catch(e){alert('Unable to save clip: '+e.message)}};actions.append(label);
 if(clips[p.id]){const view=document.createElement('button');view.className='secondary';view.textContent='View clip';view.onclick=()=>{navigate('voice');$('speech-input').value=phraseText(p);findSign()};const remove=document.createElement('button');remove.className='danger';remove.textContent='Remove';remove.onclick=async()=>{if(confirm('Remove this locally stored clip?'))try{await dbWrite(p.id,null);delete clips[p.id];renderDictionary();findSign()}catch(e){alert(e.message)}};actions.append(view,remove)}row.append(title,ur,stat,actions);$('dictionary-list').append(row)}
}
renderData();renderHistory();renderQuick();renderDictionary();loadClips().then(renderDictionary);
window.addEventListener('pagehide',()=>{stopCamera();if(recognition)recognition.abort()});
