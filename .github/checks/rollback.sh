#!/bin/sh
# 이전 판으로 되돌리기. 기록을 지우지 않고 「되돌림」 기록을 하나 더하며, 시험 도구(.github)는 지금 것을 그대로 둔다.
# 사용: sh rollback.sh <저장소 폴더> <되돌아갈 좋은 판> [--push]
#  --push가 없으면 바뀔 파일만 보여 준다. 있으면 rollback-<판> 브랜치로 올리니, PR을 열어 「공개 전 시험」을 통과한 뒤 합친다.
#  자료(data/)가 잘못됐을 때는 rethenew-data를 먼저 되돌린다. 여기만 되돌리면 자동 반영이 나쁜 자료를 다시 보낸다.
set -e
cd "$1"; GOOD="$(git rev-parse --short "$2")"
[ -z "$(git status --porcelain)" ] || { echo "저장하지 않은 변경이 있어 멈춥니다"; exit 1; }
git fetch -q origin main; git checkout -q -B "rollback-$GOOD" origin/main
git merge-base --is-ancestor "$GOOD" HEAD || { echo "main에 없는 판입니다: $GOOD"; exit 1; }
git rm -rq --cached .; git read-tree "$GOOD"; git checkout-index -fa; git clean -fdq
git rm -rq --cached .github 2>/dev/null || true; git checkout -q origin/main -- .github
git diff --cached --quiet HEAD && { echo "이미 같은 내용입니다"; exit 0; }
git diff --cached --stat HEAD | tail -8
git commit -q -m "[되돌림] $GOOD 판으로 · 지금 판 $(git rev-parse --short origin/main)"
if [ "$3" = --push ]; then git push -q -f origin "HEAD:refs/heads/rollback-$GOOD"; echo "rollback-$GOOD 브랜치로 올렸습니다. PR을 열어 주십시오"; else echo "아직 올리지 않았습니다"; fi
