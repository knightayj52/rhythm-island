'use strict';
// The dance chart, accompaniment, and animation use the same Web Audio clock.
const routes=['왼쪽','아래','위','오른쪽'], glyph=['←','↓','↑','→'], hue=['#ff89b9','#6dd9ff','#ffda68','#5aebbd'];
const songs=['햇살 산책','달빛 서핑'], styles=['몸으로 따라 하기','기울이기','방향 패드'], tier=['새싹','도전','달인'];
let way=0,tune=0,choice=-1,game=null,raf=0,sensor=null,tiltTimer,tiltPending=0;
function metrics(){
 if(!data.metrics)data.metrics={tries:[0,0,0,0],correct:[0,0,0,0],history:[],level:0,practices:0};
 return data.metrics
}
function logTry(ok){
 const m=metrics(),n=mode===2&&question.alt?3:mode;m.tries[n]++;if(ok)m.correct[n]++;save();reportChange()
}
function adjustTempo(){let m=metrics(),n=m.tries[mode];if(n>=3){let a=m.correct[mode]/n;question.b*=a<.55?1.15:a>.87?.93:1}}
function cheers(){
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 for(let i=0;i<22;i++){let s=document.createElement('span');s.className='spark';s.textContent=i%2?'★':'♫';s.style.cssText='left:'+Math.random()*95+'%;color:'+hue[i%4]+';animation-delay:'+Math.random()*.65+'s';app.append(s);setTimeout(()=>s.remove(),2800)}
}
function beepNote(hz,t,d,v,type='triangle'){
 const o=ctx.createOscillator(),a=ctx.createGain();o.type=type;o.frequency.value=hz;
 a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(v,t+.009);a.gain.exponentialRampToValueAtTime(.0001,t+d);
 o.connect(a);a.connect(bus);o.start(t);o.stop(t+d+.02)
}
function backing(t,b,i,s,quiet=false){
 const chord=(s?[[146.83,174.61,220],[130.81,164.81,196],[116.54,146.83,174.61],[130.81,164.81,196]]:[[130.81,164.81,196],[164.81,196,246.94],[110,130.81,164.81],[146.83,196,246.94]])[(i>>2)%4];
 if(quiet){beepNote(chord[0],t,.25,.135);return}
 sound(i%2?1:0,t,.7);sound(2,t+b*.5,.85);if(i%4===3)sound(2,t+b*.75,.48);
 beepNote(chord[i%4===2?2:0]/1.5,t,b*.9,.21,'sine');
 chord.forEach(f=>beepNote(f*2,t+(s?.25:0)*b,b*.71,.072));
 let k=(s?[2,0,1,2,1,0,2,1]:[0,2,1,0,2,1,2,0])[i%8];
 if(i%4!==3)beepNote(chord[k]*4,t,b*.64,.088,'sine');
 if(i%4===3||i%8===2)beepNote(chord[(k+1)%3]*4,t+b*.5,b*.45,.08,'sine')
}
function chart(l,s){
 let order=s?[3,1,2,0,2,3,1,0,1,3,2,0,3,2,0,1]:[0,3,1,2,0,1,3,2,3,0,2,1,0,2,1,3];
 let times=[];for(let n=0;n<32;n++){if(l===0&&n%2)continue;if(l===1&&n%8===7)continue;times.push(n);if(l===2&&(n%8===2||n%8===5))times.push(n+.5)}
 return times.map((n,i)=>({n,d:order[(i+Math.floor(i/16)*3)%16],state:''}))
}
const resolved=()=>choice<0?metrics().level:choice,tempoOf=l=>[80,96,112][l]+tune*4;
function danceMenu(message=''){
 stop();mode=4;
 const m=metrics(),l=resolved(),h=m.history.at(-1);
 shell('댄스 파도','<h2 class="maintext">파도를 타고 리듬을 맞춰요</h2><div class="options">'+styles.map((s,i)=>btn('<span class="dirIcon">'+['🕺','📱','🎮'][i]+'</span><strong>'+s+'</strong><small>'+['자유롭게 춤춰요','기기를 살짝 기울여요','터치 또는 방향키'][i]+'</small>','way'+i,'choice '+(i===way?'selected':''),'aria-pressed="'+(way===i)+'"')).join('')+'</div><div class="setting"><label>반주 <select id="song">'+songs.map((s,i)=>'<option value="'+i+'" '+(i===tune?'selected':'')+'>'+s+'</option>').join('')+'</select></label><span>'+tempoOf(l)+' BPM · '+chart(l,tune).length+'동작</span></div><div class="level">'+['자동',...tier].map((s,i)=>btn(s+(i===0?' · '+tier[m.level]:''),'tier'+i,i-1===choice?'active':'')).join('')+'</div><p class="hint">'+(message||['태블릿을 세워 두고 화살표가 위쪽 선에 닿으면 왼쪽·오른쪽으로 한 걸음, 아래는 살짝 굽히고 위는 몸을 펴요. 카메라와 채점은 없어요.','두 손으로 편하게 들고 시작할 때 1초간 가만히 있어요. 화살표에 맞춰 그 방향 가장자리를 낮췄다가 가운데로 돌아와요.','화살표가 위쪽 선과 겹칠 때 같은 색 방향을 누르세요. 키보드 방향키도 돼요.'][way])+'</p><div class="row">'+btn(icon('play')+'시작하기','startDance','primary')+btn('내 기록','stats')+'</div><p class="hint">'+(h?'최근 정확도 '+h.p+'% · 최고 연속 '+h.combo+'회':'준비 네 박 뒤에 시작해요.')+'　'+(choice<0?'채점 후 다음 난이도가 자동으로 바뀌어요.':'직접 고른 난이도로 연습해요.')+'</p>');
 document.querySelector('.panel').classList.add('danceMenu');$('song').onchange=e=>{tune=+e.target.value;danceMenu()}
}
function cleanDance(){
 cancelAnimationFrame(raf);clearTimeout(tiltTimer);if(sensor)window.removeEventListener('deviceorientation',sensor);sensor=null;game=null;tiltPending++
}
function arrow(d,target=false){
 return '<div class="dir '+(target?'target':'note')+'" style="left:'+(12.5+25*d)+'%;--glow:'+(target?'transparent':hue[d]+'77')+';'+(target?'':'top:120%')+'"><svg viewBox="0 0 100 100" aria-hidden="true"><path transform="rotate('+[-90,180,0,90][d]+' 50 50)" stroke-linejoin="round" stroke-width="6" stroke="'+(target?hue[d]:'#fff')+'" fill="'+(target?'#202951':hue[d])+'" d="M50 6 94 50H68V93H32V50H6Z"/></svg></div>'
}
function tiltDir(x,y,angle){
 let a=angle*Math.PI/180,dx=x*Math.cos(a)+y*Math.sin(a),dy=y*Math.cos(a)-x*Math.sin(a);
 return Math.max(Math.abs(dx),Math.abs(dy))<10?-1:Math.abs(dx)>Math.abs(dy)?dx>0?3:0:dy>0?1:2
}
async function beginDance(){
 if(busy)return;
 let ticket=tiltPending;
 if(way===1){
 const D=window.DeviceOrientationEvent;
 if(!D){danceMenu('이 기기는 기울기를 읽을 수 없어요. 몸으로 따라 하기나 방향 패드를 골라요.');return}
 try{if(D.requestPermission&&await D.requestPermission()!=='granted')throw Error()}catch{if(ticket===tiltPending)danceMenu('기울기 권한이 없어요. 다른 방식을 골라요.');return}
 if(ticket!==tiltPending)return
 }
 let id=await startAudio();if(id!==token)return;
 if(way!==1)return launch(id);
 shell('기울기 준비','<h2>편하게 들고 잠시 멈춰요.</h2><p>현재 기울기를 가운데로 기억할게요.</p>'+btn('취소','dance'));
 let baseX=0,baseY=0,count=0,ready=false,armed=true;
 sensor=e=>{
 if(!Number.isFinite(e.gamma)||!Number.isFinite(e.beta))return;
 if(!ready){baseX+=e.gamma;baseY+=e.beta;count++;return}
 let x=e.gamma-baseX,y=e.beta-baseY;
 if(Math.max(Math.abs(x),Math.abs(y))<6)armed=true;
 let d=tiltDir(x,y,screen.orientation?.angle??window.orientation??0);
 if(armed&&d>=0){armed=false;hit(d)}
 };
 window.addEventListener('deviceorientation',sensor);
 tiltTimer=setTimeout(()=>{if(id!==token)return;if(!count){danceMenu('기울기 신호가 없어요. 기기의 동작 권한을 확인하거나 다른 방식을 골라요.');return}baseX/=count;baseY/=count;ready=true;launch(id)},1250)
}
function launch(id){
 const l=resolved(),b=60/tempoOf(l),notes=chart(l,tune),t=ctx.currentTime+.23+4*b;
 game={id,l,b,notes,t,combo:0,best:0,perfect:0,good:0,bad:0,err:[],last:-10,window:way===1?[.34,.285,.22][l]:[.28,.21,.155][l],flash:-1};
 show('<div class="dance"><div class="hud">'+btn('나가기','dance')+'<div><small>'+songs[tune]+'</small><strong>'+tier[l]+'</strong></div><div><small>'+(way?'연속':'동작')+'</small><strong id="chain">0</strong></div><div><small>'+(way?'점수':'남은 박')+'</small><strong id="points">'+(way?'0':'32')+'</strong></div></div><div class="floor"><div class="divs"></div><div class="railLine"></div>'+seq(4).map(i=>arrow(i,true)).join('')+notes.map(n=>arrow(n.d)).join('')+'<div id="flash" class="flash" role="status"></div><div class="duration" id="duration"></div></div>'+(way===2?'<div class="padrow">'+seq(4).map(i=>'<button aria-label="'+routes[i]+'" data-pad="'+i+'" style="--c:'+hue[i]+'">'+glyph[i]+'</button>').join('')+'</div>':'<p class="promptLine">'+(way===1?'기울인 다음 <b>가운데</b>로 돌아와요.':'← 왼발　↓ 굽히기　↑ 펴기　→ 오른발')+'</p>')+'</div>');
 document.querySelectorAll('.note').forEach((el,i)=>notes[i].el=el);
 const g=game;let ix=-4;
 function schedule(){if(game!==g)return;while(ix<32&&t+ix*b<ctx.currentTime+.4){let when=t+ix*b;if(when>=ctx.currentTime){if(ix<0)sound(7,when);else backing(when,b,ix,tune)}ix++}}
 schedule();loop=setInterval(schedule,40);
 function frame(){
 if(game!==g)return;
 if(ctx.state!=='running'){pause();return}
 let now=ctx.currentTime-t;
 $('duration').style.width=Math.min(100,Math.max(0,100*now/(32*b)))+'%';
 if(now<-.08&&g.flash<now)$('flash').textContent='준비 '+Math.min(4,Math.ceil(-now/b));
 else if(now>g.flash&&now>=-.08)$('flash').textContent='';
 for(let n of notes){
 if(n.state)continue;
 let diff=now-n.n*b;
 if(diff< -3.4*b)break;
 n.el.style.top=(21-diff/b*27)+'%';
 if(!way&&diff>=0){n.state='follow';n.el.hidden=true;$('chain').textContent=++g.combo;$('points').textContent=Math.max(0,32-Math.floor(now/b));pulse(g, ['왼발','굽히기','펴기','오른발'][n.d],n.d)}
 else if(way&&diff>g.window){n.state='miss';n.el.hidden=true;g.combo=0;$('chain').textContent=0;pulse(g,'다음 박!',n.d,false)}
 }
 if(now>=32*b+.38){finishDance(g);return}
 raf=requestAnimationFrame(frame)
 }
 raf=requestAnimationFrame(frame)
}
function pulse(g,txt,d,lit=true){
 let f=$('flash');f.textContent=txt;g.flash=ctx.currentTime-g.t+Math.min(.37,g.b*.68);
 f.animate?.([{opacity:.5,scale:'.85'},{opacity:1,scale:'1'}],{duration:120});
 if(lit)document.querySelectorAll('.target')[d]?.animate?.([{opacity:1,filter:'brightness(2.4)'},{opacity:.6,filter:'none'}],{duration:230})
}
function judge(g,d,now){
 if(now< -g.window||now>32*g.b||now-g.last<.085)return null;
 g.last=now;let n=g.notes.filter(n=>!n.state&&n.d===d&&Math.abs(now-n.n*g.b)<=g.window).sort((a,b)=>Math.abs(now-a.n*g.b)-Math.abs(now-b.n*g.b))[0];
 if(!n){g.combo=0;g.bad++;return {msg:'방향과 박을 봐요'}}
 let delta=now-n.n*g.b,precise=Math.abs(delta)<=g.window*.5;
 n.state=precise?'perfect':'good';g[n.state]++;g.err.push(Math.round(1000*delta));g.best=Math.max(g.best,++g.combo);
 return {n,msg:precise?'딱 맞았어요!':delta>0?'조금 늦어요':'조금 빨라요'}
}
function hit(d){
 let g=game;if(!g||!way)return;let res=judge(g,d,ctx.currentTime-g.t);if(!res)return;
 if(res.n)res.n.el.hidden=true;$('chain').textContent=g.combo;$('points').textContent=100*g.perfect+65*g.good;pulse(g,res.msg,d,!!res.n)
}
app.addEventListener('pointerdown',e=>{let p=e.target.closest('[data-pad]');if(p&&way===2){e.preventDefault();hit(+p.dataset.pad)}});
window.addEventListener('keydown',e=>{let d=['ArrowLeft','ArrowDown','ArrowUp','ArrowRight'].indexOf(e.key);if(game&&way===2&&d>=0){e.preventDefault();if(!e.repeat)hit(d)}});
const accuracy=g=>Math.round(100*(g.perfect+g.good*.7)/(g.notes.length+g.bad*.5));
const nextTier=(l,p)=>Math.max(0,Math.min(2,l+(p>=85?1:p<55?-1:0)));
function feedback(h){return !h.hits?'먼저 새싹 단계에서 화살표가 선에 닿는 순간을 찾아요.':h.ms>55?'조금 늦는 편이에요. 다음 박을 미리 상상해 봐요.':h.ms< -55?'조금 빠른 편이에요. 반주의 큰북 소리를 더 기다려요.':h.p<70?'박은 잘 맞아요. 다음 방향을 조금 먼저 살펴봐요.':'안정적인 박자예요. 반주 속 작은 소리도 들어 봐요.'}
function finishDance(g){
 stop();let m=metrics(),p=accuracy(g),h={p,hits:g.err.length,ms:Math.round(g.err.reduce((a,b)=>a+b,0)/(g.err.length||1)),combo:g.best,level:g.l,way,tune};
 if(way){m.history.push(h);m.history=m.history.slice(-20);if(choice<0)m.level=nextTier(g.l,p)}else m.practices++;
 save();reportChange();
 shell('댄스 파도','<h2 class="maintext">'+(way?(p>=85?'파도 위의 리듬왕!':p>=55?'리듬을 타고 있어요!':'한 곡 끝까지 도전했어요'):'한 곡 완주!')+'</h2>'+face(data.me,87).replace('<svg ','<svg style="margin:auto" ')+(way?stats3([p+'%',h.combo+'회',h.hits?h.ms+' ms':'–'],['정확도','최고 연속','평균 시차'])+'<p>딱 맞음 '+g.perfect+' · 근접 '+g.good+' · 놓침 '+(g.notes.length-h.hits)+' · 빗나감 '+g.bad+'</p><p class="hint">'+feedback(h)+' '+(choice<0?'다음 자동 단계는 '+tier[m.level]+'이에요.':'')+'</p>':'<p>몸으로 따라 하기 '+m.practices+'곡 완료 · 동작은 채점하지 않아요.</p>')+'<div class="row">'+btn('모드 선택','dance')+btn('내 기록','stats')+btn('다시 시작','startDance','primary')+'</div>');cheers()
}
const stats3=(a,b)=>'<div class="statline">'+a.map((v,i)=>'<div><b>'+v+'</b>'+b[i]+'</div>').join('')+'</div>';
function personal(){
 stop();mode=-2;let m=metrics(),h=m.history.at(-1);
 shell('내 리듬 기록',stats3([total()+'/9',m.practices+'곡',h?Math.max(...m.history.map(x=>x.p))+'%':'–'],['모은 별','몸으로 완주','최근 최고'])+'<div>'+[...spots.slice(0,3),'메아리 듣기'].map((s,i)=>'<div class="records"><span>'+s+'</span><span>'+m.correct[i]+' / '+m.tries[i]+'회 성공</span></div>').join('')+'</div>'+(h?'<p>'+feedback(h)+'</p><div class="report"><table><thead><tr><th>최근 곡</th><th>단계</th><th>정확도</th><th>시차</th><th>연속</th></tr></thead><tbody>'+m.history.slice(-10).reverse().map(x=>'<tr><td>'+songs[x.tune]+' · '+styles[x.way]+'</td><td>'+tier[x.level]+'</td><td>'+x.p+'%</td><td>'+(x.hits?x.ms+' ms':'–')+'</td><td>'+x.combo+'</td></tr>').join('')+'</tbody></table></div><p class="hint">시차는 맞힌 동작의 평균이에요. 음수는 빠르게, 양수는 늦게 반응했어요. 기기와 이어폰의 지연도 영향을 줘요.</p>':'<p class="hint">기울이기나 방향 패드를 끝내면 정확도와 박자 분석이 나와요.</p>')+'<div class="row">'+btn('댄스 파도','dance','primary')+btn('우리 반','room')+'</div>')
}
