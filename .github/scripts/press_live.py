"""정책브리핑 보도자료 새 목록 → live/ (리덱스 · 2026-12-28)

- live/press.json  이름이 붙은 보도자료만, 최근 1년. 화면(note/)이 읽는다.
    items: {id, d 날짜, g 부처, t 제목, o [기관 번호], u [대학 번호], a [단체 이름]}
- live/list.txt    받은 목록 전체 최근 60일, 「번호|날짜|부처|제목」. 노트 「분배·게시」가 읽는다. 사람 이름이 들어가기 쉬운 제목은 비운다.

1시간마다 정책브리핑 보도자료 목록에서 새로 올라온 것을 받아, 제목에 이름이 그대로 나온
기관·기업·지자체(note/index.html) · 대학(note/univ/index.json) · 협회·단체(note/assoc/index.html)에 붙인다.
- 번호·날짜·부처·제목·주소만 저장(본문·요약 없음). 제목은 원문 그대로. 공공누리 제1유형, 출처 표시.
- 사람 이름이 들어가기 쉬운 제목(동정·인사 등)은 싣지 않는다.
- 새 보도자료가 없으면 파일을 바꾸지 않는다.
사용: python3 .github/scripts/press_live.py
"""
import collections, datetime, html, json, os, re, sys, time, urllib.error, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'live', 'press.json')
LST = os.path.join(ROOT, 'live', 'list.txt')
LIST = 'https://www.korea.kr/briefing/pressReleaseList.do'
VIEW = 'https://www.korea.kr/briefing/pressReleaseView.do?newsId='
KST = datetime.timezone(datetime.timedelta(hours=9))
KEEP_LIST, KEEP_MATCH = 60, 365  # 날
MAX_PAGES = 5

PEOPLE = re.compile(r'[가-힣]{3}\s*(물리치료사|간호사|교수|선수|주무관|연구관|연구사|소방관|경위|경감|박사|작가님|씨(?![가-힣]))|동정|임명|취임|이사장|사장에|원장에|선임|내정|인사발령|부고|조문|빈소|서거|별세|훈장|유족|'
                    r'(대통령|총리|장관|차관|차장|위원장|청장|처장|본부장|실장|국장|총장|시장님|지사|군수|구청장|의원|대행)(?!\s*(상|표창|급|회의|배(?![가-힣])))')
# 소식으로 붙이지 않는 것(감사·제재·사고·질병·행정 절차). list.txt에는 남는다.
NEG = re.compile(r'감사(?!\s*(패|장|의|하|합|를|인사))|적발|의혹|수사|비위|과징금|과태료|제재|고발|시정|횡령|담합|위반|부당|불이행|'
                 r'감독|조사\s*착수|사고|화재|지진|누출|붕괴|사망|확진|구제역|조류인플루엔자|돼지열병|럼피스킨|이의신청|동의의결|하도급|'
                 r'의결권|승인|기업결합|분할|합병|국무회의|중대본|위기\s*선제대응|고용위기|침해|이전후보지|주주총회|특보|방역')
# 기업·공공기관·지자체는 활동으로 볼 말이 제목에 있을 때만(대학·단체는 정부 보도자료에 드물게 나와 그대로 둔다)
ACT = re.compile(r'협약|맞손|손\s*잡|협력|협업|함께|기부|기탁|나눔|봉사|후원|지원|상생|동반|ESG|사회공헌|헌혈|수상|우수|인증|대상|'
                 r'캠페인|복지|돌봄|취약|장애|청소년|아동|어르신|노인|청년|환경|탄소|기후|재생|자원순환|생태|숲|산림|습지|나무|'
                 r'지역사회|주민|일자리|교육|안전|예방|보호|개선|공모전|정원|유산')


def get(page):
    url = LIST if page == 1 else f'{LIST}?pageIndex={page}'
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (compatible; press-list-reader/1.0)', 'Accept-Language': 'ko'})
    for i in range(3):  # 접속 시간 초과가 가끔 난다(12/28). 거절(HTTP 오류)은 다시 하지 않는다
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read().decode('utf-8', 'replace')
        except urllib.error.HTTPError:
            raise
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if i == 2:
                raise
            time.sleep(20)


def parse(h):
    """목록 한 쪽 → [(번호, 날짜, 부처, 제목)]"""
    out = []
    for m in re.finditer(r'<a[^>]+href="[^"]*pressReleaseView\.do\?newsId=(\d+)[^"]*"[^>]*>(.*?)</a>', h, re.S):
        block = m[2]
        t = re.search(r'<strong[^>]*>(.*?)</strong>', block, re.S)
        d = re.search(r'(20\d\d\.\d\d\.\d\d)', block)
        if not (t and d):
            continue
        clean = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()
        spans = [clean(s) for s in re.findall(r'<span[^>]*>(.*?)</span>', block, re.S)]
        dept = next((s for s in spans if s and re.fullmatch(r'[가-힣·ㆍ() ]{2,30}', s)), '')
        out.append((m[1], d[1], dept, clean(t[1])))
    return out


# ---------- 이름 맞추기 ----------
PART = '은는이가을를의와과에도로만'
SHORT_UNIV = {'한국과학기술원': ['KAIST', '카이스트'], '울산과학기술원': ['UNIST', '유니스트'], '광주과학기술원': ['GIST', '지스트'],
              '대구경북과학기술원': ['DGIST', '디지스트'], '포항공과대학교': ['포스텍', 'POSTECH']}


def base(n):
    return re.sub(r'\(.*?\)|㈜|주식회사|재단법인|사단법인|사회복지법인|의료법인|학교법인', '', n).split('_')[0].strip()


def hit(t, n):
    """이름이 낱말로 따로 서 있을 때만(앞뒤가 다른 글자면 버림, 조사 한 글자는 허용)"""
    for m in re.finditer(re.escape(n), t):
        p = t[m.start() - 1] if m.start() else ' '
        x, y = (t[m.end():m.end() + 2] + '  ')[:2]
        if re.match(r'[A-Za-z0-9가-힣]', p) or re.match(r'[A-Za-z0-9]', x):
            continue
        if re.match(r'[가-힣]', x) and not (x in PART and not re.match(r'[가-힣]', y)):
            continue
        return True
    return False


# 단체 이름 가운데 보통말과 같은 것은 제목에 나와도 그 단체라고 볼 수 없다 → 기관 이름 꼴로 끝나는 5글자 이상만
ASSOC_END = re.compile(r'(재단|협회|연합회|연합|학회|협의회|운동본부|본부|센터|연구원|연구소|복지회|봉사단|봉사회|청소년단|노인회|위원회|공동모금회|적십자사|진흥회|중앙회|조합|네트워크|은행|비전|대책|이웃스|유니세프한국위원회|생명의숲|YMCA|YWCA)$')


def names():
    N = []  # (이름, 칸, 번호)
    h = open(os.path.join(ROOT, 'note', 'index.html'), encoding='utf-8').read()
    ix = json.loads(re.search(r'<script id="D" type="application/json">(.*?)</script>', h, re.S)[1].replace('<\\/', '</'))
    for r in ix:
        if r[2] in ('C', 'P') and not (len(r) > 16 and isinstance(r[16], int) and r[16] >= 0):
            for n in {r[1], base(r[1])}:
                if len(n) >= 3:
                    N.append((n, 'o', r[0]))
    # 지자체는 이름 전체(광명시·거창군)가 나온 것만. 여러 시·도에 같은 이름이 있는 구(중구·동구 등)는 시·도까지 함께 나와야 함
    L = [r for r in ix if r[2] == 'L']
    cnt = collections.Counter(r[1].split(' ')[-1] for r in L)
    for r in L:
        y = r[1].split(' ')[-1]
        N.append((r[1], 'o', r[0]))
        if ' ' in r[1] and cnt[y] == 1 and len(y) >= 3:
            N.append((y, 'o', r[0]))
    for i, s in enumerate(json.load(open(os.path.join(ROOT, 'note', 'univ', 'index.json'), encoding='utf-8'))['schools']):
        b = base(s['n'])
        for n in [b] + SHORT_UNIV.get(b, []):
            N.append((n, 'u', i))
    h = open(os.path.join(ROOT, 'note', 'assoc', 'index.html'), encoding='utf-8').read()
    D = json.loads(re.search(r'<script id="data" type="application/json">(.*?)</script>', h, re.S)[1].replace('<\\/', '</'))
    for r in D['rows']:
        b = base(r[0])
        if len(b) >= 5 and ASSOC_END.search(b):
            N.append((b, 'a', r[0]))
    N.sort(key=lambda x: -len(x[0]))
    return N


def match(t, N):
    got = collections.defaultdict(list)
    left = t
    done = {}
    for n, k, i in N:
        if n in done:  # 같은 이름(캠퍼스 등)은 함께 붙임
            got[k].append(i)
        elif n in left and hit(left, n):
            got[k].append(i)
            done[n] = 1
    # 긴 이름 속 짧은 이름은 버림
    full = list(done)
    drop = {n for n in full if any(n != m and n in m and not hit(t.replace(m, ' ' * len(m)), n) for m in full)}
    if drop:
        bad = {(k, i) for n, k, i in N if n in drop} - {(k, i) for n, k, i in N if n in done and n not in drop}
        for k in got:
            got[k] = [i for i in got[k] if (k, i) not in bad]
    return {k: sorted(set(v), key=str) for k, v in got.items() if v}


def item(i, d, dept, t, N):
    """이름이 붙으면 dict, 아니면 None"""
    if PEOPLE.search(t) or NEG.search(t):
        return None
    m = match(t, N)
    if 'u' in m and re.search(r'신입생|수시|정시|입시|모집', t):
        del m['u']
    if 'o' in m and not ACT.search(t):
        del m['o']
    return dict({'id': i, 'd': d, 'g': dept, 't': t}, **m) if m else None


def save(rows, items, now):
    day = lambda n: (now - datetime.timedelta(days=n)).strftime('%Y.%m.%d')
    today = now.strftime('%Y.%m.%d')
    key = lambda x: (x[1], x[0])
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    rows = sorted((r for r in rows if day(KEEP_LIST) <= r[1]), key=key, reverse=True)
    with open(LST, 'w', encoding='utf-8') as f:
        for i, d, g, t in rows:
            f.write(f"{i}|{d}|{g}|{'' if PEOPLE.search(t) else t}\n")
    # 날짜가 오늘보다 뒤로 적힌 것은 화면에 쓰지 않는다(원문 목록의 입력 오류)
    items = sorted((x for x in items if day(KEEP_MATCH) <= x['d'] <= today), key=lambda x: (x['d'], x['id']), reverse=True)
    seen, uniq = set(), []  # 같은 보도자료를 두 번 올린 것은 하나만
    for x in items:
        if (x['d'], x['t']) not in seen:
            seen.add((x['d'], x['t']))
            uniq.append(x)
    items = uniq
    json.dump({'at': now.strftime('%Y.%m.%d %H:%M'), 'src': LIST, 'view': VIEW, 'items': items},
              open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    return items


def main():
    now = datetime.datetime.now(KST)
    rows = [tuple(l.rstrip('\n').split('|', 3)) for l in open(LST, encoding='utf-8')] if os.path.exists(LST) else []
    items = json.load(open(OUT, encoding='utf-8'))['items'] if os.path.exists(OUT) else []
    have = {r[0] for r in rows}
    new = []
    for p in range(1, MAX_PAGES + 1):
        page = parse(get(p))
        if p == 1 and not page:
            sys.exit('목록을 읽지 못함(화면 구조가 바뀌었거나 막힘)')
        fresh = [r for r in page if r[0] not in have]
        new += fresh
        have |= {r[0] for r in fresh}
        if len(fresh) < len(page) or not page:
            break
        time.sleep(2)
    if not new:
        print('새 보도자료 0건')
        return
    N = names()
    add = [x for x in (item(*r, N) for r in new) if x]
    ids = {x['id'] for x in add}
    save(rows + new, [x for x in items if x['id'] not in ids] + add, now)
    print(f'새 보도자료 {len(new)}건 · 이름이 붙은 것 {len(add)}건')


if __name__ == '__main__':
    main()
