'use strict';
const $=id=>document.getElementById(id),R=TownRules,origin='https://yongvit-xo-room-service.yongvits.chatgpt.site',colors=['#386f56','#c36c4e','#7863a8','#317f9e'];
function el(tag,className,text){const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n}
function money(n){return new Intl.NumberFormat('th-TH').format(n)}
let renderedOffline=false;
let mode='solo',session=null,view=null,busy=false,animating=false,motionId=0,generation=0,pollTimer=null,rosterTimer=null,flight=null,failures=0,toastTimer=null,visualPositions=null,lastOnline=0,clockTimer=null;
let playerKey=localStorage.getItem('mushroom-town-player-v1');if(!/^[a-f0-9-]{32,80}$/i.test(playerKey||'')){playerKey=crypto.randomUUID();localStorage.setItem('mushroom-town-player-v1',playerKey)}
$('nickname').value=localStorage.getItem('mushroom-town-name')||localStorage.getItem('ox-name')||'';
function toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,5000)}
async function api(op,data){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);try{const res=await fetch(origin+'/v2/town/'+op,{method:data?'POST':'GET',credentials:'omit',cache:'no-store',headers:data?{'Content-Type':'application/json',Authorization:'Bearer '+playerKey}:{},...(data?{body:JSON.stringify(data)}:{}),signal:controller.signal});let body;try{body=await res.json()}catch{throw Error('เซิร์ฟเวอร์ยังไม่พร้อม กรุณาลองใหม่')};if(!res.ok){const e=Error(body.error||'ติดต่อเซิร์ฟเวอร์ไม่ได้');e.status=res.status;throw e}return body}finally{clearTimeout(timer)}}
function payload(extra={}){return {...session,...extra}}
function remember(){if(session)localStorage.setItem('mushroom-town-session-v1',JSON.stringify(session));else localStorage.removeItem('mushroom-town-session-v1')}
function connection(message){$('connection').textContent=message}
function setMode(next){if(busy)return;mode=next;for(const m of ['solo','online'])$('mode-'+m).setAttribute('aria-pressed',m===mode?'true':'false');$('count-wrap').hidden=mode!=='solo';$('start-solo').hidden=mode!=='solo';$('online-note').hidden=mode!=='online';$('room-section').hidden=mode!=='online';if(mode==='online')refreshRooms()}
function schedule(delay){clearTimeout(pollTimer);if(session&&!document.hidden)pollTimer=setTimeout(poll,delay??(failures?Math.min(8000,800*2**(failures-1)):view?.game?.status==='playing'?650:1800))}
async function join(room){if(busy)return;busy=true;generation++;const g=generation;const name=$('nickname').value.trim().slice(0,24)||'ผู้เล่น';localStorage.setItem('mushroom-town-name',name);const next={room,...(room==='solo'?{match:crypto.randomUUID()}: {})};connection('กำลังเข้าห้อง…');$('start-solo').disabled=true;try{const data=await api(room==='solo'?'solo':'join',{...next,name,limit:Number($('rounds').value),count:Number($('count').value)});if(g!==generation)return;session=next;remember();failures=0;lastOnline=Date.now();await receive(data);schedule(300)}catch(e){toast(e.message||'เข้าห้องไม่สำเร็จ');connection('เข้าห้องไม่ได้')}finally{busy=false;$('start-solo').disabled=false;render()}}
async function poll(){const active=session;if(!active||document.hidden||busy)return;const g=generation;if(flight?.session===active)return flight.promise;const current={session:active,promise:null};flight=current;current.promise=(async()=>{try{const data=await api('poll',{...active});if(g!==generation||active!==session||busy)return;failures=0;lastOnline=Date.now();await receive(data)}catch(e){if(g!==generation||active!==session)return;failures++;if(e.status===401){clearSession();toast(e.message)}else{connection('กำลังเชื่อมต่อใหม่…');render()}}finally{if(flight===current)flight=null;if(g===generation&&active===session)schedule()}})();return current.promise}
async function action(type){if(busy||animating||!view||!session)return;busy=true;const g=generation;render();try{const data=await api('action',payload({action:type,id:crypto.randomUUID(),epoch:view.epoch,revision:view.revision}));if(g===generation){lastOnline=Date.now();failures=0;await receive(data)}}catch(e){if(g===generation){toast(e.message||'ส่งคำสั่งไม่สำเร็จ');if(e.status===401)clearSession();else{connection('กำลังดึงกระดานล่าสุด…');lastOnline=0}}}finally{if(g===generation){busy=false;render();schedule(0)}}}
async function receive(next){if(view?.epoch===next.epoch&&next.revision<view.revision)return;if(view&&JSON.stringify(next)===JSON.stringify(view)){connection(next.solo?'เล่นกับคอม':'ออนไลน์ · ห้อง '+session.room);if(renderedOffline)render();return;}const old=view;view=next;connection(next.solo?'เล่นกับคอม':'ออนไลน์ · ห้อง '+session.room);const movement=next.game?.lastMove,changed=old?.game&&movement&&old.game.lastMove?.id!==movement.id&&old.epoch===next.epoch;const nonce=++motionId;visualPositions=null;animating=false;if(changed&&!matchMedia('(prefers-reduced-motion: reduce)').matches){animating=true;visualPositions=Object.fromEntries(next.game.players.map(p=>[p.seat,p.seat===movement.seat?movement.from:p.position]));render();for(let step=1;step<=movement.steps;step++){await new Promise(resolve=>setTimeout(resolve,85));if(nonce!==motionId)return;visualPositions[movement.seat]=(movement.from+step)%20;drawBoard()}visualPositions=null;animating=false}render();
if(old?.game && next.game && old.epoch===next.epoch) {
  next.game.owners.forEach((owner,i) => {
    if(owner!==null && old.game.owners[i]!==owner) {
      const player=next.game.players.find(p=>p.seat===owner);
      if(player) celebratePurchase(i,player);
    }
  });
}}
function render(){renderedOffline=Date.now()-lastOnline>15000;const waiting=!!session&&view&&!view.game,playing=!!session&&!!view?.game;$('setup').hidden=waiting||playing;$('waiting').hidden=!waiting;$('match').hidden=!playing;if(waiting)renderWaiting();if(playing)renderMatch();}
function renderWaiting(){$('waiting-title').textContent='ห้อง '+session.room;$('waiting-meta').textContent=view.members.length+'/4 คน · '+view.limit+' รอบ · เงินเริ่มต้น 1,500';$('waiting-players').replaceChildren(...[0,1,2,3].map(seat=>{const m=view.members.find(p=>p.seat===seat),card=el('div','waiting-player');card.style.setProperty('--seat',colors[seat]);card.append(m ? avatar(seat) : el('span','avatar',seat+1));const text=el('div');text.append(el('strong','',m?m.name+(seat===view.you?' · คุณ':''):'รอเพื่อน'),el('small','',m?(m.ready?'พร้อมแล้ว':'ยังไม่พร้อม')+(view.host===seat?' · เจ้าของห้อง':''):'ที่นั่งว่าง'));card.append(text);return card}));const me=view.members.find(p=>p.seat===view.you);$('ready').textContent=me?.ready?'ยกเลิกความพร้อม':'พร้อมเล่น';$('ready').disabled=busy||Date.now()-lastOnline>15000;$('start-room').hidden=view.you!==view.host;$('start-room').disabled=busy||view.members.length<2||!view.members.every(p=>p.ready);}
function coords(i){if(i<=5)return [6,6-i];if(i<=10)return [11-i,1];if(i<=15)return [1,i-9];return [i-14,6]}
function art(index) {
  const icon = el('span', 'town-art-icon');
  icon.setAttribute('aria-hidden', 'true');
  icon.style.backgroundPosition = (index % 6 * 20) + '% ' + (Math.floor(index / 6) * 100 / 3) + '%';
  return icon;
}
const animalNames = ['กบ', 'จิ้งจอก', 'แมว', 'เพนกวิน'];
function avatar(seat) {
  const badge = el('span', 'avatar');
  badge.append(art(20 + seat));
  badge.setAttribute('aria-label', animalNames[seat] + ' ผู้เล่น ' + (seat + 1));
  return badge;
}
function drawBoard() {
  const board = $('board'), s = view.game;
  for (const [i,tile] of R.tiles.entries()) {
    let button = board.querySelector('[data-tile="' + i + '"]');
    if (!button) {
      button = el('button','tile');
      button.dataset.tile = i;
      const [row,col] = coords(i);
      button.style.gridArea = row + ' / ' + col;
      button.style.setProperty('--group', ({garden:'#a8c88e',creative:'#e4aa85',market:'#baa1d1',city:'#84b9cf'})[tile.group] || '#ddc990');
      button.append(art(i), el('span','tile-name',tile.name), el('span','price'));
      button.onclick = () => showTile(i);
      board.append(button);
    }
    const owner = s.owners[i], landlord = s.players.find(p => p.seat === owner);
    button.classList.toggle('owned', !!landlord);
    button.classList.toggle('here', s.players.some(p => p.seat === view.you && !p.out && (visualPositions?.[p.seat] ?? p.position) === i));
    button.style.setProperty('--owner', colors[owner] || 'transparent');
    button.querySelector('.price').textContent = landlord ? '⚑ ' + (owner + 1) : tile.price ? money(tile.price) : ({start:'+200',bonus:'+120',tax:'−90',event:'โอกาส',rest:'พักใจ'})[tile.type];
    button.setAttribute('aria-label', tile.name + (tile.price ? ' ราคา ' + tile.price + ' ค่าเช่า ' + tile.rent : '') + (landlord ? ' เจ้าของ ' + landlord.name : '') + ' ดูรายละเอียด');
  }
  placePawns();
}
function placePawns() {
  if (!view?.game || $('match').hidden) return;
  const board = $('board'), groups = new Map();
  for (const p of view.game.players.filter(p => !p.out)) {
    const pos = visualPositions?.[p.seat] ?? p.position;
    if (!groups.has(pos)) groups.set(pos, []);
    groups.get(pos).push(p);
  }
  const active = new Set();
  for (const [pos,players] of groups) {
    const tile = board.querySelector('[data-tile="' + pos + '"]');
    if (!tile) continue;
    players.forEach((p,j) => {
      let pawn = board.querySelector('[data-pawn="' + p.seat + '"]');
      const fresh = !pawn;
      if (fresh) {
        pawn = el('span','board-pawn');
        pawn.dataset.pawn = p.seat;
        pawn.append(art(20 + p.seat));
      }
      active.add(pawn);
      const size = Math.min(36, tile.offsetHeight * .49, (tile.offsetWidth - 3) / Math.min(2,players.length));
      const x = tile.offsetLeft + tile.offsetWidth - size - 2 - (j % 2) * size * .83;
      const y = tile.offsetTop + 1 + Math.floor(j / 2) * size * .66;
      pawn.style.width = size + 'px';
      pawn.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      if (fresh) board.append(pawn);
    });
  }
  board.querySelectorAll('.board-pawn').forEach(p => { if (!active.has(p)) p.remove(); });
}
new ResizeObserver(placePawns).observe($('board'));
function celebratePurchase(index, player) {
  const tile = $('board').querySelector('[data-tile="' + index + '"]');
  tile.animate?.(matchMedia('(prefers-reduced-motion: reduce)').matches ? [] : [
    {boxShadow:'inset 0 0 0 3px #f7be44'}, {boxShadow:'inset 0 0 0 1px transparent'}
  ], {duration:1200});
  const center = $('board').querySelector('.town-center');
  center.querySelector('.purchase-card')?.remove();
  const card = el('div','purchase-card');
  card.style.setProperty('--seat', colors[player.seat]);
  card.setAttribute('role','status');
  card.append(art(index),el('strong','',R.tiles[index].name),el('small','',player.name + ' ซื้อแล้ว'));
  center.append(card);
  setTimeout(() => card.remove(), 1900);
}
function drawDice(value){const patterns={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]},dice=$('dice');dice.replaceChildren();for(const position of patterns[value||1]){const pip=el('span','pip');pip.style.gridRow=Math.floor(position/3)+1;pip.style.gridColumn=position%3+1;dice.append(pip)}dice.setAttribute('aria-label',value?'ทอยได้ '+value:'รอทอยเต๋า');dice.classList.toggle('rolling',busy&&view.game.phase==='roll')}
function renderMatch(){const s=view.game,me=s.players.find(p=>p.seat===view.you),current=s.players[s.turn];$('match-title').textContent='เศรษฐี Mushroom Town';$('round-label').textContent='รอบ '+s.round+' / '+s.limit+(view.solo?' · เล่นกับคอม':' · ห้อง '+session.room);$('invite').hidden=view.solo||s.status==='finished';$('players').replaceChildren(...s.players.map(p=>{const card=el('div','player'+(p.seat===current.seat&&s.status==='playing'?' active':'')+(p.out?' out':''));card.style.setProperty('--seat',colors[p.seat]);card.append(avatar(p.seat),el('strong','',p.name+(p.seat===view.you?' · คุณ':'')),el('span','money',money(p.cash)+' เหรียญ'),el('small','',p.out?'ออกจากเกม':'รวม '+money(R.assets(s,p))+' · '+s.owners.filter(owner=>owner===p.seat).length+' ร้าน'+(!view.members.find(m=>m.seat===p.seat)?.connected?' · ออฟไลน์':'')));return card}));drawBoard();drawDice(s.dice);$('board-caption').textContent=s.status==='finished'?'เมืองนี้มีเจ้าของแล้ว':current.name+' กำลังสร้างเมือง';$('result').hidden=s.status!=='finished';$('action-kicker').textContent=s.status==='finished'?'UNTIL NEXT TIME':current.seat===view.you?'YOUR TURN':'ENJOY THE TOWN';let title,desc;const buttons=[];const myTurn=current.seat===view.you&&!me.out&&s.status==='playing';if(s.status==='finished'){title=s.winners.includes(view.you)?'คุณเป็นเศรษฐีของเมือง!':'จบการผจญภัยแล้ว';desc='ทรัพย์สินรวม = เงินสด + ราคาซื้อที่ดิน';$('scores').replaceChildren(...s.scores.map((p,i)=>{const row=el('div','score');row.append(el('span','',(i+1)+'. '+p.name+(p.out?' · ออกแล้ว':'')),el('strong','',money(p.score)));return row}));$('rematch').hidden=view.you!==view.host;$('rematch').disabled=busy}else if(me.out){title='พักชมเมืองของเพื่อน';desc='คุณออกจากกระดานนี้แล้ว รอผลสรุปหรือกลับหน้าเลือกเกมได้'}else if(!myTurn){title='ตาของ '+current.name;desc=current.bot?'คู่ซ้อมกำลังวางแผน…':'รอเพื่อนทอยเต๋าหรือตัดสินใจซื้อที่ดิน'}else if(s.phase==='roll'){title='ตาคุณแล้ว ไปไหนดี?';desc='ทอยเต๋าแล้วพาตัวเดินสำรวจเมือง';buttons.push(['roll','ทอยเต๋า','primary'])}else if(s.phase==='buy'){const tile=R.tiles[s.offer];title='เป็นเจ้าของ '+tile.name+'?';desc='ราคา '+money(tile.price)+' · ค่าเช่า '+money(tile.rent)+' เหรียญ';buttons.push(['buy','ซื้อ '+money(tile.price),'primary',me.cash<tile.price],['pass','ผ่าน','secondary']);if(me.cash<tile.price)desc+=' · เงินสดไม่พอซื้อ'}else{title='เดินมาถึง '+R.tiles[me.position].name;desc=s.log[0]?.text||'พร้อมส่งตาให้เพื่อนแล้ว';buttons.push(['end','จบตา','primary'])}if(busy)desc='กำลังยืนยันกับเซิร์ฟเวอร์…';else if(animating)desc='กำลังเดินชมเมือง…';else if(Date.now()-lastOnline>15000)desc='กำลังเชื่อมต่อใหม่ กรุณารอสักครู่';$('action-title').textContent=title;$('action-desc').textContent=desc;$('actions').replaceChildren(...buttons.map(([type,label,cls,disabled])=>{const b=el('button',cls,label);b.disabled=busy||animating||disabled||Date.now()-lastOnline>15000;b.onclick=()=>action(type);return b}));$('log').replaceChildren(...s.log.slice(0,7).map(e=>el('li','',e.text)));updateClock()}
function updateClock(){const s=view?.game;$('turn-clock').textContent=s?.status==='playing'?'เหลือ '+Math.max(0,Math.ceil((s.deadline-Date.now())/1000))+' วิ.':''}
function showTile(i){const tile=R.tiles[i],s=view.game;const area=$('tile-detail');area.replaceChildren(art(i));area.append(el('h2','',tile.name));if(tile.type==='property'){const owner=s.owners[i],ownerName=owner===null?'ยังไม่มีเจ้าของ':s.players.find(p=>p.seat===owner)?.name;area.append(el('p','','ราคา '+money(tile.price)+' เหรียญ\nค่าเช่า '+money(tile.rent)+' เหรียญ'),el('p','','เจ้าของ: '+ownerName))}else area.append(el('p','',({start:'ผ่านจุดเริ่ม รับ 200 เหรียญ',event:'สุ่มเหตุการณ์จากเมือง มีทั้งรายรับและรายจ่าย',tax:'จ่ายค่าดูแลเมือง 90 เหรียญ',bonus:'รับเงินโบนัส 120 เหรียญ',rest:'พักใจที่สวน ไม่มีค่าใช้จ่าย'})[tile.type]));$('tile-dialog').showModal()}
let rosterBusy=false;async function refreshRooms(){if(session||mode!=='online'||document.hidden||rosterBusy)return;rosterBusy=true;try{const data=await api('rooms');if(session||mode!=='online')return;connection('ออนไลน์ · ห้องอัปเดตแล้ว');$('rooms').replaceChildren(...data.rooms.map(r=>{const card=el('article','room-card');card.append(el('span','letter',r.room),el('span','occupancy',r.count+'/4 คน'));const detail=el('p','',r.players.length?r.players.map(p=>p.name).join(' · '):'ยังไม่มีใคร เปิดห้องได้เลย');detail.append(el('span','state',r.phase==='playing'?'กำลังเล่น':r.phase==='finished'?'จบกระดานแล้ว':r.count?'รอเพื่อน':'ว่าง'));card.append(detail);const b=el('button','primary',r.count?'เข้าร่วม':'เปิดห้อง');b.disabled=r.count>=4||r.phase!=='waiting'||busy;b.onclick=()=>join(r.room);card.append(b);return card}))}catch{connection('ติดต่อห้องไม่ได้');$('rooms').replaceChildren(el('p','hint','ยังติดต่อห้องไม่ได้ ลองกดอัปเดตอีกครั้ง'))}finally{rosterBusy=false}}
function clearSession(){$('board').querySelectorAll('.board-pawn,.purchase-card').forEach(n=>n.remove());generation++;motionId++;clearTimeout(pollTimer);session=null;view=null;visualPositions=null;animating=false;flight=null;busy=false;remember();connection('พร้อมเล่น');render();setMode(mode)}
async function leave(){if(busy)return;const active=session;if(!active)return;if(view?.game?.status==='playing'&&!confirm('ออกจากกระดานนี้? การออกถือว่ายอมแพ้ แต่หากเพียงเน็ตหลุดให้ปิดข้อความนี้และกลับมาเชื่อมต่อใหม่ได้'))return;busy=true;try{await api('leave',active);clearSession()}catch(e){busy=false;toast('ยังออกจากห้องไม่สำเร็จ กรุณาลองอีกครั้ง');schedule(0)}}
$('mode-solo').onclick=()=>setMode('solo');$('mode-online').onclick=()=>setMode('online');$('start-solo').onclick=()=>join('solo');$('refresh').onclick=refreshRooms;$('ready').onclick=()=>action('ready');$('start-room').onclick=()=>action('start');$('rematch').onclick=()=>action('rematch');$('leave-waiting').onclick=leave;$('leave-match').onclick=leave;$('close-dialog').onclick=()=>$('tile-dialog').close();$('close-detail').onclick=()=>$('tile-dialog').close();$('invite').onclick=async()=>{const url=new URL(location.href);url.search='';url.searchParams.set('room',session.room);try{if(navigator.share)await navigator.share({title:'เศรษฐี Mushroom Town',text:'มาเล่นห้อง '+session.room,url:url.href});else{await navigator.clipboard.writeText(url.href);toast('คัดลอกลิงก์แล้ว')}}catch(e){if(e.name!=='AbortError')toast('ส่งลิงก์หน้าเกม แล้วเลือกห้อง '+session.room)}};
function resume(){if(!document.hidden){failures=0;poll();refreshRooms()}else clearTimeout(pollTimer)}document.addEventListener('visibilitychange',resume);window.addEventListener('online',resume);rosterTimer=setInterval(refreshRooms,2500);clockTimer=setInterval(updateClock,1000);setMode('solo');const invited=new URLSearchParams(location.search).get('room');if(['A','B','C'].includes(invited))setMode('online');
try{const previous=JSON.parse(localStorage.getItem('mushroom-town-session-v1'));if(previous&&(['A','B','C'].includes(previous.room)||(previous.room==='solo'&&/^[a-f0-9-]{32,80}$/i.test(previous.match)))){session=previous;connection('กำลังกลับเข้ากระดานเดิม…');poll()}}catch{localStorage.removeItem('mushroom-town-session-v1')}
