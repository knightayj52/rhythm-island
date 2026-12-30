'use strict';
let session=null,peerLib=null,solo=data;
const targets=['자유 탐험','댄스 파도','리듬 기차','사라진 음악','리듬 메아리','자유 합주'];
const isCode=s=>typeof s==='string'&&/^[2-9A-HJ-NP-Z]{8}$/.test(s);
const newCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>'23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[n%32]).join('');
const roomLabel=()=>!session?'우리 반':session.teacher?'교사 화면':session.no+'번 · '+(session.live?'연결됨':'우리 반');
const classTip='<p class="hint">교실에서는 이름 대신 번호를 써요. 실시간 연결에 PeerJS 중계 서비스를 사용해요. 번호와 학습 결과만 선생님 기기로 직접 보내며 녹음·영상은 보내지 않아요. 연결이 안 되면 결과 파일을 제출해요.</p>';
const norm=s=>s.trim().toUpperCase().replace(/[- ]/g,'');
const fromLink=()=>{let c=norm(location.hash.slice(1));return isCode(c)?c:''};
function room(){
 stop();mode=5;
 if(session?.teacher)return teacherView();
 if(session)return studentView();
 shell('우리 반','<h2 class="maintext">선생님이 알려 준 코드로 참여해요</h2><div class="join stage"><label>학급 코드 <input id="code" maxlength="10" autocomplete="off" placeholder="영문·숫자 8자리" value="'+fromLink()+'"></label><label>내 번호 <input id="num" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="1~99"></label></div>'+classTip+'<div class="row">'+btn('학생 참여','join','primary')+btn('파일로만 참여','offline','soft')+'</div><div>'+btn('교사 · 새 수업 열기','teach','green')+'</div>')
}
function makeRoom(teacher,code,no){
 return {teacher,code,no,live:false,info:'연결 준비 중…',peer:null,link:null,clients:new Map(),rows:new Map(),task:0,timer:0}
}
function report(){
 const m=metrics(),h=m.history.at(-1);
 return {v:2,code:session.code,no:session.no,stars:total(),tries:m.tries.slice(),wins:m.correct.slice(),dance:h?h.p:-1,delta:h&&h.hits?h.ms:null,combo:h?h.combo:0,practice:m.practices}
}
const within=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
function valid(r,code){
 return r?.v===2&&r.code===code&&isCode(code)&&within(r.no,1,99)&&within(r.stars,0,9)&&within(r.dance,-1,100)&&within(r.combo,0,40)&&within(r.practice,0,99999)&&(r.delta===null||within(r.delta,-400,400))&&[r.tries,r.wins].every(a=>Array.isArray(a)&&a.length===4&&a.every(n=>within(n,0,99999)))&&r.wins.every((n,i)=>n<=r.tries[i])
}
function reportChange(){
 if(session&&!session.teacher&&session.link?.open&&session.live)session.link.send({kind:'result',r:report()})
}
function setInfo(s,msg,live=false){
 if(s!==session)return;
 s.live=live;s.info=msg;if($('connection'))$('connection').textContent=msg;
 if(mode===-1){let b=document.querySelector('[data-act="room"]');if(b)b.textContent=roomLabel()}
}
function loadPeer(){
 if(window.Peer)return Promise.resolve(window.Peer);
 if(!peerLib)peerLib=new Promise((resolve,reject)=>{
 let script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';script.referrerPolicy='no-referrer';
 script.onload=()=>window.Peer?resolve(window.Peer):reject();script.onerror=reject;document.head.append(script)
 }).catch(e=>{peerLib=null;throw e});return peerLib
}
function connectStudent(s,c){
 s.link=c;c.on('open',()=>{if(s===session)c.send({kind:'hello',no:s.no})});
 c.on('data',m=>{
 if(s!==session||c!==s.link)return;
 if(m?.kind==='busy'){clearTimeout(s.timer);setInfo(s,'이미 사용 중인 번호예요. 나간 후 다른 번호로 참여해요.');s.busy=true}
 if(m?.kind==='task'&&within(m.task,0,5)){
 clearTimeout(s.timer);s.task=m.task;setInfo(s,'선생님과 연결됨 · '+targets[s.task],true);reportChange();
 if($('lesson'))$('lesson').textContent=targets[s.task]+' 시작';if(mode!==5)toast('우리 반 활동 · '+targets[s.task])
 }
 });
 c.on('close',()=>{if(c===s.link&&!s.busy)setInfo(s,'연결 종료 · 다시 연결하거나 파일로 제출해요.')});
 c.on('error',()=>{if(c===s.link)setInfo(s,'연결 실패 · 파일로 제출할 수 있어요.')})
}
function acceptStudent(s,c){
 let no=null;
 c.on('data',m=>{
 if(session!==s||!c.open)return;
 if(!no&&m?.kind==='hello'&&within(m.no,1,99)){
 if(s.clients.get(m.no)?.open){c.send({kind:'busy'});setTimeout(()=>c.close(),800);return}
 no=m.no;s.clients.set(no,c);c.send({kind:'task',task:s.task});refreshTable()
 }else if(no&&s.clients.get(no)===c&&m?.kind==='result'&&m.r?.no===no&&valid(m.r,s.code)){
 s.rows.set(no,m.r);refreshTable()
 }
 });
 function end(){if(s===session&&s.clients.get(no)===c){s.clients.delete(no);refreshTable()}}
 c.on('close',end);c.on('error',end)
}
async function connectRoom(s){
 const generation=s.gen=(s.gen||0)+1;
 s.busy=false;s.link=null;s.peer?.destroy();s.clients.clear();clearTimeout(s.timer);
 setInfo(s,'교실 연결 중…');
 const current=()=>session===s&&s.gen===generation;
 const fail=()=>{if(current()&&!s.live&&!s.busy)setInfo(s,'연결이 어려워요. 학급 코드와 네트워크를 확인하거나 파일로 진행해요.')};
 s.timer=setTimeout(fail,12000);
 try{
 let PeerType=await loadPeer();if(!current())return;
 let id='ri02-'+s.code,p=s.peer=new PeerType(s.teacher?id:undefined,{debug:0,secure:true});
 p.on('open',()=>{if(!current())return;
 if(s.teacher){clearTimeout(s.timer);setInfo(s,'실시간 교실 열림 · 이 탭을 유지하세요.',true)}
 else connectStudent(s,p.connect(id,{reliable:true,serialization:'json'}))
 });
 p.on('connection',c=>{if(current()&&s.teacher)acceptStudent(s,c);else c.close()});
 p.on('error',e=>{if(current()&&!s.busy){clearTimeout(s.timer);setInfo(s,e.type==='peer-unavailable'?'선생님 교실을 찾을 수 없어요. 코드를 확인해요.':'실시간 연결 불가 · 파일로 진행할 수 있어요.')}});
 p.on('disconnected',()=>{if(current()&&!s.busy)setInfo(s,'신호 연결 종료 · 재연결할 수 있어요.')})
 }catch{fail()}
}
function joinRoom(offline){
 let code=norm($('code').value),no=Number($('num').value);
 if(!isCode(code)||!within(no,1,99)){toast('코드 8자리와 번호 1~99를 확인해요.');return}
 solo=data;key=initialKey+':'+code+':'+no;data={me:1,done:Array(9).fill(0),bpm:92,grid:defaults.slice()};
 try{let d=JSON.parse(localStorage.getItem(key));if(d?.done?.length===9&&d.grid?.length===6&&d.grid.every(a=>/^[01]{8}$/.test(a))&&within(d.me,0,5))data=d}catch{}
 save();session=makeRoom(false,code,no);if(offline)session.info='파일 제출 모드 · 선생님에게 결과 파일을 보내세요.';
 room();if(!offline)connectRoom(session)
}
function studentView(){
 let s=session;
 shell('우리 반 · '+s.no+'번','<p class="code">'+s.code+'</p><div class="stage">'+face(data.me,78)+'<p id="connection" class="status" role="status">'+s.info+'</p></div><div class="row">'+btn(targets[s.task]+' 시작','task','primary','id="lesson"')+btn('내 기록','stats')+'</div><p class="hint">이 기기에서 같은 학급 코드와 번호로 다시 들어오면 기록을 이어 가요. 다 마치면 우리 반에서 나가세요.</p><div class="row">'+btn('결과 파일 저장','export','green')+btn('다시 연결','retry')+btn('우리 반 나가기','leave')+'</div>')
}
function teacherView(){
 let s=session;
 shell('교사 화면','<div><p>학급 코드</p><div class="code">'+s.code+'</div><div class="row">'+btn('학생 링크 복사','invite','soft tiny')+btn('재연결','retry','tiny')+'</div></div><p id="connection" class="status" role="status">'+s.info+'</p><div class="row"><select aria-label="우리 반 활동" id="subject">'+targets.map((t,i)=>'<option value="'+i+'" '+(s.task===i?'selected':'')+'>'+t+'</option>').join('')+'</select>'+btn('활동 안내','assign','primary')+'</div><div id="roster"></div><div class="row">'+btn('결과 파일 모으기','import','soft')+'<input hidden id="files" type="file" multiple accept=".json,application/json">'+btn('CSV 저장','csv','green')+btn('수업 종료','end')+'</div><p class="hint">이 탭에서만 모아 봅니다. 새로고침이나 종료 전에 CSV로 저장하세요. 접속이 막히면 같은 코드로 파일 참여 후 결과 파일을 모아 주세요.</p>',true);
 refreshTable();$('files').onchange=importFiles
}
const rowItems=r=>[r.no,r.stars,...r.wins.map((n,i)=>n+'/'+r.tries[i]),r.practice,r.dance<0?'–':r.dance+'%',r.delta??'–',r.combo];
const labels=['번호','별','기차','빈 박','목소리','듣기','완주','댄스','시차(ms)','연속'];
const sorted=s=>[...s.rows.values()].sort((a,b)=>a.no-b.no);
function refreshTable(){
 let s=session;if(!s?.teacher||!$('roster'))return;let rows=sorted(s),scores=rows.filter(r=>r.dance>=0);
 $('roster').innerHTML=stats3([s.clients.size+'명',rows.length+'명',scores.length?Math.round(scores.reduce((n,r)=>n+r.dance,0)/scores.length)+'%':'–'],['연결 중','결과 수신','댄스 평균'])+(rows.length?'<div class="report"><table><thead><tr>'+labels.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+rowItems(r).map((t,i)=>'<td>'+(!i&&s.clients.has(r.no)?'🟢 ':'')+t+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p class="hint">성공 / 시도 · 완주는 몸으로 따라 한 곡 수 · 댄스는 최근 한 곡</p>':'<p class="hint">학생이 참여하면 이곳에 번호와 결과가 나타납니다.</p>')
}
async function importFiles(e){
 let s=session,added=0,bad=0;
 for(let f of e.target.files){try{if(f.size>5000)throw Error();let r=JSON.parse(await f.text());if(!valid(r,s.code)||s.clients.has(r.no))throw Error();s.rows.set(r.no,r);added++}catch{bad++}}
 if(s===session){e.target.value='';refreshTable();toast(added+'명 반영 · 형식 오류, 다른 반 또는 실시간 접속 중 '+bad+'건 제외')}
}
function download(name,str,type){let a=document.createElement('a'),u=URL.createObjectURL(new Blob([str],{type}));a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000)}
function leaveRoom(){
 let s=session;session=null;clearTimeout(s.timer);s.peer?.destroy();if(!s.teacher){key=initialKey;data=solo}home()
}
async function handleExtra(a,b){
 if(a==='dance')danceMenu();
 else if(a.startsWith('way')){way=+a[3];danceMenu()}
 else if(a.startsWith('tier')){choice=+a[4]-1;danceMenu()}
 else if(a==='startDance')await beginDance();
 else if(a==='stats')personal();
 else if(a==='room')room();
 else if(a==='teach'){session=makeRoom(true,newCode(),0);room();connectRoom(session)}
 else if(a==='join'||a==='offline')joinRoom(a==='offline');
 else if(a==='leave')leaveRoom();
 else if(a==='end'){if(confirm('저장하지 않은 수업 결과가 사라집니다. 수업을 종료할까요?'))leaveRoom()}
 else if(a==='retry')connectRoom(session);
 else if(a==='task'){if(session.task===0)home();else if(session.task===1)danceMenu();else enter(session.task-2)}
 else if(a==='export')download('rhythm-'+session.code+'-'+session.no+'.json',JSON.stringify(report()),'application/json');
 else if(a==='import')$('files').click();
 else if(a==='invite'){
 let url=location.origin+location.pathname+'#'+session.code;
 try{await navigator.clipboard.writeText(url);toast('학생용 링크를 복사했어요.')}catch{prompt('학생용 링크를 복사해 주세요.',url)}
 }
 else if(a==='assign'){let s=session;s.task=+$('subject').value;s.clients.forEach(c=>{if(c.open)c.send({kind:'task',task:s.task})});toast(s.clients.size+'명에게 안내 · '+targets[s.task])}
 else if(a==='csv'){if(!session.rows.size)toast('먼저 학생 결과를 모아 주세요.');else download('rhythm-'+session.code+'.csv','\ufeff'+[labels,...sorted(session).map(rowItems)].map(r=>r.map(x=>String(x).replace('/','회 성공 / 시도 ')).join(',')).join('\r\n'),'text/csv;charset=utf-8')}
 else return false;
 return true
}
if(fromLink())room();else home();
