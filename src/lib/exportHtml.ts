import type { Game, Review } from "./types";

const CSS = String.raw`
*{box-sizing:border-box}html,body{margin:0}
body{font-family:"Segoe UI",system-ui,Arial,sans-serif;background:#0b132b;color:#e6edf7;min-height:100vh;
background-image:radial-gradient(ellipse 70% 50% at 15% 0%,rgba(63,182,255,.12),transparent 60%),radial-gradient(ellipse 60% 50% at 90% 10%,rgba(255,182,39,.08),transparent 60%)}
header{position:sticky;top:0;z-index:20;background:rgba(11,19,43,.9);backdrop-filter:blur(12px);border-bottom:1px solid rgba(255,255,255,.1)}
.wrap{max-width:1180px;margin:0 auto;padding:0 18px}
.bar{display:flex;align-items:center;gap:12px;padding:12px 0}
.logo{font-weight:900;font-size:21px;color:#fff}.logo b{color:#3fb6ff}
.hero{padding:60px 0 40px;background:linear-gradient(135deg,#0b132b,#1c2541 60%,#0b132b);border-bottom:1px solid rgba(255,255,255,.08)}
.hero h1{font-size:clamp(28px,5vw,50px);margin:0 0 10px;line-height:1.1}
.hero h1 span{background:linear-gradient(90deg,#3fb6ff,#fff,#ffb627);-webkit-background-clip:text;background-clip:text;color:transparent}
.hero p{color:#aab6cf;max-width:560px;margin:0}
.filters{display:flex;flex-wrap:wrap;gap:10px;margin:26px 0}
input,select,textarea{background:rgba(5,7,10,.5);border:1px solid rgba(120,160,230,.25);border-radius:10px;color:#e6edf7;padding:10px 12px;font:inherit}
input{flex:1;min-width:200px}select option{background:#0b132b}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:18px}
.card{background:linear-gradient(180deg,rgba(28,37,65,.85),rgba(18,26,50,.85));border:1px solid rgba(120,160,230,.16);border-radius:16px;overflow:hidden;cursor:pointer;transition:transform .2s,box-shadow .2s}
.card:hover{transform:translateY(-4px);box-shadow:0 14px 34px rgba(63,182,255,.18)}
.card img,.ph{width:100%;aspect-ratio:3/4;object-fit:cover;display:flex;align-items:center;justify-content:center;background:#1c2541;font-size:46px;font-weight:900;color:#3fb6ff}
.card .in{padding:12px}.card h3{margin:0 0 4px;font-size:16px}.muted{color:#8d9bb8;font-size:13px}
.amber{color:#ffb627;font-weight:700}.tag{display:inline-block;font-size:11px;padding:2px 8px;border-radius:99px;background:rgba(63,182,255,.14);color:#3fb6ff;margin-right:4px}
.empty{text-align:center;padding:70px 20px;border:1px dashed rgba(120,160,230,.3);border-radius:22px;color:#aab6cf;font-size:18px}
.ov{position:fixed;inset:0;z-index:50;overflow-y:auto;background:#05070a;display:none}
.ov.show{display:block}.glow{position:fixed;inset:0;z-index:-1;opacity:0;transition:opacity 1.2s ease}
.pg{max-width:900px;margin:0 auto;padding:30px 18px 60px;text-align:center;position:relative}
.pg .cv{width:min(280px,70vw);aspect-ratio:3/4;object-fit:cover;border-radius:18px;box-shadow:0 20px 60px rgba(0,0,0,.6);display:block;margin:30px auto 20px}
.pg h2{font-size:clamp(26px,5vw,42px);margin:0 0 8px}
.btn{display:inline-block;border:0;border-radius:10px;padding:11px 20px;font-weight:700;font-size:15px;cursor:pointer;text-decoration:none;margin:5px;font-family:inherit}
.b1{background:linear-gradient(135deg,#3fb6ff,#2b7fff);color:#04101f}.b2{background:linear-gradient(135deg,#ffc94d,#ff9f1a);color:#1d1200}.b3{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);color:#e6edf7}
.box{text-align:left;background:rgba(11,19,43,.6);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:20px;margin-top:26px;backdrop-filter:blur(8px)}
.box h3{margin:0 0 10px}.box p{white-space:pre-wrap;line-height:1.7;color:#cdd7ea;margin:0}
.rev{border-top:1px solid rgba(255,255,255,.08);padding:10px 0}
footer{margin-top:60px;border-top:1px solid rgba(255,255,255,.1);background:#05070a;padding:30px 0;color:#7d8aa5;font-size:13px;line-height:1.6}
footer p{background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);border-radius:12px;padding:14px}
`;

const SCRIPT = String.raw`
var STUDIOS=["ХроноШар Games","GalaxyBall Studio"];
var THEMES=["История","Космос и Фантастика","Аркады с физикой","Экшен","Фанатские пародии"];
function $(id){return document.getElementById(id)}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function rating(id){var rs=REVIEWS.filter(function(r){return r.gameId===id});if(!rs.length)return null;var s=0;rs.forEach(function(r){s+=r.stars});return{avg:s/rs.length,count:rs.length}}
function ratingText(id){var r=rating(id);return r?'<span class="amber">'+r.avg.toFixed(1)+' ★</span> <span class="muted">('+r.count+')</span>':'<span class="muted">Нет оценок</span>'}
function cover(g,cls){return g.cover?'<img class="'+(cls||'')+'" src="'+esc(g.cover)+'" alt="">':'<div class="ph">'+esc(g.title.charAt(0).toUpperCase())+'</div>'}
function fill(sel,all,vals,keep){var cur=sel.value;sel.innerHTML='<option value="">'+all+'</option>'+vals.map(function(v){return'<option>'+esc(v)+'</option>'}).join('');sel.value=keep&&vals.indexOf(cur)>=0?cur:''}
function uniq(a){return a.filter(function(v,i){return v!==''&&v!=null&&a.indexOf(v)===i})}
function init(){
 fill($('studio'),'Все студии',uniq(STUDIOS.concat(GAMES_LIST.map(function(g){return g.studio}))));
 fill($('theme'),'Все темы',uniq(THEMES.concat(GAMES_LIST.map(function(g){return g.genre}))));
 var ys=uniq(GAMES_LIST.map(function(g){return g.year})).sort(function(a,b){return b-a});
 $('year').innerHTML='<option value="">Все годы</option>'+ys.map(function(y){return'<option>'+y+'</option>'}).join('');
 ['q','studio','theme','year','sort'].forEach(function(i){$(i).addEventListener('input',render)});
 render();
}
function render(){
 var q=$('q').value.toLowerCase(),st=$('studio').value,th=$('theme').value,yr=$('year').value,so=$('sort').value;
 var list=GAMES_LIST.filter(function(g){return(!q||g.title.toLowerCase().indexOf(q)>=0)&&(!st||g.studio===st)&&(!th||g.genre===th)&&(!yr||String(g.year)===yr)});
 list.sort(function(a,b){var ra=rating(a.id),rb=rating(b.id);
  if(so==='rating')return(rb?rb.avg:0)-(ra?ra.avg:0);
  if(so==='new')return b.year-a.year;
  return a.title.localeCompare(b.title)});
 var el=$('grid');
 if(!GAMES_LIST.length){el.innerHTML='<div class="empty" style="grid-column:1/-1">Пока игр нет</div>';return}
 if(!list.length){el.innerHTML='<div class="empty" style="grid-column:1/-1">Ничего не найдено</div>';return}
 el.innerHTML=list.map(function(g){return'<div class="card" data-id="'+esc(g.id)+'">'+cover(g)+'<div class="in"><h3>'+esc(g.title)+'</h3><div class="muted">'+esc(g.studio)+' · '+g.year+'</div><div style="margin:6px 0"><span class="tag">'+esc(g.genre)+'</span>'+(g.isFan?'<span class="tag" style="background:rgba(255,182,39,.15);color:#ffb627">Fan Game</span>':'')+'</div>'+ratingText(g.id)+'</div></div>'}).join('');
 Array.prototype.forEach.call(el.querySelectorAll('.card'),function(c){c.addEventListener('click',function(){openGame(c.getAttribute('data-id'))})});
}
function dominant(src,cb){
 if(!src)return cb([56,150,220]);
 var img=new Image();if(src.indexOf('data:')!==0)img.crossOrigin='anonymous';
 img.onload=function(){try{
  var c=document.createElement('canvas');c.width=c.height=48;var x=c.getContext('2d');x.drawImage(img,0,0,48,48);var d=x.getImageData(0,0,48,48).data;
  var bins=[];for(var i=0;i<24;i++)bins.push({w:0,r:0,g:0,b:0});var ar=0,ag=0,ab=0,n=0;
  for(var p=0;p<d.length;p+=4){if(d[p+3]<125)continue;var r=d[p],g=d[p+1],b=d[p+2];ar+=r;ag+=g;ab+=b;n++;
   var mx=Math.max(r,g,b),mn=Math.min(r,g,b),v=mx/255,s=mx?(mx-mn)/mx:0,h=0,df=mx-mn;
   if(df>0){if(mx===r)h=((g-b)/df)%6;else if(mx===g)h=(b-r)/df+2;else h=(r-g)/df+4;h*=60;if(h<0)h+=360}
   var w=s*s*(.25+v)*(v<.12?.1:1)+.001,bn=bins[Math.min(23,Math.floor(h/360*24))];bn.w+=w;bn.r+=r*w;bn.g+=g*w;bn.b+=b*w}
  if(!n)return cb([56,150,220]);
  var best=bins[0];bins.forEach(function(q){if(q.w>best.w)best=q});
  var rgb=best.w<.5?[ar/n,ag/n,ab/n]:[best.r/best.w,best.g/best.w,best.b/best.w];
  var m=Math.max(rgb[0],rgb[1],rgb[2]);if(m<150){var k=150/Math.max(m,1);rgb=[rgb[0]*k,rgb[1]*k,rgb[2]*k]}
  cb(rgb.map(function(v){return Math.min(255,Math.round(v))}))
 }catch(e){cb([56,150,220])}};
 img.onerror=function(){cb([56,150,220])};img.src=src;
}
function mix(c,k){return'rgb('+Math.round(c[0]*k)+','+Math.round(c[1]*k)+','+Math.round(c[2]*k)+')'}
function openGame(id){
 var g=GAMES_LIST.filter(function(x){return x.id===id})[0];if(!g)return;
 var rs=REVIEWS.filter(function(r){return r.gameId===id});
 var h='<div class="glow" id="glow"></div><div class="pg"><button class="btn b3" id="back" style="float:left">← Назад</button><div style="clear:both"></div>'+
  cover(g,'cv').replace('class="cv"','class="cv"').replace('<div class="ph"','<div class="ph cv"')+
  '<h2>'+esc(g.title)+'</h2><div class="muted" style="font-size:15px">'+esc(g.studio)+' · '+g.year+' · '+esc(g.genre)+(g.isFan?' · Fan Game':'')+'</div><div style="margin:10px 0;font-size:16px">'+ratingText(id)+'</div>'+
  (g.playUrl?'<a class="btn b1" target="_blank" rel="noopener" href="'+esc(g.playUrl)+'">▶ Играть в браузере</a>':'')+
  (g.downloadUrl?'<a class="btn b2" download target="_blank" rel="noopener" href="'+esc(g.downloadUrl)+'">⬇ Загрузить</a>':'')+
  '<div class="box"><h3>Об игре</h3><p>'+esc(g.description||'Описание пока не добавлено.')+'</p></div>'+
  '<div class="box"><h3>Отзывы игроков</h3>'+(rs.length?rs.map(function(r){return'<div class="rev"><b>'+esc(r.nickname)+'</b> <span class="amber">'+'★'.repeat(r.stars)+'</span><p>'+esc(r.text)+'</p></div>'}).join(''):'<p class="muted">Отзывов пока нет.</p>')+'</div></div>';
 var ov=$('ov');ov.innerHTML=h;ov.classList.add('show');ov.scrollTop=0;document.body.style.overflow='hidden';
 $('back').onclick=closeGame;
 dominant(g.cover,function(c){var gl=$('glow');if(!gl)return;
  gl.style.background='radial-gradient(ellipse 85% 75% at 50% 30%,'+mix(c,.95)+' 0%,'+mix(c,.62)+' 18%,'+mix(c,.32)+' 38%,'+mix(c,.12)+' 58%,#05070a 82%)';
  requestAnimationFrame(function(){gl.style.opacity=1})});
}
function closeGame(){$('ov').classList.remove('show');$('ov').innerHTML='';document.body.style.overflow=''}
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeGame()});
init();
`;

function safeJson(v: unknown): string {
  return JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

export function buildStandaloneHtml(games: Game[], reviews: Review[]): string {
  const data = `var GAMES_LIST=${safeJson(games)};\nvar REVIEWS=${safeJson(
    reviews.map((r) => ({ gameId: r.gameId, nickname: r.nickname, stars: r.stars, text: r.text })),
  )};\n`;
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>CoreArcade — Игровая платформа нового поколения</title>
<style>${CSS}</style>
</head>
<body>
<header><div class="wrap bar"><div class="logo">🛡️ Core<b>Arcade</b></div></div></header>
<section class="hero"><div class="wrap"><h1><span>CoreArcade</span> — Игровая платформа нового поколения!</h1><p>Браузерные игры от студий «ХроноШар Games» и «GalaxyBall Studio». Всё бесплатно.</p></div></section>
<main class="wrap">
<div class="filters">
<input id="q" placeholder="🔍 Поиск по названию…">
<select id="studio"></select><select id="theme"></select><select id="year"></select>
<select id="sort"><option value="rating">Сначала с высоким рейтингом</option><option value="new">Сначала новые</option><option value="title">По названию</option></select>
</div>
<div class="grid" id="grid"></div>
</main>
<div class="ov" id="ov"></div>
<footer><div class="wrap">
<p>Это исторические и развлекательные игры, автор не хочет оскорбить чьи-либо чувства. Многие исторические события основаны на реальных фактах, а некоторые вымышлены. Игры созданы для изучения истории и развлечения.</p>
<p>Неофициальные фанатские игры (Fan Games) распространяются строго бесплатно в ознакомительных целях. Все права на оригинальные вселенные принадлежат их законным правообладателям.</p>
<div>© 2026 CoreArcade Platform</div></div></footer>
<script>
${data}${SCRIPT}</script>
</body>
</html>`;
}

export function downloadStandaloneHtml(games: Game[], reviews: Review[]) {
  const html = buildStandaloneHtml(games, reviews);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "index.html";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
