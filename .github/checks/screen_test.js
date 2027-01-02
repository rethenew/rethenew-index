// 주요 화면을 PC·휴대폰 크기로 열어 보는 시험. 사용: node screen_test.js <폴더> <목록.json> <결과.json> [그림폴더]
// 하나라도 실패하면 종료코드 1. 바깥 주소(글꼴·아임웹 등)는 막고 우리 파일만 본다.
let pw;try{pw=require('playwright')}catch(e){pw=require('playwright-core')}
const {chromium}=pw,http=require('http'),fs=require('fs'),path=require('path');
const [root,list,out,shot]=process.argv.slice(2),R=path.resolve(root);
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png'};
const srv=http.createServer((q,s)=>{let p=path.normalize(path.join(R,decodeURIComponent(q.url.split('?')[0])));if(p!==R&&!p.startsWith(R+path.sep)){s.writeHead(403);return s.end()}
  if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,'index.html');
  if(!fs.existsSync(p)){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':T[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(s)});
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+srv.address().port+'/';
const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),res=[],jobs=[];
for(const v of [['PC',1280,800],['휴대폰',390,844]])for(const t of JSON.parse(fs.readFileSync(list,'utf8')))jobs.push([v,t]);
const work=async()=>{while(jobs.length){const [[vn,w,h],t]=jobs.shift();{
  const c=await b.newContext({viewport:{width:w,height:h},isMobile:w<500,hasTouch:w<500}),p=await c.newPage(),bad=[];
  await c.route('**/*',r=>r.request().url().startsWith(base)||/^(data|blob):/.test(r.request().url())?r.continue():r.abort());
  p.on('pageerror',e=>bad.push('스크립트 오류: '+String(e.message).slice(0,160)));
  p.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400&&!r.url().endsWith('favicon.ico'))bad.push('파일 없음 '+r.status()+': '+decodeURIComponent(r.url().slice(base.length)))});
  let n=0;
  try{await p.goto(base+t.url,{waitUntil:'load',timeout:60000});await p.waitForTimeout(t.wait||1500);
   const m=await p.evaluate(()=>({t:document.body.innerText,sw:document.documentElement.scrollWidth,cw:innerWidth}));n=m.t.replace(/\s/g,'').length;
   if(n<(t.min||200))bad.push(`글자가 너무 적음: ${n}자 (기준 ${t.min||200}자)`);
   for(const k of t.must||[])if(!m.t.includes(k))bad.push('꼭 있어야 할 말이 없음: '+k);
   if(/undefined|\[object Object\]|NaN/.test(m.t))bad.push('잘못된 값이 글자로 보임: '+m.t.match(/.{0,25}(undefined|\[object Object\]|NaN).{0,15}/)[0]);
   if(w<500&&m.sw>w+2)bad.push(`옆으로 넘침: ${m.sw} > ${w}`);
   if(t.canvas&&!await p.evaluate(()=>{const c=document.querySelector('canvas');if(!c||!c.width)return false;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let k=0;for(let i=3;i<d.length;i+=400)if(d[i])k++;return k>100}))bad.push('그림이 비어 있음');
   if(t.loop){const L=await p.evaluate(t.loop);let few=0;if(L.length<(t.loopMin||1))bad.push(`열어 볼 곳이 ${L.length}곳뿐`);for(const u of L){await p.evaluate(u=>{location.hash=u},u);
     const ok=await p.waitForFunction(([q,k])=>{const e=document.querySelector(q);return e&&!e.hidden&&e.innerText.replace(/\s/g,'').length>=k},[t.sel,t.loopChars||150],{timeout:8000}).then(()=>1,()=>0);
     const x=ok&&await p.evaluate(q=>/undefined|\[object Object\]|NaN/.test(document.querySelector(q).innerText),t.sel);if(!ok||x){if(few++<5)bad.push((ok?'잘못된 값: ':'내용이 안 나옴: ')+decodeURIComponent(u))}}
     if(few>5)bad.push(`그 밖에 ${few-5}곳 더`);n=L.length+'곳, 처음 화면 '+n}
  }catch(e){bad.push('열지 못함: '+e.message.split('\n')[0])}
  if(shot){fs.mkdirSync(shot,{recursive:true});await p.screenshot({path:path.join(shot,`${vn}_${t.name.replace(/\W+/g,m=>/[가-힣]/.test(m)?m:'_').replace(/[\/ ]/g,'_')}.png`)}).catch(()=>{})}
  await c.close();res.push({size:vn,name:t.name,url:t.url,chars:n,bad:[...new Set(bad)]});
  console.log(bad.length?'❌':'✅',vn,t.name,n+'자',[...new Set(bad)].join(' | '))}}};
await Promise.all([1,2,3,4].map(work));await b.close();srv.close();fs.writeFileSync(out,JSON.stringify(res,null,1));
const f=res.filter(r=>r.bad.length).length;console.log(`\n${res.length}개 가운데 실패 ${f}개`);process.exit(f?1:0)})();
