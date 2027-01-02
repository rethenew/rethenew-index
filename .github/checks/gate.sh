#!/bin/bash
# 공개 전 시험 (2027-01-02 단장님). 지금 판(HEAD)을 공개 중인 판(origin/main)과 견주어 자료를 검사하고 화면을 열어 본다.
# 하나라도 걸리면 종료코드 1. 사용: bash .github/checks/gate.sh
set -eo pipefail
cd "$(git rev-parse --show-toplevel)"; C=.github/checks; W="$(mktemp -d)"; trap 'rm -rf "$W"' EXIT
say(){ echo "$1"; [ -z "$RESULT" ] || echo "- $1" >> "$RESULT"; }
CH="$(git -c core.quotepath=off diff --name-only origin/main HEAD)"
[ -n "$CH" ] || { echo "바뀐 것 없음"; exit 0; }
if ! grep -qv '^auto/' <<<"$CH"; then echo "결과 기록만 바뀌어 화면 시험은 건너뜁니다"; exit 0; fi
# 일부러 줄이거나 내릴 때, 되돌릴 때는 커밋 메시지에 표시가 있어야 통과한다
OK=""; M="$(git log --format=%B origin/main..HEAD)"; if grep -qE '\[줄이기 확인\]|^\[되돌림\]' <<<"$M"; then OK=--줄이기확인; fi
mkdir "$W/old"; git archive origin/main | tar -x -C "$W/old"
python3 $C/data_check.py . "$W/old" $OK 2>&1 | tee "$W/d.txt" || { say "❌ 공개 전 자료 검사에서 멈춤: $(grep -m3 '❌' "$W/d.txt" | tr '\n' ' ')"; echo "일부러 줄인 것이면 단장님 말씀을 확인한 뒤 커밋 메시지에 [줄이기 확인]을 적어 주십시오."; exit 1; }
if ! node -e "require('playwright')" 2>/dev/null; then
  P="${RUNNER_TEMP:-/tmp}/pw"; [ -d "$P/node_modules/playwright-core" ] || npm i --silent --no-audit --no-fund --prefix "$P" playwright-core@1.63.0
  export NODE_PATH="$P/node_modules" CHROME="${CHROME:-$(command -v google-chrome)}"
fi
node $C/screen_test.js . $C/pages.json "$W/r.json" 2>&1 | tee "$W/s.txt" || { say "❌ 공개 전 화면 시험에서 멈춤: $(grep -m3 '❌' "$W/s.txt" | tr '\n' ' ')"; exit 1; }
say "공개 전 시험 통과 · $(grep '자료 파일' "$W/d.txt") · 화면 $(tail -1 "$W/s.txt")"
