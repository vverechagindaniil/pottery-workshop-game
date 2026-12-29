(function(){
"use strict";
var KEY='pottery_mobile_v1';
var TYPES={
pot:{name:'Горшок',clay:1,base:18,speed:0.55,zone:0.22,unlock:1},
amphora:{name:'Амфора',clay:2,base:44,speed:0.75,zone:0.17,unlock:3},
vase:{name:'Ваза',clay:3,base:85,speed:0.95,zone:0.14,unlock:5}
};
var UPGS={
wheel:{name:'Гончарный круг',desc:'Шире зелёная зона — легче попасть.',costs:[60,180,420]},
kiln:{name:'Печь',desc:'Быстрее обжиг, меньше трещин.',costs:[80,220,500]},
sign:{name:'Вывеска',desc:'+8% к цене за уровень.',costs:[70,200,460]},
mixer:{name:'Глиномешалка',desc:'−10% к цене глины за уровень.',costs:[50,150,380]}
};
var LVL_NAMES=['Ученик','Подмастерье','Ремесленник','Мастер','Старший мастер','Мастер гильдии','Легенда ремесла'];
var DEMANDS=[
{name:'Спрос низкий',mult:0.8,cls:'d-low',txt:'Покупатели берегут монеты…'},
{name:'Спрос обычный',mult:1.0,cls:'d-mid',txt:'На площади спокойно.'},
{name:'Спрос высокий!',mult:1.35,cls:'d-high',txt:'Ярмарка! Платят щедро — продавайте!'}
];
var S=null;
function fresh(){return{coins:40,clay:3,xp:0,level:1,sel:'pot',upg:{wheel:0,kiln:0,sign:0,mixer:0},raw:[],fired:[],demandIdx:1,demandT:Date.now(),crafted:0,earned:0,kiln:null};}
function load(){try{var d=JSON.parse(localStorage.getItem(KEY));if(d&&typeof d.coins==='number'){S=d;if(!S.kiln)S.kiln=null;return;}}catch(e){}S=fresh();}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
function clayCost(n){return Math.max(1,Math.round(5*(1-0.10*S.upg.mixer)))*n;}
function xpNeed(l){return 60+(l-1)*55;}
function addXP(n){S.xp+=n;while(S.xp>=xpNeed(S.level)){S.xp-=xpNeed(S.level);S.level++;toast('⭐ Уровень '+S.level+' — '+lvlName()+'!');if(S.level===3)toast('🏺 Открыта амфора!');if(S.level===5)toast('🏺 Открыта ваза!');}}
function lvlName(){return LVL_NAMES[Math.min(S.level-1,LVL_NAMES.length-1)];}
function priceOf(p){var mult=DEMANDS[S.demandIdx].mult*(1+0.08*S.upg.sign);return Math.max(1,Math.round(TYPES[p.type].base*(0.5+p.stars*0.22)*mult));}
var GLAZE=['#a0623c','#b06f40','#bd7a45','#7a8f5a','#4f7a9a'];
function potSVG(type,st,size){
var c=GLAZE[Math.min(st,5)-1],s=size||46,body='';
if(type==='pot'){
body='<path d="M16 12 h16 l-2 5 q9 5 9 16 q0 13 -15 13 t-15 -13 q0 -11 9 -16z" fill="'+c+'" stroke="#241811" stroke-width="1.5"/>'+'<ellipse cx="24" cy="12" rx="8" ry="2.6" fill="#241811" opacity=".35"/>'+'<path d="M12 30 q12 5 24 0" stroke="#241811" stroke-width="1" fill="none" opacity=".3"/>';
}else if(type==='amphora'){
body='<path d="M20 8 h8 v6 q10 4 10 17 q0 14 -14 14 t-14 -14 q0 -13 10 -17z" fill="'+c+'" stroke="#241811" stroke-width="1.5"/>'+'<path d="M18 14 q-8 2 -6 10" stroke="'+c+'" stroke-width="3" fill="none"/>'+'<path d="M30 14 q8 2 6 10" stroke="'+c+'" stroke-width="3" fill="none"/>'+'<ellipse cx="24" cy="8" rx="5" ry="1.8" fill="#241811" opacity=".35"/>'+'<path d="M14 28 q10 4 20 0" stroke="#241811" stroke-width="1" fill="none" opacity=".3"/>';
}else{
body='<path d="M17 6 h14 q-6 8 -3 13 q9 6 9 16 q0 11 -13 11 t-13 -11 q0 -10 9 -16 q3 -5 -3 -13z" fill="'+c+'" stroke="#241811" stroke-width="1.5"/>'+'<ellipse cx="24" cy="6" rx="7" ry="2.2" fill="#241811" opacity=".35"/>'+'<path d="M13 34 q11 4 22 0" stroke="#f0e0c6" stroke-width="1.4" fill="none" opacity=".5"/>';
}
return '<svg viewBox="0 0 48 48" width="'+s+'" height="'+s+'">'+body+'</svg>';
}
function stars(n){return '★★★★★'.slice(0,n)+'☆☆☆☆☆'.slice(0,5-n);}
var shaping=false,pos=0,dir=1,zoneC=0.5,zoneW=0.22,coreW=0.09,lastT=0;
var craftBtn=document.getElementById('craftBtn');
function startCraft(){
var t=TYPES[S.sel];
if(S.level<t.unlock){toast('Откроется на уровне '+t.unlock);return;}
if(S.clay<t.clay){toast('Не хватает глины — купите в лавке');return;}
S.clay-=t.clay;save();renderHUD();
zoneW=t.zone+0.03*S.upg.wheel;coreW=zoneW*0.38;
zoneC=0.25+Math.random()*0.5;
pos=0;dir=1;shaping=true;lastT=0;
document.getElementById('trackWrap').style.display='block';
document.getElementById('scene').classList.add('working');
document.getElementById('wheelPot').innerHTML='<path d="M108 226 q-4 -12 10 -12 t10 12 q-10 5 -20 0z" fill="#9a6a48"/>';
var z=document.getElementById('zone'),cr=document.getElementById('zoneCore');
z.style.left=((zoneC-zoneW/2)*100)+'%';z.style.width=(zoneW*100)+'%';
cr.style.left=((zoneC-coreW/2)*100)+'%';cr.style.width=(coreW*100)+'%';
craftBtn.textContent='Стоп!';
document.getElementById('craftResult').textContent='';
requestAnimationFrame(step);
}
function step(ts){
if(!shaping)return;
if(!lastT)lastT=ts;
var dt=Math.min(0.05,(ts-lastT)/1000);lastT=ts;
pos+=dir*TYPES[S.sel].speed*dt;
if(pos>=1){pos=1;dir=-1;}if(pos<=0){pos=0;dir=1;}
document.getElementById('marker').style.left='calc('+(pos*100)+'% - 3px)';
requestAnimationFrame(step);
}
function stopCraft(){
if(!shaping)return;
shaping=false;
document.getElementById('scene').classList.remove('working');
document.getElementById('wheelPot').innerHTML='';
document.getElementById('trackWrap').style.display='none';
craftBtn.textContent='Лепить';
var d=Math.abs(pos-zoneC),st,msg;
if(d<=coreW/2){st=5;msg='✨ Идеально! Шедевр ★5';}
else if(d<=zoneW/2){st=d<=zoneW*0.35?4:3;msg='Хорошая работа! '+stars(st);}
else if(d<=zoneW){st=2;msg='Край зоны — неровно, ★2';}
else{st=1;msg='Мимо… кривоватый горшок ★1';}
S.raw.push({type:S.sel,stars:st});
S.crafted++;
addXP(6+2*st);
document.getElementById('craftResult').textContent=msg;
save();renderAll();
}
craftBtn.addEventListener('click',function(){shaping?stopCraft():startCraft();});
function buyClay(n){var c=clayCost(n);if(S.coins<c){toast('Не хватает монет');return;}S.coins-=c;S.clay+=n;save();renderHUD();renderShop();}
document.getElementById('buy1').addEventListener('click',function(){buyClay(1);});
document.getElementById('buy5').addEventListener('click',function(){buyClay(5);});
function fireDur(){return Math.max(6,20-4*S.upg.kiln);}
function startFire(){
if(S.kiln){toast('Печь уже работает');return;}
if(!S.raw.length){toast('Нет сырых горшков — слепите на круге');return;}
var p=S.raw.shift();
S.kiln={t0:Date.now(),dur:fireDur()*1000,pot:p};
save();renderAll();
}
document.getElementById('fireBtn').addEventListener('click',startFire);
function tickKiln(){
var bar=document.getElementById('kilnBar'),st=document.getElementById('kilnStatus'),fl=document.getElementById('kilnFlame'),btn=document.getElementById('fireBtn');
if(S.kiln){
var el=Date.now()-S.kiln.t0,k=Math.min(1,el/S.kiln.dur);
bar.style.width=(k*100)+'%';
st.textContent='Обжиг: '+TYPES[S.kiln.pot.type].name+'… '+Math.ceil((S.kiln.dur-el)/1000)+' с';
fl.style.display='block';btn.disabled=true;
if(k>=1){
var p=S.kiln.pot;
var crack=Math.random()<Math.max(0.02,0.18-0.05*S.upg.kiln);
if(crack&&p.stars>1){p.stars--;toast('💔 Трещина при обжиге — качество −1★');}
else{toast('🔥 Обжиг завершён: '+TYPES[p.type].name+' '+stars(p.stars));}
S.fired.push(p);S.kiln=null;
addXP(4);
save();renderAll();
}
}else{
bar.style.width='0';
st.textContent='Печь свободна.';
fl.style.display='none';btn.disabled=false;
}
document.getElementById('rawCount').textContent='Сырых горшков: '+S.raw.length;
}
function tickDemand(){
if(Date.now()-S.demandT>=45000){
S.demandT=Date.now();
var r=Math.random();
S.demandIdx=r<0.3?0:(r<0.75?1:2);
if(S.demandIdx===2)toast('🎪 Ярмарка! Спрос высокий');
save();renderMarket();
}
}
document.getElementById('sellAll').addEventListener('click',function(){
if(!S.fired.length){toast('Нечего продавать — обожгите горшки');return;}
var sum=0;
S.fired.forEach(function(p){sum+=priceOf(p);});
S.coins+=sum;S.earned+=sum;
addXP(4*S.fired.length);
toast('🪙 Продано на '+sum+' монет!');
S.fired=[];
save();renderAll();
});
function buyUpg(k){
var u=UPGS[k],lvl=S.upg[k];
if(lvl>=u.costs.length)return;
var cost=u.costs[lvl];
if(S.coins<cost){toast('Не хватает монет');return;}
S.coins-=cost;S.upg[k]++;
toast('⚒️ '+u.name+' — уровень '+S.upg[k]);
save();renderAll();
}
function renderHUD(){
document.getElementById('hCoins').textContent=S.coins;
document.getElementById('hClay').textContent=S.clay;
document.getElementById('hLvl').textContent=S.level;
document.getElementById('lvlName').textContent=lvlName();
document.getElementById('xpBar').style.width=Math.min(100,S.xp/xpNeed(S.level)*100)+'%';
}
function renderShop(){
document.getElementById('buy1').textContent='+1 комок · '+clayCost(1)+' 🪙';
document.getElementById('buy5cost').textContent=clayCost(5);
var row=document.getElementById('typeRow');row.innerHTML='';
Object.keys(TYPES).forEach(function(k){
var t=TYPES[k],locked=S.level<t.unlock;
var b=document.createElement('button');
b.className='typeBtn'+(S.sel===k?' sel':'')+(locked?' locked':'');
b.innerHTML=potSVG(k,3,44)+'<span class="tname">'+t.name+'</span>'+'<span class="tinfo">'+(locked?'ур. '+t.unlock:t.clay+' 🟤 · до '+t.base+' 🪙')+'</span>';
b.addEventListener('click',function(){
if(shaping)return;
if(locked){toast('Откроется на уровне '+t.unlock);return;}
S.sel=k;save();renderShop();
});
row.appendChild(b);
});
}
function potCard(p,extra){
return '<div class="potCard">'+potSVG(p.type,p.stars,46)+'<div class="pinfo"><div class="pname">'+TYPES[p.type].name+'</div>'+'<div class="stars">'+stars(p.stars)+'</div>'+'<div class="pstat">'+extra+'</div></div></div>';
}
function renderMarket(){
var d=DEMANDS[S.demandIdx],banner=document.getElementById('demandBanner');
banner.className=d.cls;
banner.innerHTML='<b>'+d.name+'</b> ×'+d.mult.toFixed(2)+'<br><span style="font-size:12px">'+d.txt+'</span>';
var fl=document.getElementById('firedList');
fl.innerHTML=S.fired.length?S.fired.map(function(p){return potCard(p,'цена: '+priceOf(p)+' 🪙');}).join(''):'<div class="empty">Пока пусто — обожгите горшки в печи.</div>';
document.getElementById('sellAll').disabled=!S.fired.length;
var rl=document.getElementById('rawList');
rl.innerHTML=S.raw.length?S.raw.map(function(p){return potCard(p,'нужен обжиг');}).join(''):'<div class="empty">Сырых горшков нет.</div>';
}
function renderUpg(){
var list=document.getElementById('upgList');list.innerHTML='';
Object.keys(UPGS).forEach(function(k){
var u=UPGS[k],lvl=S.upg[k],max=u.costs.length;
var row=document.createElement('div');row.className='upg';
var dots='●'.repeat(lvl)+'○'.repeat(max-lvl);
row.innerHTML='<div><div class="name">'+u.name+' <span class="lvlDots">'+dots+'</span></div>'+'<div class="desc">'+u.desc+'</div></div>';
var b=document.createElement('button');b.className='small';
if(lvl>=max){b.textContent='Макс';b.disabled=true;}
else{b.textContent=u.costs[lvl]+' 🪙';b.disabled=S.coins<u.costs[lvl];b.addEventListener('click',function(){buyUpg(k);});}
row.appendChild(b);list.appendChild(row);
});
document.getElementById('wsTitle').textContent='Мастерская · '+lvlName();
document.getElementById('wsDesc').textContent=wsDesc();
}
function wsDesc(){
if(S.level>=6)return 'Богатая мастерская мастера: ковёр, зелень, инструменты на стене — всё говорит о процветании.';
if(S.level>=4)return 'Мастерская ремесленника: на стене появились профессиональные инструменты.';
if(S.level>=2)return 'Уютное рабочее место: свеча освещает вечернюю работу.';
return 'Скромное начало: круг, печь и полка. Лепите и продавайте — мастерская будет расти.';
}
function renderScene(){
document.getElementById('tier2').style.display=S.level>=2?'block':'none';
document.getElementById('tier4').style.display=S.level>=4?'block':'none';
document.getElementById('tier6').style.display=S.level>=6?'block':'none';
var shelf=document.getElementById('shelfPots'),html='';
S.fired.slice(0,5).forEach(function(p,i){
html+='<g transform="translate('+(16+i*23)+',45)">'+potSVG(p.type,p.stars,26)+'</g>';
});
shelf.innerHTML=html;
}
function renderAll(){renderHUD();renderShop();renderMarket();renderUpg();renderScene();tickKiln();}
Array.prototype.forEach.call(document.querySelectorAll('nav button'),function(b){
b.addEventListener('click',function(){
Array.prototype.forEach.call(document.querySelectorAll('nav button'),function(x){x.classList.remove('on');});
Array.prototype.forEach.call(document.querySelectorAll('.tab'),function(x){x.classList.remove('active');});
b.classList.add('on');
document.getElementById(b.dataset.tab).classList.add('active');
});
});
document.getElementById('resetBtn').addEventListener('click',function(){
if(confirm('Сбросить весь прогресс?')){S=fresh();save();renderAll();toast('Новая мастерская открыта!');}
});
var toastT=null;
function toast(msg){
var t=document.getElementById('toast');
t.textContent=msg;t.classList.add('show');
clearTimeout(toastT);
toastT=setTimeout(function(){t.classList.remove('show');},2200);
}
load();renderAll();
setInterval(function(){tickKiln();tickDemand();},250);
})();
