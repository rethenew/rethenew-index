"""자료 파일 검사. 사용: python3 data_check.py <새 폴더> [이전 폴더]
① 열리는 JSON인지 ② 금지 문자열 ③ 휴대전화 번호 ④ 이전 판보다 줄 수가 10% 넘게 줄었는지, 파일이 사라졌는지. 걸리면 종료코드 1."""
import json,os,re,sys
SHRINK_OK='--줄이기확인' in sys.argv   # 일부러 줄인 경우: 줄어든 것만 알리고 통과시킨다
sys.argv=[a for a in sys.argv if not a.startswith('--')]
new=sys.argv[1]; old=sys.argv[2] if len(sys.argv)>2 else None
FORBID=['mailto:','ceo@','hani@','claude.ai/artifact']; TEL=re.compile(r'(?<![\d.\-/=_])01[016789][-. ]\d{3,4}[-. ]\d{4}(?!\d)')
def files(r): return {os.path.relpath(os.path.join(d,f),r) for d,_,fs in os.walk(r) if '.git' not in d.split(os.sep) for f in fs if f.endswith('.json')}
def cnt(v): return sum(map(cnt,v.values())) if isinstance(v,dict) else sum(map(cnt,v)) if isinstance(v,list) else 1
bad=[]; less=[]; N=files(new); O=files(old) if old else set()
for f in sorted(N):
    t=open(os.path.join(new,f),encoding='utf-8',errors='replace').read()
    try: v=json.loads(t)
    except Exception as e: bad.append(f'{f}: 열리지 않음 ({str(e)[:60]})'); continue
    bad+=[f'{f}: 금지 문자열 「{x}」' for x in FORBID if x in t]
    k=len(TEL.findall(t))
    if k: bad.append(f'{f}: 휴대전화 번호 꼴 {k}건')
    if f in O:
        try: a=cnt(json.load(open(os.path.join(old,f),encoding='utf-8')))
        except Exception: continue
        b=cnt(v)
        if a>50 and b<a*.9: less.append(f'{f}: 값이 줄어듦 {a:,} → {b:,}')
less+=[f'{f}: 이전 판에 있던 파일이 없음' for f in sorted(O-N)]
if SHRINK_OK: print(f'일부러 줄인 것으로 적힌 변경 {len(less)}건'); print('\n'.join('· '+x for x in less[:60]))
else: bad+=less
print(f'자료 파일 {len(N)}개 검사, 문제 {len(bad)}건'); print('\n'.join('❌ '+x for x in bad[:60])); sys.exit(1 if bad else 0)
