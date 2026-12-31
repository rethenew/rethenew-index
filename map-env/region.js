/* 떠오르는 지도 — 주소의 # 뒤(예 #r12, #r12-S101)가 화면을 정한다: 뒤로 가기와 링크가 그대로 통한다 */
(function(){
  var $=function(i){return document.getElementById(i)},G=window.RGEO,D=window.EDATA;
  var FULL={'강원':'강원특별자치도','경기':'경기도','경남':'경상남도','경북':'경상북도','대구':'대구광역시','대전':'대전광역시','부산':'부산광역시','서울':'서울특별시','세종':'세종특별자치시','울산':'울산광역시','인천':'인천광역시','전남광주':'전남광주통합특별시','전북':'전북특별자치도','제주':'제주특별자치도','충남':'충청남도','충북':'충청북도'};
  var PV=Object.keys(FULL),LIFT=function(w,b){return Math.max(14,Math.min(narrow()?32:54,b*.3))};
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function narrow(){return innerWidth<=900}
  function short(a){return a.s==='세종'?'세종':a.n==='광주시'||a.n.length<3?a.n:a.n.replace(/[시군]$/,'')}
  var A=G.a.map(function(a,i){return {i:i,s:a[0],n:a[1],d:a[2],c:a[3],b:a[4],k:a[0]+'|'+a[1]}});
  var BY={};A.forEach(function(a){(BY[a.s]=BY[a.s]||[]).push(a)});PV.forEach(function(s){BY[s].sort(function(a,b){return a.n.localeCompare(b.n,'ko')})});
  var S={pv:'',a:null,c:'',tab:'문제'};

  /* ── 지도 ── */
  var M=$('map'),svg=M.querySelector('svg'),cam=null,raf=0,lraf=0;
  svg.innerHTML='<defs><linearGradient id="mint" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C8FFF0"/><stop offset="1" stop-color="#5FDCC0"/></linearGradient><path id="land"/></defs><g id="cam"><g id="under"></g><g id="tops">'+A.map(function(a){return '<path class="t" data-i="'+a.i+'" d="'+a.d+'"><title>'+esc(a.s==='세종'?'세종시':a.s+' '+a.n)+'</title></path>'}).join('')+'</g><path class="bd" d="'+G.border+'"/><g class="lift"></g></g><g id="names"></g>';
  var CAM=$('cam'),PA=[].slice.call(svg.querySelectorAll('.t')),LAND=$('land'),UN=$('under'),LF=svg.querySelector('.lift'),TX=$('names'),ALLD=A.map(function(a){return a.d}).join('');
  function box(L){return L.reduce(function(b,a){return [Math.min(b[0],a.b[0]),Math.min(b[1],a.b[1]),Math.max(b[2],a.b[2]),Math.max(b[3],a.b[3])]},[1e9,1e9,-1e9,-1e9])}
  var NAT=box(A.filter(function(a){return !/울릉군|옹진군|신안군/.test(a.n)}));
  function view(){var w=M.clientWidth,h=M.clientHeight,n=narrow(),pad=n?[14,64,14,46]:[40,100,96,60];
    var b=S.pv?box(BY[S.pv].filter(function(a){return !/옹진군|울릉군/.test(a.n)||a===S.a})):NAT,vw=w-pad[0]-pad[2],vh=h-pad[1]-pad[3];
    var s=Math.min(vw/(b[2]-b[0]),vh/(b[3]-b[1])),cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;
    if(S.a){var q=S.a.b,s2=Math.min(vw*.3/(q[2]-q[0]),vh*.3/(q[3]-q[1]));
      if(s2>s){s2=Math.min(s2,s*(/옹진군|울릉군/.test(S.a.n)?1:S.a.n==='신안군'?1.4:2.3));var hx=vw/2/s2,hy=vh/2/s2,mx=(q[0]+q[2])/2,my=(q[1]+q[3])/2;cx=b[2]-b[0]>2*hx?Math.max(b[0]+hx,Math.min(b[2]-hx,mx)):cx;cy=b[3]-b[1]>2*hy?Math.max(b[1]+hy,Math.min(b[3]-hy,my)):cy;s=s2}}
    return [cx,cy,s,pad[0]+vw/2,pad[1]+vh/2]}
  function setCam(c){cam=c;CAM.setAttribute('transform','translate('+c[3].toFixed(2)+' '+c[4].toFixed(2)+') scale('+c[2].toFixed(5)+') translate('+(-c[0]).toFixed(1)+' '+(-c[1]).toFixed(1)+')')}
  function px(p){return [(p[0]-cam[0])*cam[2]+cam[3],(p[1]-cam[1])*cam[2]+cam[4]]}
  function under(){var n=S.pv?(narrow()?11:18):(narrow()?4:7),o='<use href="#land" class="shade" transform="translate(0 '+((n+(S.pv?18:9))/cam[2]).toFixed(1)+')"/>';for(var i=n;i>0;i--)o+='<use href="#land" class="side" transform="translate(0 '+(i/cam[2]).toFixed(1)+')"/>';UN.innerHTML=o}
  function lift(anim){cancelAnimationFrame(lraf);var a=S.a;if(!a){LF.innerHTML='';return}
    var H=LIFT(0,(a.b[2]-a.b[0])*cam[2]),z=1/cam[2],N=Math.ceil(H),o='<path d="'+a.d+'" class="shade" transform="translate(0 '+(7*z).toFixed(1)+')"/>';for(var i=0;i<=N;i++)o+='<path class="'+(i<N?'ls':'lt')+'" d="'+a.d+'"/>';LF.innerHTML=o;
    var P=[].slice.call(LF.children,1);function put(e){P.forEach(function(p,i){p.setAttribute('transform','translate(0 '+(-i*z*H/N*e).toFixed(2)+')')});var t=TX.querySelector('.on');if(t)t.setAttribute('y',(+t.dataset.y-H*e).toFixed(1))}
    if(!anim||still()){put(1);return}var t0=performance.now();put(0);(function f(n){var u=Math.min(1,Math.max(0,(n-t0)/420)),e=1+1.9*Math.pow(u-1,3)+.9*Math.pow(u-1,2);put(u===1?1:e);if(u<1)lraf=requestAnimationFrame(f)})(t0)}
  function still(){return matchMedia('(prefers-reduced-motion:reduce)').matches}
  var OFF={'경기':[90,190],'인천':[-120,10],'충남':[-90,30],'서울':[0,0],'전남광주':[-10,90]};
  function names(){var n=narrow(),fs=S.pv?(n?15:19):(n?15.5:20),L,used=[],o='',W=M.clientWidth,Hh=M.clientHeight;
    if(S.pv)L=BY[S.pv].map(function(a){return {t:short(a),p:px(a.c),on:a===S.a,z:(a.b[2]-a.b[0])*(a.b[3]-a.b[1])}});
    else L=PV.map(function(s){var x=0,y=0,w=0;BY[s].forEach(function(a){var z=(a.b[2]-a.b[0])*(a.b[3]-a.b[1]);x+=a.c[0]*z;y+=a.c[1]*z;w+=z});var f=OFF[s]||[0,0];return {t:s,p:px([x/w+f[0],y/w+f[1]]),z:s==='서울'?9e9:w}});
    var B=null;if(S.a){var q=px([S.a.b[0],S.a.b[1]]),r=px([S.a.b[2],S.a.b[3]]);B=LIFT(0,r[0]-q[0])}
    L.sort(function(a,b){return (b.on?1:0)-(a.on?1:0)||b.z-a.z}).forEach(function(l){var f=l.on?fs*1.42:fs,w=l.t.length*f*.9,h=f*1.15,x=l.p[0],y=l.p[1],yy=l.on?y-B:y;
      var b=[x-w/2,yy-h/2,x+w/2,yy+h/2];if(b[0]<2||b[2]>W+(n?0:30)||b[1]<0||b[3]>Hh)return;
      if(!l.on&&S.a&&hid(x,y,w,h,B))return;
      if(used.some(function(u){return b[0]<u[2]&&b[2]>u[0]&&b[1]<u[3]&&b[3]>u[1]}))return;used.push(b);
      o+='<text'+(l.on?' class="on"':'')+' data-y="'+y.toFixed(1)+'" x="'+x.toFixed(1)+'" y="'+yy.toFixed(1)+'" font-size="'+f.toFixed(1)+'">'+esc(l.t)+'</text>'});TX.innerHTML=o}
  function hid(x,y,w,h,B){var p=PA[S.a.i];for(var k=0;k<=B;k+=B/5)for(var i=-1;i<=1;i++)for(var j=-1;j<=1;j++){var X=x+i*w/2,Y=y+j*h/2+k;var pt=svg.createSVGPoint();pt.x=(X-cam[3])/cam[2]+cam[0];pt.y=(Y-cam[4])/cam[2]+cam[1];if(p.isPointInFill(pt))return true}return false}
  var last={pv:null,a:null};
  function draw(move){var chg=last.pv!==S.pv,la=last.a!==S.a;last={pv:S.pv,a:S.a};M.classList.toggle('in',!!S.pv);PA.forEach(function(p,i){p.classList.toggle('p',A[i].s===S.pv);p.classList.remove('h')});
    if(S.pv)BY[S.pv].forEach(function(a){PA[a.i].parentNode.appendChild(PA[a.i])});
    if(chg||!LAND.getAttribute('d'))LAND.setAttribute('d',S.pv?BY[S.pv].map(function(a){return a.d}).join(''):ALLD);
    var t=view(),f=cam;cancelAnimationFrame(raf);cancelAnimationFrame(lraf);
    function end(){setCam(t);under();names();lift(move&&la)}
    if(!f||!move||still()||f.every(function(v,i){return Math.abs(v-t[i])<.001})){end();return}
    LF.innerHTML='';TX.innerHTML='';UN.innerHTML='';var t0=performance.now(),D0=520;
    (function st(n){var u=Math.min(1,Math.max(0,(n-t0)/D0)),e=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,s=f[2]*Math.pow(t[2]/f[2],e),k=Math.abs(t[2]-f[2])<1e-6?e:(1/f[2]-1/s)/(1/f[2]-1/t[2]);
      setCam([f[0]+(t[0]-f[0])*k,f[1]+(t[1]-f[1])*k,s,f[3]+(t[3]-f[3])*e,f[4]+(t[4]-f[4])*e]);if(u<1)raf=requestAnimationFrame(st);else end()})(t0)}
  function hov(i){PA.forEach(function(p,j){p.classList.toggle('h',i>=0&&A[j]!==S.a&&(S.pv&&A[i].s===S.pv?i===j:A[j].s===A[i].s))})}

  /* ── 옆 칸 ── */
  function data(){var ks=S.a?[S.a.k]:[S.pv+'|'],o={'문제':[],'사업':[]};ks.forEach(function(k){(D.r[k]||[]).forEach(function(i){o[D.it[i][0]].push(D.it[i])})});return o}
  function base(){return S.a?'r'+S.a.i:'p'+PV.indexOf(S.pv)}
  function name(){return S.a?short(S.a):S.pv}
  /* 한 건: [문제·사업, 200선 이름, 제목, 내용, 하는 곳, 함께하는 곳·돈 댄 곳, 날짜, 출처, 주소, 기사 0·공공기록 1·탄소중립 계획 2, 구 이름] */
  function item(t){return '<li><small>'+esc((t[10]?t[10]+' · ':'')+t[1])+'</small><b>'+esc(t[2])+'</b>'+(t[3]?'<p>'+esc(t[3])+'</p>':'')+(t[4]&&t[9]!==1?'<p class="who">하는 곳 · '+esc(t[4])+(t[5]?'<br>함께하거나 지원한 곳 · '+esc(t[5]):'')+'</p>':'')+'<a href="'+esc(t[8])+'" target="_blank" rel="noopener">'+esc(t[7])+(t[6]?' · '+esc(t[6]):'')+'</a></li>'}
  function list(o){var L=o[S.tab],n=L.filter(function(t){return !t[9]}),c=L.filter(function(t){return t[9]===2}),g=L.filter(function(t){return t[9]===1});
    return '<div class="tab" role="tablist">'+['문제','사업'].map(function(z){return '<button type="button" role="tab" data-t="'+z+'" aria-selected="'+(z===S.tab)+'"'+(z===S.tab?' class="on"':'')+'>환경 '+z+'</button>'}).join('')+'</div>'
      +(n.length?'<ul class="ev">'+n.map(item).join('')+'</ul>':'<p class="none">기사에서 찾은 '+(S.tab==='문제'?'문제가':'사업이')+' 아직 없습니다. 아래는 지자체의 계획과 공공 기록입니다.</p>')
      +(c.length?'<p class="sub">탄소중립 기본계획</p><ul class="ev">'+c.map(item).join('')+'</ul>'+(S.tab==='문제'?'<p class="foot">배출량은 계획마다 세는 범위가 달라 지역끼리 견주기 어렵습니다.</p>':''):'')
      +(g.length?'<p class="sub">'+(S.tab==='문제'?'공공 기록':'2026년 예산')+'</p><ul class="ev">'+g.map(item).join('')+'</ul>':'')
      +'<p class="foot">200개 문제와의 연결은 리더뉴 분석입니다. 인천은 2026년 7월에 바뀐 구를 옛 구 자리에 함께 보여 드립니다.</p>'}
  function nm(L){return '<div class="nm">'+L.join('')+'</div>'}
  function bp(s){return '<button type="button" data-p="'+PV.indexOf(s)+'">'+s+'</button>'}
  function ba(a,f){return '<button type="button" data-a="'+a.i+'">'+esc(f?(a.s==='세종'?'세종시':a.s+' '+a.n):short(a))+'</button>'}
  function panel(){var h,o;$('stage').classList.toggle('n',!S.pv);
    if(!S.pv)h='<h1 class="q">어느 지역의 환경이<br>궁금하세요?</h1><input class="find" id="find" type="search" placeholder="시·군·구 이름으로 찾기" aria-label="시·군·구 이름으로 찾기" autocomplete="off"><div id="out">'+nm(PV.map(bp))+'</div>';
    else{o=data();
      if(!S.a)h='<a class="up" href="#start">← 전국</a><h1'+(S.pv.length>3?' class="l4"':'')+'>'+S.pv+'</h1>'+nm(BY[S.pv].map(function(a){return ba(a)}))+(o['문제'].length+o['사업'].length?'<p class="sub">'+FULL[S.pv]+'</p>'+list(o):'');
      else h='<a class="up" href="#'+(S.pv==='세종'?'start':'p'+PV.indexOf(S.pv))+'">← '+(S.pv==='세종'?'전국':FULL[S.pv])+'</a><h1'+(name().length>3?' class="l4"':'')+'>'+esc(name())+'</h1>'+list(o)}
    $('panel').innerHTML=h}

  /* ── 주소 → 화면 ── */
  var first=true,POS={},cur='start';
  function go(h){if(location.hash.slice(1)===h)route();else location.hash=h}
  function route(){var h=location.hash.slice(1),m=/^([pr])(\d+)$/.exec(h);S.pv='';S.a=null;
    if(m){var i=+m[2];if(m[1]==='r'&&A[i]){S.a=A[i];S.pv=A[i].s}else if(m[1]==='p'&&PV[i]){S.pv=PV[i];S.a=S.pv==='세종'?BY['세종'][0]:null}}
    panel();draw(!first);first=false;if(cur!==h)scrollTo(0,0);cur=h||'start'}
  addEventListener('hashchange',route);
  svg.addEventListener('click',function(e){var p=e.target.closest('.t');if(!p){if(S.pv)go('start');return}var a=A[+p.dataset.i];go(S.pv===a.s||a.s==='세종'?'r'+a.i:'p'+PV.indexOf(a.s))});
  svg.addEventListener('mouseover',function(e){if(!matchMedia('(hover:hover)').matches)return;var p=e.target.closest('.t');hov(p?+p.dataset.i:-1)});svg.addEventListener('mouseleave',function(){hov(-1)});
  $('panel').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var d=b.dataset;if(d.p)go('p'+d.p);else if(d.a)go('r'+d.a);else if(d.t){S.tab=d.t;panel();var n=$('panel').querySelector('[data-t="'+d.t+'"]');if(n)n.focus({preventScroll:true})}});
  $('panel').addEventListener('mouseover',function(e){var b=e.target.closest('[data-a],[data-p]');if(!b||!matchMedia('(hover:hover)').matches){return}hov(b.dataset.a?+b.dataset.a:BY[PV[+b.dataset.p]][0].i)});$('panel').addEventListener('mouseout',function(){hov(-1)});
  $('panel').addEventListener('input',function(e){if(e.target.id!=='find')return;var q=e.target.value.replace(/\s/g,''),L=A.filter(function(a){return (a.s+a.n).indexOf(q)>=0||(FULL[a.s]+a.n).indexOf(q)>=0}).sort(function(a,b){return (b.n.indexOf(q)===0)-(a.n.indexOf(q)===0)||(a.s+a.n).localeCompare(b.s+b.n,'ko')});
    $('out').innerHTML=!q?nm(PV.map(bp)):L.length?nm(L.map(function(a){return ba(a,1)})):'<p class="none">그 이름의 시·군·구를 찾지 못했습니다.</p>'});
  $('panel').addEventListener('keydown',function(e){if(e.target.id==='find'&&e.key==='Enter'){var b=$('out').querySelector('[data-a]');if(b)b.click()}});
  var rt,ow=innerWidth;addEventListener('resize',function(){if(narrow()&&innerWidth===ow)return;ow=innerWidth;clearTimeout(rt);rt=setTimeout(function(){draw(false)},120)});
  if(document.fonts)document.fonts.ready.then(function(){names();if(S.a)lift(false)});
  route();
})();
