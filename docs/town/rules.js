// Original, deliberately short property-game rules; money is fictional game currency.
const TownRules=(()=>{
 const property=(name,price,rent,group,icon)=>({type:'property',name,price,rent,group,icon});
 const tiles=[{type:'start',name:'จุดเริ่มต้น',icon:'flag'},property('คาเฟ่เห็ด',140,35,'garden','coffee'),property('ร้านดอกไม้',160,40,'garden','leaf'),{type:'event',name:'โอกาสใหม่',icon:'spark'},property('ร้านหนังสือ',180,45,'garden','book'),{type:'bonus',name:'เทศกาล',icon:'gift'},property('สตูดิโอวาด',200,50,'creative','brush'),property('ร้านเกม',220,55,'creative','game'),{type:'tax',name:'ซ่อมเมือง',icon:'tool'},property('ห้องดนตรี',240,60,'creative','music'),{type:'rest',name:'สวนพักใจ',icon:'tree'},property('เบเกอรี',260,65,'market','cake'),{type:'event',name:'ข่าวจากเมือง',icon:'spark'},property('ตลาดคราฟต์',280,70,'market','shop'),property('ร้านของเล่น',300,75,'market','gift'),{type:'bonus',name:'งานสร้างสรรค์',icon:'brush'},property('โรงหนัง',320,80,'city','film'),{type:'tax',name:'ดูแลชุมชน',icon:'tool'},property('แกลเลอรี',340,85,'city','picture'),property('Mushroom HQ',360,90,'city','mushroom')];
 const events=[['ได้งานออกแบบใหม่',120],['ขายผลงานสำเร็จ',100],['ได้รับเงินสนับสนุน',140],['ซ่อมอุปกรณ์',-80],['จัดนิทรรศการ',-60],['เดินทางไปดูงาน',-40]];
 const fail=message=>{const e=Error(message);e.status=409;throw e};
 function log(s,text){s.log=[{id:++s.logSeq,text},...s.log].slice(0,24)}
 function assets(s,p){return p.cash+s.owners.reduce((sum,owner,i)=>sum+(owner===p.seat?tiles[i].price:0),0)}
 function finish(s){s.status='finished';s.phase='finished';s.scores=s.players.map(p=>({seat:p.seat,name:p.name,score:assets(s,p),out:p.out})).sort((a,b)=>Number(a.out)-Number(b.out)||b.score-a.score);const best=s.scores[0].score;s.winners=s.scores.filter(p=>!p.out&&p.score===best).map(p=>p.seat);log(s,'จบเกม · นับเงินสดรวมมูลค่าที่ดิน');}
 function advance(s,now){const living=s.players.filter(p=>!p.out);if(living.length<=1){finish(s);return}let index=s.turn;for(let i=0;i<s.players.length;i++){index=(index+1)%s.players.length;if(index===0){if(s.round>=s.limit){finish(s);return}s.round++}if(!s.players[index].out){s.turn=index;s.phase='roll';s.offer=null;s.deadline=now+90000;return}}finish(s)}
 function release(s,p){s.owners=s.owners.map(owner=>owner===p.seat?null:owner)}
 function charge(s,p,amount,creditor){const worth=assets(s,p),paid=Math.min(worth,amount);for(let i=0;p.cash<paid&&i<tiles.length;i++)if(s.owners[i]===p.seat){s.owners[i]=null;p.cash+=tiles[i].price;log(s,p.name+' ขาย '+tiles[i].name+' คืนธนาคาร')};p.cash-=paid;if(creditor)creditor.cash+=paid;if(worth<amount){p.out=true;p.cash=0;release(s,p);log(s,p.name+' ล้มละลาย ออกจากกระดาน')}return paid}
 function newGame(members,limit=5,now=Date.now()){return {status:'playing',players:members.map(m=>({seat:m.seat,name:m.name,bot:!!m.bot,cash:1500,position:0,out:false})),owners:Array(20).fill(null),turn:0,round:1,limit:[5,10,15].includes(limit)?limit:5,phase:'roll',offer:null,dice:null,lastMove:null,deadline:now+90000,log:[],logSeq:0,winners:[],scores:[]}}
 function action(source,type,seat,input={},random={dice:1,event:0},now=Date.now()){
 const s=structuredClone(source);if(s.status!=='playing')fail('กระดานนี้จบแล้ว');const p=s.players.find(p=>p.seat===seat);if(!p||p.out)fail('คุณไม่ได้อยู่ในกระดานนี้');
 if(type==='surrender'){p.out=true;p.cash=0;release(s,p);log(s,p.name+' ออกจากเกม');if(s.players.filter(p=>!p.out).length<=1)finish(s);else if(s.players[s.turn].seat===seat)advance(s,now);return s}
 if(s.players[s.turn].seat!==seat)fail('ยังไม่ใช่ตาคุณ');
 if(type==='timeout'){if(now<s.deadline)fail('ยังไม่หมดเวลาตานี้');log(s,p.name+' หมดเวลา · ผ่านตา');advance(s,now);return s}
 if(type==='roll'){
 if(s.phase!=='roll')fail('ทอยเต๋าไปแล้ว');const dice=random.dice;if(!Number.isInteger(dice)||dice<1||dice>6)fail('ค่าเต๋าไม่ถูกต้อง');const from=p.position;p.position=(from+dice)%20;s.dice=dice;s.lastMove={seat,from,to:p.position,steps:dice,id:s.logSeq+1};if(from+dice>=20){p.cash+=200;log(s,p.name+' ผ่านจุดเริ่ม รับ 200 เหรียญ')}const tile=tiles[p.position];log(s,p.name+' ทอยได้ '+dice+' · '+tile.name);s.offer=null;s.phase='end';s.deadline=now+90000;
 if(tile.type==='property'){const owner=s.owners[p.position];if(owner===null){s.offer=p.position;s.phase='buy'}else if(owner!==seat){const landlord=s.players.find(q=>q.seat===owner);const paid=charge(s,p,tile.rent,landlord);log(s,p.name+' จ่ายค่าเช่า '+paid+' ให้ '+landlord.name)}}else if(tile.type==='bonus'){p.cash+=120;log(s,'รับโบนัส 120 เหรียญ')}else if(tile.type==='tax'){charge(s,p,90);log(s,'จ่ายค่าดูแลเมือง 90 เหรียญ')}else if(tile.type==='event'){const e=events[((random.event%events.length)+events.length)%events.length];if(e[1]>0)p.cash+=e[1];else charge(s,p,-e[1]);log(s,e[0]+' '+(e[1]>0?'+':'')+e[1]+' เหรียญ')}
 if(p.out){if(s.players.filter(q=>!q.out).length<=1)finish(s);else advance(s,now)}return s}
 if(type==='buy'){if(s.phase!=='buy'||s.offer!==p.position||s.owners[p.position]!==null)fail('ไม่มีที่ดินให้ซื้อ');const tile=tiles[p.position];if(p.cash<tile.price)fail('เงินไม่พอซื้อที่ดิน');p.cash-=tile.price;s.owners[p.position]=seat;log(s,p.name+' ซื้อ '+tile.name+' '+tile.price+' เหรียญ');s.phase='end';s.offer=null;return s}
 if(type==='pass'){if(s.phase!=='buy')fail('ไม่มีที่ดินที่ต้องตัดสินใจ');log(s,p.name+' ผ่านการซื้อ');advance(s,now);return s}
 if(type==='end'){if(s.phase!=='end')fail('กรุณาทอยเต๋าหรือตัดสินใจซื้อก่อน');advance(s,now);return s}
 fail('ไม่รู้จักคำสั่ง');}
 function botAction(s){const p=s.players[s.turn];if(s.phase==='roll')return 'roll';if(s.phase==='buy')return p.cash-tiles[s.offer].price>=180?'buy':'pass';return 'end'}
 return {tiles,events,newGame,action,assets,botAction};
})();
globalThis.TownRules=TownRules;
