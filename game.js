'use strict';
const $=id=>document.getElementById(id),app=$('app'), initialKey='rhythm-island:01';let key=initialKey;
const names=['곰돌이','토끼','원숭이','병아리','고양이','코끼리'], inst=['큰북','작은북','마라카스','실로폰','피아노','베이스'], colors=['#f2b377','#ffbfcd','#eeb185','#ffdc68','#ccaef3','#8dd5ef'];
const spots=['리듬 기차','사라진 음악','리듬 메아리','자유 합주'],inks=['#c64630','#6043b9','#087965','#1858ac'];
const defaults=['10001000','00100010','01010101','10010010','10001000','10001000'];
let data={me:1,done:Array(9).fill(0),bpm:92,grid:defaults.slice()},saved=true;
try{let a=JSON.parse(localStorage.getItem(key));if(a&&a.done?.length===9&&a.grid?.length===6&&a.grid.every(s=>/^[01]{8}$/.test(s))&&[0,1,2,3,4,5].includes(a.me)&&[72,92,112].includes(a.bpm)&&a.done.every(x=>x===1||x===0))data=a}catch{saved=false}
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{saved=false}}
save();
const total=()=>data.done.reduce((a,b)=>a+b,0), cleared=i=>data.done.slice(i*3,i*3+3).some(Boolean),open=i=>i<2||(i<5?cleared(i-2):total()===9),how=i=>i===5?'별 9개 모으기':spots[i-2]+' 한 단계 성공';
const seq=n=>Array.from({length:n},(_,i)=>i), pick=a=>a[Math.floor(Math.random()*a.length)];
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function icon(name,w=22,col='currentColor'){
let d={star:'M12 1 15.3 8 23 9 17.4 14.5 18.7 22 12 18.5 5.3 22 6.6 14.5 1 9 8.7 8Z',play:'M5 2 22 12 5 22Z',stop:'M4 4H20V20H4Z',note:'M9 4 22 1V16A4 3.5 0 1 1 19 12.6V6L11 8V19A4 3.5 0 1 1 8 15.6V4Z',moon:'M21 16A10 10 0 0 1 8 3 10 10 0 1 0 21 16',train:'M4 5Q4 1 12 1T20 5V16Q20 19 17 19L20 23H17L15 20H9L7 23H4L7 19Q4 19 4 16ZM7 6V11H17V6ZM7 14V16H10V14ZM14 14V16H17V14Z',mic:'M9 5A3 3 0 0 1 15 5V11A3 3 0 0 1 9 11ZM4 10H6A6 6 0 0 0 18 10H20Q20 17 13 18V21H16V23H8V21H11V18Q4 17 4 10Z',home:'M1 11 12 1 23 11H20V22H14V15H10V22H4V11Z'}[name];
return '<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="'+d+'" fill="'+col+'"/></svg>'}
const star=(on=true,w=20)=>icon('star',w,on?'#ffbd22':'#afc2d0');
function face(i,size=0){
let c=colors[i],ear=['<circle cx="22" cy="34" r="14"/><circle cx="22" cy="34" r="8" fill="#a86043"/>','<rect x="22" y="2" width="21" height="50" rx="12"/><rect x="28" y="8" width="9" height="31" rx="6" fill="#f88ca6"/>','<circle cx="14" cy="57" r="13"/><circle cx="14" cy="57" r="8" fill="#ffe2b7"/>','<path d="M52 32Q26 6 53 19Q68 1 58 32"/>','<path d="M13 54 12 12Q13 8 43 32"/><path d="M20 42 18 23 34 33" fill="#f493ae"/>','<ellipse cx="18" cy="56" rx="17" ry="25"/><ellipse cx="17" cy="55" rx="10" ry="17" fill="#b7a5e6"/>'][i];
return '<svg '+(size?'width="'+size+'" height="'+size+'"':'class="face"')+' viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="91" rx="33" ry="6" fill="#23516b22"/><g fill="'+c+'" stroke="#442c4528" stroke-width="2">'+ear+'<g transform="translate(100 0) scale(-1 1)">'+ear+'</g><rect x="11" y="26" width="78" height="65" rx="32"/></g>'+(i===2?'<ellipse cx="50" cy="62" rx="31" ry="23" fill="#ffdfb2"/>':'')+'<g fill="#33263e"><ellipse cx="34" cy="56" rx="4" ry="5.5"/><ellipse cx="66" cy="56" rx="4" ry="5.5"/></g><g fill="#fc7d80" opacity=".7"><ellipse cx="26" cy="67" rx="7" ry="4"/><ellipse cx="74" cy="67" rx="7" ry="4"/></g>'+(i===3?'<path d="M40 65 50 59 60 65 50 73Z" fill="#ed7623"/>':i===5?'<path d="M50 66Q53 93 66 81" stroke="#519dcd" stroke-width="12" stroke-linecap="round" fill="none"/>':'<ellipse cx="50" cy="69" rx="14" ry="11" fill="#fff5e4"/><path d="M45 63Q50 61 55 63L50 68Z" fill="#382736"/><path d="M42 70Q45 76 50 69Q55 76 58 70" fill="none" stroke="#382736" stroke-width="2.5" stroke-linecap="round"/>')+'</svg>'}
const btn=(txt,act,cls='',attrs='')=>'<button class="'+cls+'" data-act="'+act+'" '+attrs+'>'+txt+'</button>';
let mode=-1,level=0,question,passed=false,heard=false,busy=false,token=0,ctx,bus,noise,stream,processor,source,loop,toastID;
function toast(t){$('toast')?.remove();let el=document.createElement('div');el.id='toast';el.className='toast';el.textContent=t;el.role='alert';document.body.append(el);clearTimeout(toastID);toastID=setTimeout(()=>el.remove(),3500)}
function release(){if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;processor?.disconnect();source?.disconnect();if(processor)processor.onaudioprocess=null;source=processor=null}
function stop(){if(typeof cleanDance==='function')cleanDance();token++;busy=false;clearInterval(loop);release();bus?.disconnect();bus=null}
function show(html){app.innerHTML=html;window.scrollTo(0,0)}
function home(){
 stop();mode=-1;
 let pins=spots.map((s,i)=>btn(icon(['train','moon','mic','note'][i])+s+(i===3?'':'<span class="stars">'+seq(3).map(n=>star(data.done[i*3+n])).join('')+'</span>'),'go'+i,'pin '+(i===3?'mus':''),'style="--ink:'+inks[i]+';--shade:'+['#8f2b27','#392483','#045144','#14377f'][i]+';left:'+ [23,50,79,50][i]+'%;top:'+[55,31,55,82][i]+'%"')).join('');
 show('<div class="map"><div class="scene">'+pins+btn('<span>♫</span> 댄스 파도','dance','dancePin')+[[6,79],[91,74],[72,15],[11,19]].map(([x,y],i)=>'<span class="twinkle" style="left:'+x+'%;top:'+y+'%;animation-delay:-'+i*.7+'s">✦</span>').join('')+'</div><h1 class="logo"><span>리듬</span> 아일랜드</h1><div class="top">'+btn(face(data.me,51)+'<span>'+names[data.me]+'<small>캐릭터 변경</small></span>','avatar','who')+'<div class="row">'+btn(star(true,25)+total()+' / 9','album','pill','aria-label="별 '+total()+'개, 동물 도감"')+btn('?','help','round','aria-label="도움말"')+'</div></div>'+btn(icon('note',19)+'소리 확인','check','soundcheck')+'<div class="dock">'+btn('내 기록','stats')+btn(typeof roomLabel==='function'?roomLabel():'우리 반','room','green')+'</div><span class="ver">'+(saved?'v0.2':'저장 불가')+'</span></div>')
}
function shell(title,html,band=false){
 show('<div class="fog"></div><div class="shell '+(band?'band':'')+'"><div class="bar">'+btn(icon('home',19)+'섬','home')+'<h2>'+title+'</h2><span class="badge">'+star()+total()+' / 9</span></div><div class="panel">'+html+'</div></div>')}
function album(choose){
 stop();mode=-2;shell(choose?'캐릭터 변경':'동물 도감','<h3 class="maintext">'+(choose?'함께 모험할 친구를 골라요':'우리 악단에 '+seq(6).filter(open).length+'명이 모였어요')+'</h3><div class="options">'+seq(6).map(i=>btn(face(i)+'<strong>'+names[i]+' · '+inst[i]+'</strong><small>'+(open(i)?i===data.me?'내 캐릭터':'선택하기':how(i))+'</small>','me'+i,'choice '+(i===data.me?'selected':''),open(i)?'':'disabled')).join('')+'</div><div>'+btn('자유 합주','go3','primary')+'</div>')
}
function help(){stop();mode=-2;shell('모험 안내','<h3 class="maintext">이어폰을 끼고 귀를 쫑긋!</h3><div class="copy"><p>🌊 댄스 파도에서는 화살표가 위쪽 별빛 선에 닿을 때 해당 방향으로 움직여요. 기울이기와 패드는 시간을 재고, 몸으로 따라 하기는 자유롭게 연습해요.</p><p>🚂 리듬 기차에서 네 박자를 듣고 같은 모양을 골라요. 한 칸은 한 박이에요. ‘타’는 한 번, ‘티티’는 두 번, ‘쉼’은 소리 없이 한 박을 세요.</p><p>🌙 사라진 음악에서는 소리가 멈춰도 마음속으로 박자를 이어 가요. 다시 들린 소리가 언제 왔는지 골라요.</p><p>🎙 리듬 메아리는 조용한 곳에서 ‘타’로 짧게 따라 해요. 마이크를 쓰기 어렵다면 듣기 도전을 골라요.</p><p>🎵 미션마다 첫 성공으로 친구를 만나고, 아홉 별을 모으면 코끼리도 와요. 자유 합주에서는 칸을 먼저 골라 두면 친구들이 연주해요.</p></div><div class="hint">혼자 한 기록은 이 기기에 남아요. 우리 반에 참여하면 선생님에게 활동 결과가 전달돼요.</div><div>'+btn('리듬 기차로 출발','go0','primary')+'</div>')}
const patterns=[['1110','1101','1011'],['1211','1121','2111','1112'],['1201','1021','2101','2011','1012','1102']];
const onsets=p=>[...p].flatMap((n,i)=>n==='2'?[i,i+.5]:n==='1'?[i]:[]);
const beat=(p,mini=false)=>'<div class="beatline '+(mini?'mini':'')+'">'+[...p].map((n,i)=>'<span class="beat" data-no="'+(i+1)+'"><i>'+['–','●','● ●'][n]+'</i>'+['쉼','타','티티'][n]+'</span>').join('')+'</div>';
function make(m,l){
 let choices=shuffle(patterns[l]).slice(0,3),answer=Math.floor(Math.random()*3);
 
 return {choices,answer,p:choices[answer],b:60/[80,92,100][l],gap:2+l,shift:(answer-1)*[.5,.375,.25][l]}}
function enter(m,l){stop();mode=m;if(m===3)return band();let next=seq(3).find(j=>!data.done[m*3+j]);level=l??next??0;passed=heard=false;question=make(mode,level);if(typeof adjustTempo==="function")adjustTempo();render()}
function levels(){return '<div class="level">'+seq(3).map(i=>btn(star(data.done[mode*3+i],16)+(i+1)+'단계','lv'+i,i===level?'active':'','aria-pressed="'+(i===level)+'"')).join('')+'</div>'}
function answers(){return '<div class="options '+(mode!==1?'trains':'')+'">'+seq(3).map(i=>btn(mode===1?'<strong>'+['빨라요','딱 맞아요','늦어요'][i]+'</strong><small>'+['박자보다 먼저','제자리에','박자보다 뒤에'][i]+'</small>':('<strong style="color:'+inks[i]+'">'+(i+1)+(mode===0?'호차':'번')+'</strong>'+beat(question.choices[i],true)),'ans'+i,'choice',heard&&!busy?'':'disabled')).join('')+'</div>'}
function sceneArt(){
 if(mode===0)return '<div class="track"><div class="engine" id="engine"><span>'+face(data.me,44)+'</span><b>🚂</b></div></div>';
 if(mode===1)return '<div class="night"><span>✦</span>'+face(3,66)+'<span>☾</span></div>';
 return face(mode+2,78)
}
function render(msg='',extra=''){
 const q=question;
 let t=['어느 기차가 같은 리듬일까요?','소리가 제때 돌아왔나요?',q.alt?'따라 부른 리듬을 찾아요':'목소리로 메아리를 만들어요'][mode],tip=['작은 ‘칙’은 박자 안내예요. ‘통’ 소리가 한 번이면 타, 두 번이면 티티, 없으면 쉼이에요.','북소리 네 번을 듣고 '+q.gap+'박을 속으로 세요. 그다음 첫 소리에 집중해요.',q.alt?'듣고 나서 직접 불러 보세요. 조금 뒤에 보기가 나와요.':'시범을 듣고 준비 소리 네 번 뒤에 짧게 따라 불러요. 쉼에서는 소리를 멈춰요.'][mode];
 let mic=mode===2&&!q.alt;
 let action=mic?btn(icon('mic')+'목소리 도전','mic','primary')+btn('시범 듣기','listen','soft'):btn(icon('play')+(heard?'다시 듣기':'소리 듣기'),'listen','primary');
 shell(spots[mode],levels()+'<h2 class="maintext">'+t+'</h2><p class="muted">'+tip+'</p><div class="stage" id="stage">'+(extra||(mic?beat(q.p):sceneArt()))+'<div class="message" role="status" id="message">'+(msg||(mic?'타, 티티로 리듬을 읽어 봐요.':'준비되면 소리를 들어 봐요.'))+'</div></div><div class="row" id="act">'+action+'</div>'+(mic||(!heard&&q.alt)?'':answers())+(mode===2?'<div class="row">'+btn(mic?'마이크 없이 듣기 도전':'목소리 모드로','alt','tiny')+'<span class="hint">'+(mic?'소리 크기와 시점만 기기에서 분석해요. 음성은 저장·전송하지 않아요.':'듣기 도전은 목소리를 채점하지 않아요.')+'</span></div>':'')+'<div class="hint">'+(open(mode+2)?names[mode+2]+'와 함께하는 모험': '첫 성공으로 '+names[mode+2]+' 만나기')+' · '+Math.round(60/q.b)+' BPM'+'</div>')
}
function result(extra=''){
 if(typeof logTry==='function')logTry(true);stop();passed=true;let first=!cleared(mode),fresh=!data.done[3*mode+level];data.done[3*mode+level]=1;save();
 let finished=total()===9&&fresh,animal=finished?5:mode+2,next=seq(3).find(i=>!data.done[mode*3+i]);
 shell(spots[mode],levels()+'<h2 class="maintext reward">'+(finished?'별 9개! 악단이 완성됐어요':fresh?'성공! 별 하나를 모았어요':'멋지게 다시 해냈어요!')+'</h2><div class="stage"><div class="jump">'+face(animal,88)+'</div><b>'+(first||finished?names[animal]+'가 '+inst[animal]+' 연주를 맡았어요!':names[animal]+'와 리듬을 익혔어요.')+'</b>'+(extra||(mode!==1?beat(question.p):''))+'</div>'+(mode===2&&question.alt?'<p class="hint">듣기 도전 성공 · 목소리는 평가하지 않았어요.</p>':'')+'<div class="row">'+btn('한 번 더','lv'+level,'soft')+btn('자유 합주','go3','green')+btn(next!=null?'다음 단계':'섬으로',next!=null?'lv'+next:'home','primary')+'</div>');if(typeof cheers==='function')cheers()
}
function answer(i){
 if(!heard||busy||passed)return;
 let q=question;
 if(i===q.answer)return result(mode===1?'<p>'+['예정보다 '+fraction(q)+'박 빨랐어요.','빈 '+q.gap+'박 뒤에 제때 들어왔어요.','예정보다 '+fraction(q)+'박 늦었어요.'][i]+'</p>':'');
 if(typeof logTry==='function')logTry(false);heard=false;
 let pos=mode===1?0:[...q.p].findIndex((n,j)=>n!==q.choices[i][j])+1;
 render(mode===1?'속으로 '+seq(q.gap).map(n=>['하나','둘','셋','넷'][n]).join(', ')+'을 센 다음 박을 예상해 봐요.':pos+'번째 칸에 귀 기울여 다시 들어 봐요.')
}
function fraction(q){return [.5,.375,.25].includes(Math.abs(q.shift))?['½','⅜','¼'][level]:''}
// Audio is clocked against AudioContext, independently of display refresh.
async function startAudio(){
 stop();busy=true;let id=token;
 if(!ctx||ctx.state==='closed'){ctx=new(window.AudioContext||window.webkitAudioContext)();noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.24),ctx.sampleRate);let a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=2*Math.random()-1}
 if(ctx.state!=='running')await ctx.resume();
 if(token!==id)return;
 if(ctx.state!=='running')throw Error('audio');
 bus=ctx.createGain();bus.gain.value=.63;bus.connect(ctx.destination);return id
}
function sound(kind,time,vol=1){
 const tone=(hz,decay,power,end=hz,wave='sine')=>{
 let o=ctx.createOscillator(),a=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(hz,time);o.frequency.exponentialRampToValueAtTime(end,time+decay*.46);a.gain.setValueAtTime(.0001,time);a.gain.linearRampToValueAtTime(power*vol,time+.004);a.gain.exponentialRampToValueAtTime(.0001,time+decay);o.connect(a);a.connect(bus);o.start(time);o.stop(time+decay+.01)};
 if(kind===0){tone(190,.32,.68,65);tone(590,.052,.14,200)}
 if(kind===1||kind===2){
 let src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=noise;filter.type=kind===2?'highpass':'bandpass';filter.frequency.value=kind===2?6000:1800;g.gain.setValueAtTime((kind===2?.23:.46)*vol,time);g.gain.exponentialRampToValueAtTime(.0001,time+(kind===2?.09:.18));src.connect(filter);filter.connect(g);g.connect(bus);src.start(time);if(kind===1)tone(225,.12,.23,148)}
 if(kind===3){tone(784,.34,.3);tone(2352,.09,.06)}
 if(kind===4){tone(392,.43,.19,392,'triangle');tone(784,.23,.055)}
 if(kind===5)tone(98,.48,.31,98,'triangle');
 if(kind===6){tone(530,.15,.47,410);tone(1320,.055,.16)}
 if(kind===7)tone(950,.08,.22)
}
function at(id,time,cb){function run(){if(token!==id)return;if(ctx.state==='suspended'||ctx.state==='interrupted'){pause();return}let ms=(time-ctx.currentTime)*1000;if(ms>12)setTimeout(run,Math.min(ms,150));else cb()}run()}
function drawBeat(n){document.querySelectorAll('.stage .beat').forEach((e,i)=>e.classList.toggle('playing',i===n))}
function demo(id,t,q,showBeat){
 seq(4).forEach(n=>sound(2,t+n*q.b,.55));
 onsets(q.p).forEach(n=>sound(6,t+n*q.b));
 if(mode===0)seq(4).forEach(n=>at(id,t+n*q.b,()=>{let train=$('engine');if(train)train.style.left=(8+15*n)+'%'}));
 if(showBeat)seq(4).forEach(n=>at(id,t+n*q.b,()=>drawBeat(n)));
 at(id,t+4*q.b,()=>drawBeat(-1))
}
function gapEvents(q){return [...seq(4),...seq(4).map(i=>i+4+q.gap+q.shift)]}
function waiting(text){$('act').innerHTML=btn('멈추기','cancel','soft');document.querySelectorAll('[data-act^="ans"]').forEach(e=>e.disabled=true);$('message').textContent=text}
async function listen(){
 if(busy)return;let id=await startAudio();if(!id)return;let q=question,t=ctx.currentTime+.16;
 heard=false;waiting(mode===1?'빈 박도 마음속으로 세어 봐요.':'잘 들어요!');
 if(mode===1){
 gapEvents(q).forEach((n,i)=>{sound(6,t+n*q.b);if(typeof backing==='function')backing(t+n*q.b,q.b,i,0,true)});
 // Constant completion time prevents an on-screen timing hint during the gap.
 at(id,t+(8+q.gap+.55)*q.b,()=>{stop();heard=true;render('돌아온 첫 소리는 어땠나요?')})
 }else{
 demo(id,t,q,mode===2&&!q.alt);
 if(q.alt)at(id,t+4*q.b,()=>{$('message').textContent='이번엔 내가 불러요!'});
 at(id,t+(q.alt?8:4)*q.b,()=>{stop();heard=true;render(mode===0||q.alt?'이제 같은 리듬을 골라요.':'준비되면 목소리로 따라 해요.')})
 }
}
// Detect a syllable only after a quiet interval. Keep 10 ms envelope values, never raw audio.
function detect(env,b,start,end){
 const floor=env.filter(x=>x.t<start-.08).map(x=>x.v).sort((a,b)=>a-b);
 const base=floor[Math.floor(floor.length*.48)]||.001;
 const peak=env.reduce((m,x)=>Math.max(m,x.v),0);
 const threshold=Math.max(.008,base*3.3,peak*.125);
 let hits=[],last=-10,armed=true,quiet=0,loud=0;
 for(let {t,v} of env){
 if(t<start-.21||t>end+.11)continue;
 if(v>=threshold){loud++;quiet=0;if(armed&&loud>=2&&t-last>.17){last=t-.01;hits.push((last-start)/b);armed=false}}
 else{loud=0;if(v<threshold*.65&&++quiet>=4)armed=true}
 }
 return hits
}
function score(p,hits){
 let target=onsets(p);if(!hits.length)return [false,'소리가 잘 안 들려요. 마이크 가까이에서 짧게 불러 봐요.'];
 if(target.length!==hits.length)return [false,'목표는 '+target.length+'번, 들린 소리는 '+hits.length+'번이에요. 음절을 또렷이 끊어 봐요.'];
 let drift=hits.map((x,i)=>x-target[i]),offset=drift.reduce((a,b)=>a+b,0)/hits.length;
 if(Math.abs(offset)>.46)return [false,offset>0?'준비 소리 뒤에 조금 더 일찍 시작해요.':'준비 소리가 끝날 때까지 기다려요.'];
 let worst=drift.reduce((a,d,i)=>Math.abs(d-offset)>Math.abs(drift[a]-offset)?i:a,0);
 if(Math.abs(drift[worst]-offset)>.27)return [false,(worst+1)+'번째 소리가 조금 '+(drift[worst]>offset?'늦었어요.':'빨랐어요.')];
 return [true,'박자 간격이 잘 맞아요!']
}
function rails(p,hits){let line=(a,n,c)=>'<div class="lineTxt">'+n+'<div class="rail '+c+'">'+a.map(t=>'<i style="left:'+Math.max(1,Math.min(99,t*25))+'%"></i>').join('')+'</div></div>';return line(onsets(p),'시범','')+line(hits,'내 소리','you')}
async function mic(){
 if(busy)return;
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){render('이 환경은 마이크를 지원하지 않아요. HTTPS로 열거나 아래 듣기 도전을 골라요.');return}
 let id=await startAudio();if(!id)return;
 waiting('마이크 사용을 허용해 주세요.');
 try{
 let st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:false},video:false});
 if(id!==token){st.getTracks().forEach(t=>t.stop());return}
 stream=st;source=ctx.createMediaStreamSource(st);processor=ctx.createScriptProcessor(1024,1,1);
 let q=question,b=q.b,t=ctx.currentTime+.32,begin=t+8*b,end=begin+4*b,env=[];
 source.connect(processor);processor.connect(ctx.destination);
 processor.onaudioprocess=e=>{
 let a=e.inputBuffer.getChannelData(0),n=Math.round(ctx.sampleRate*.01),block=ctx.currentTime-a.length/ctx.sampleRate;
 for(let i=0;i+n<=a.length;i+=n){
 let now=block+i/ctx.sampleRate;if(now<begin-.43)continue;
 let sum=0;for(let j=i;j<i+n;j++)sum+=a[j]*a[j];
 let v=Math.sqrt(sum/n);env.push({t:now,v});let meter=$('meter');if(meter)meter.style.width=Math.min(100,v*700)+'%'
 }
 };
 $('message').textContent='먼저 들어요.';demo(id,t,q,true);
 seq(4).forEach(n=>{let when=t+(4+n)*b;sound(7,when);at(id,when,()=>{$('message').textContent='준비 · '+(4-n)});at(id,begin+n*b,()=>{if(!n){$('message').textContent='지금 불러요!';$('stage').insertAdjacentHTML('beforeend','<div class="meter"><div id="meter"></div></div>')}drawBeat(n)})});
 at(id,end+.21,()=>{let hits=detect(env,b,begin,end),[ok,msg]=score(q.p,hits),graph=rails(q.p,hits);stop();if(ok)result(graph);else {if(hits.length&&typeof logTry==='function')logTry(false);render(msg,beat(q.p)+graph)}})
 }catch(e){if(token===id){stop();render('마이크를 사용할 수 없어요. 권한을 확인하거나 아래 듣기 도전을 골라요.')}}
}
function band(){
 let tr='<span class="num">악기</span>'+seq(8).map(j=>'<span class="num">'+(j%2?'＋':1+j/2)+'</span>').join('');
 for(let i=0;i<6;i++){
 tr+='<div class="player">'+face(i,36)+'<span>'+inst[i]+'<small>'+names[i]+'</small></span></div>';
 tr+=open(i)?seq(8).map(j=>btn(data.grid[i][j]==='1'?'●':'','cell'+i+j,'cell'+(data.grid[i][j]==='1'?' on':''),'data-col="'+j+'" style="--bg:'+colors[i]+'" aria-label="'+inst[i]+' '+(j+1)+'번째 칸" aria-pressed="'+(data.grid[i][j]==='1')+'"')).join(''):'<div class="locked">'+how(i)+' · 친구 초대하기</div>'
 }
 shell('자유 합주','<div class="row">'+btn(icon('play')+'합주 시작','play','primary','id="play"')+'<select aria-label="연주 빠르기" id="tempo">'+[72,92,112].map((v,i)=>'<option value="'+v+'" '+(v===data.bpm?'selected':'')+'>'+['느리게','보통','빠르게'][i]+' · '+v+'</option>').join('')+'</select></div><div class="sequencer">'+tr+'</div><div class="hint">숫자는 박의 시작, ＋는 그 사이예요. 소리 낼 칸을 켜 두면 친구들이 반복해서 연주해요.</div><div class="row">'+btn('모두 비우기','clear','tiny')+btn('처음 리듬','default','soft tiny')+btn('동물 도감','album','tiny')+'</div>',true);
 $('tempo').onchange=e=>{data.bpm=+e.target.value;save()}
}
function changeCell(i,j,button){
 if(!open(i))return;let row=data.grid[i].split(''),v=row[j]==='1';row[j]=v?'0':'1';data.grid[i]=row.join('');button.textContent=v?'':'●';button.classList.toggle('on',!v);button.setAttribute('aria-pressed',String(!v));save()
}
async function play(){
 if(busy){stop();band();return}
 if(!data.grid.some((s,i)=>open(i)&&s.includes('1'))){toast('연주할 칸을 먼저 골라요.');return}
 let id=await startAudio();if(!id)return;
 $('play').innerHTML=icon('stop')+'연주 멈춤';
 let j=0,t=ctx.currentTime+.1;
 function schedule(){
 if(t<ctx.currentTime-.1)t=ctx.currentTime+.06;
 while(t<ctx.currentTime+.16){
 let col=j%8;
 data.grid.forEach((s,i)=>{if(open(i)&&s[col]==='1'){sound(i,t,.85);at(id,t,()=>{let el=document.querySelectorAll('.player')[i];if(el)el.animate?.([{transform:'scale(1)'},{transform:'translateY(-5px) rotate(-5deg) scale(1.06)'},{transform:'scale(1)'}],{duration:230})})}});
 at(id,t,()=>document.querySelectorAll('.cell').forEach(c=>c.classList.toggle('step',Number(c.dataset.col)===col)));
 t+=30/data.bpm;j++}
 }
 schedule();loop=setInterval(schedule,35)
}
async function dispatch(a,b){
 let i=Number(a.slice(-1));
 if(typeof handleExtra==='function'&&await handleExtra(a,b))return;
 if(a==='home')home();
 else if(a==='check'){
 if(busy)return;
 let id=await startAudio();if(!id)return;let t=ctx.currentTime+.1;
 toast('작은 북소리가 네 번 들리면 준비 끝!');seq(4).forEach(n=>sound(6,t+.6*n));at(id,t+2.4,stop)
 }
 else if(a==='avatar'||a==='album')album(a==='avatar');
 else if(a==='help')help();
 else if(a.startsWith('me')&&open(i)){data.me=i;save();home()}
 else if(a.startsWith('go'))enter(i);
 else if(a.startsWith('lv'))enter(mode,i);
 else if(a==='listen')await listen();
 else if(a==='mic')await mic();
 else if(a==='cancel'||a==='alt'){stop();heard=false;if(a==='alt')question.alt=!question.alt;render()}
 else if(a.startsWith('ans'))answer(i);
 else if(a.startsWith('cell'))changeCell(Number(a[4]),i,b);
 else if(a==='play')await play();
 else if(a==='clear'||a==='default'){stop();data.grid=defaults.map((s,i)=>open(i)&&a==='clear'?'00000000':s);save();band()}
}
app.addEventListener('click',e=>{let b=e.target.closest('button[data-act]');if(!b||b.disabled)return;dispatch(b.dataset.act,b).catch(()=>{stop();if(mode===4)danceMenu();else if(mode===3)band();else if(mode>=0)render();toast('소리를 시작하지 못했어요. 브라우저의 오디오 설정을 확인해 주세요.')})});
function pause(){if(busy){stop();if(mode===4)danceMenu();else if(mode===3)band();else if(mode>=0&&!passed)render('잠시 멈췄어요. 다시 시작해요.')}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});window.addEventListener('pagehide',pause);
