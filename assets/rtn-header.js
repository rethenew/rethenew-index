/* 리더뉴 공통 머리 줄 v1 (2026-12-13 · 리덱스 총괄 · 04 #34)
   모든 공개 페이지 맨 위에 같은 머리 줄 — 로고 · 100대 지속가능문제 · 기관 찾기 · 사회문제 · 환경문제 · 문의
   넣는 법(페이지 <body> 맨 처음):
     <script src="assets/rtn-header.js" data-page="sustain100" data-from="business" defer></script>
     (note/ 안 페이지는 ../assets/rtn-header.js)
   data-page: sustain100 | susindex | sindex | eindex | company | public | csr | climate | map | farm  → 지금 위치 표시
   data-from: 문의 index-ask?from= 값(기존 값 그대로)
   링크는 모두 rethenew.com 주소(target=_top) — 아임웹 안에서도 페이지 전체가 바뀜 */
(function(){
  var me=document.currentScript; if(!me) return;
  var page=me.getAttribute('data-page')||'', from=me.getAttribute('data-from')||page||'index';
  var B='https://rethenew.com/';
  var NAV=[['sustain100','100대 지속가능문제'],['susindex','기관 찾기'],['sindex','사회문제혁신'],['eindex','환경문제혁신']];
  var css='.rtnh{position:relative;z-index:30;background:rgba(255,255,255,.9);border-bottom:1px solid #DCE6F6;font-family:\'Freesentation\',\'Freesentation X\',\'Nanum Gothic\',sans-serif}'
   +'.rtnh *{box-sizing:border-box}.rtnh-in{max-width:1120px;margin:0 auto;padding:0 16px;display:flex;align-items:center;gap:14px;min-height:56px}'
   +'.rtnh-logo{display:flex;align-items:center;gap:8px;font-size:16.5px;font-weight:700;color:#18264A;text-decoration:none;white-space:nowrap;letter-spacing:-.01em}'
   +'.rtnh-logo span{color:#566583}.rtnh-logo svg{width:24px;height:24px;flex:none}'
   +'.rtnh-nav{display:flex;gap:2px;margin-left:auto;overflow-x:auto;scrollbar-width:none}.rtnh-nav::-webkit-scrollbar{display:none}'
   +'.rtnh-nav a{flex:none;font-size:14px;font-weight:600;color:#566583;text-decoration:none;padding:7px 11px;border-radius:10px;white-space:nowrap}'
   +'.rtnh-nav a:hover{background:rgba(102,151,214,.07);color:#18264A}'
   +'.rtnh-nav a.on{background:rgba(102,151,214,.14);color:#2F64B0;font-weight:700}'
   +'.rtnh-nav a.ask{color:#fff;background:linear-gradient(110deg,#2F64B0 0%,#3683B8 55%,#2B8C84 100%);margin-left:4px}'
   +'@media(max-width:720px){.rtnh-in{flex-wrap:wrap;gap:4px 10px;padding-block:8px}.rtnh-nav{margin-left:-6px;width:calc(100% + 22px);margin-right:-16px;padding-right:16px}.rtnh-nav a{font-size:13.5px;padding:6px 10px}}';
  var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  var cm='<svg viewBox="-4 -4 108 108" aria-hidden="true"><defs><linearGradient id="rtnhG" x1=".1" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#6697D6"/><stop offset=".55" stop-color="#6EADCF"/><stop offset="1" stop-color="#88D4C4"/></linearGradient></defs><path d="M82,42 C82,61 73,76 52,84 C56,80 57,77 55.6,73.5 A32,32 0 1 1 82,42 Z" fill="url(#rtnhG)"/><rect x="33.4" y="30.8" width="4.2" height="10.4" rx="2.1" fill="#1E2F55"/><rect x="52.9" y="30.8" width="4.2" height="10.4" rx="2.1" fill="#1E2F55"/></svg>';
  var h=document.createElement('header'); h.className='rtnh'; h.setAttribute('role','banner');
  h.innerHTML='<div class="rtnh-in"><a class="rtnh-logo" href="'+B+'sustain100" target="_top">'+cm+'리더뉴 지속가능 <span>INDEX</span></a>'
    +'<nav class="rtnh-nav" aria-label="리더뉴 INDEX">'+NAV.map(function(n){return '<a href="'+B+n[0]+'" target="_top"'+(n[0]===page?' class="on" aria-current="page"':'')+'>'+n[1]+'</a>'}).join('')
    +'<a class="ask" href="'+B+'index-ask?from='+encodeURIComponent(from)+'" target="_top">문의</a></nav></div>';
  function put(){ if(document.body){ document.body.insertBefore(h,document.body.firstChild); if(window.__pingHeight) window.__pingHeight(); } }
  if(document.body) put(); else document.addEventListener('DOMContentLoaded',put);
})();
