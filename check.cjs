const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
let source=['game.js','dance.js','room.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n')
const storage={},nodes={},document={getElementById:id=>nodes[id]??={addEventListener(){},style:{},insertAdjacentHTML(){},remove(){}},querySelectorAll:()=>[],addEventListener(){}}
const audio=[],param={setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}}
const mock=()=>({connect(){},disconnect(){},start(t){audio.push(t)},stop(){},frequency:param,gain:param})
class Ctx{state='running';currentTime=0;sampleRate=44100;createBuffer(){return {getChannelData(){return new Float32Array(40)}}}createGain=mock;createOscillator=mock;createBufferSource=mock;createBiquadFilter=mock;createMediaStreamSource=mock;createScriptProcessor=mock}
const timers=[];let stopped=0
let setup=()=>vm.createContext({document,crypto:require('node:crypto').webcrypto,location:{hash:''},clearTimeout(){},cancelAnimationFrame(){},window:{matchMedia(){return {matches:true}},scrollTo(){},addEventListener(){},AudioContext:Ctx,isSecureContext:true},navigator:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){stopped++}}]})}},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},setInterval(){},clearInterval(){},setTimeout(f){timers.push(f)},assert,console,audio,stopped:()=>stopped,flush(){while(timers.length)timers.shift()()}})
const tests=`
(async()=>{
for(let t=0;t<2;t++)for(let l=0;l<3;l++){
 const notes=chart(l,t),g={notes,b:60/[80,96,112][l],last:-10,bad:0,combo:0,best:0,err:[],perfect:0,good:0,window:.16};
 assert.equal(notes.length,[16,28,40][l]);for(let n of notes){assert.ok(judge(g,n.d,n.n*g.b)?.n);assert.equal(judge(g,n.d,n.n*g.b+.02),null)}
 assert.equal(accuracy(g),100);assert.equal(g.best,notes.length);assert.equal(judge(g,0,33*g.b),null);
}
assert.equal(nextTier(0,86),1);assert.equal(nextTier(2,40),1);assert.equal(nextTier(2,100),2);assert.equal(tiltDir(12,0,0),3);assert.equal(tiltDir(-15,0,0),0);assert.equal(tiltDir(0,13,0),1);assert.equal(tiltDir(0,-15,0),2);
let code=newCode();assert.ok(isCode(code));session=makeRoom(false,code,17);const sample=report();assert.ok(valid(sample,code));assert.ok(!valid({...sample,no:104},code));assert.ok(!valid(sample,'2222'));assert.ok(!valid({...sample,delta:'bad'},code));session=null;
console.log('6 charts, 168 hits, duplicate inputs, level change, tilt, classroom report validation OK')
assert.equal(total(),0);assert.equal(seq(6).filter(open).length,2);assert.match(app.innerHTML,/리듬 기차/);
await dispatch('avatar');await dispatch('me0');assert.equal(data.me,0);
let runs=0;
for(let l=0;l<3;l++){
 for(let k=0;k<100;k++){
  const q=make(1,l);assert.equal(new Set(q.choices).size,3);assert.equal(q.p,q.choices[q.answer]);assert.equal(gapEvents(q)[4],4+q.gap+q.shift);assert.equal(Math.sign(q.shift),q.answer-1);runs++
 }
 for(let p of patterns[l]){
  let b=60/[80,92,100][l],hits=onsets(p),a=seq(330).map(j=>({t:j*.01,v:hits.some(x=>j*.01>=.5+b*x+.08&&j*.01<.5+b*x+.2)?.25:.002}));
  let d=detect(a,b,.5,.5+4*b);assert.ok(score(p,d)[0],p+' '+d);assert.ok(!score(p,[])[0]);assert.ok(!score(p,d.slice(1))[0]);let bad=d.slice();bad[1]+=.55;assert.ok(!score(p,bad)[0]);assert.equal(detect(a.map(e=>({...e,v:.13})),b,.5,.5+4*b).length,0)
 }
}
console.log('question sets / gaps',runs,'synthetic voice patterns',patterns.flat().length);
for(let m=0;m<3;m++)for(let l=0;l<3;l++){
 enter(m,l);if(m===2)await dispatch('alt');answer(question.answer);assert.equal(total(),m*3+l);await listen();assert.ok(busy);ctx.currentTime+=20;flush();assert.ok(heard);answer((question.answer+1)%3);assert.ok(!heard);await listen();ctx.currentTime+=20;flush();answer(question.answer);assert.ok(passed);assert.equal(total(),m*3+l+1);answer(question.answer);assert.equal(total(),m*3+l+1)
}
assert.equal(seq(6).filter(open).length,6);console.log('9 levels, wrong, retry, duplicate rewards, unlocks OK');
enter(3);assert.equal((app.innerHTML.match(/data-col=/g)||[]).length,48);await dispatch('clear');assert.ok(!data.grid.join('').includes('1'));await dispatch('cell00',{classList:{toggle(){}},setAttribute(){}});assert.equal(data.grid[0],'10000000');await play();assert.ok(busy);pause();assert.ok(!busy);flush();
enter(2,0);await mic();assert.ok(processor);pause();assert.equal(stopped(),1);assert.ok(!processor);flush();navigator.mediaDevices.getUserMedia=()=>Promise.reject(Error('denied'));await mic();assert.match(app.innerHTML,/마이크를 사용할 수 없어요/);assert.ok(!busy);await dispatch('alt');assert.ok(question.alt);await listen();home();flush();assert.equal(mode,-1);assert.ok(audio.length>50);console.log('sequencer, audio scheduling, fallback, cancellation, mic cleanup OK');
})()`
;(async()=>{await vm.runInContext(source+'\n'+tests,setup());vm.runInContext(source+"\nassert.equal(total(),9);assert.equal(data.me,0);assert.equal(data.grid[0],'10000000')",setup());let privateCtx=setup();privateCtx.localStorage={getItem(){throw Error()},setItem(){throw Error()}};vm.runInContext(source+"\nassert.ok(!saved);assert.equal(total(),0);",privateCtx);console.log('reload, blocked storage OK')})().catch(e=>{console.error(e);process.exitCode=1})
