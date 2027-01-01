#!/bin/bash
# 시험을 통과한 판만 main에 올린다(자동 반영 전용). main은 「공개 전 시험」 표시가 붙은 판만 받는다.
# 필요한 것: origin에 쓸 수 있는 토큰(checkout이 넣음), STATUS_TOKEN(표시를 남기는 토큰), GITHUB_* 환경값
set -e
cd "$(git rev-parse --show-toplevel)"; TMP="tested-$GITHUB_RUN_ID-$RANDOM"; ok=0
trap 'git push -q origin --delete "$TMP" 2>/dev/null || true' EXIT
for i in 1 2 3; do
  git fetch -q origin main
  git merge-base --is-ancestor origin/main HEAD || git rebase -q origin/main
  [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ] || { echo "올릴 것 없음"; exit 0; }
  bash .github/checks/gate.sh
  S="$(git rev-parse HEAD)"; git push -q -f origin "HEAD:refs/heads/$TMP"
  curl -sSf -o /dev/null -X POST -H "Authorization: Bearer $STATUS_TOKEN" -H "Accept: application/vnd.github+json" \
    "$GITHUB_API_URL/repos/$GITHUB_REPOSITORY/statuses/$S" \
    -d "{\"state\":\"success\",\"context\":\"공개 전 시험\",\"description\":\"자료 검사와 화면 시험 통과\",\"target_url\":\"$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID\"}"
  if git push -q origin HEAD:main; then ok=1; break; fi
  sleep $((i*3))
done
[ "$ok" = 1 ] || { echo "❌ main 올리기 실패"; [ -z "$RESULT" ] || echo "- ❌ main 올리기 실패" >> "$RESULT"; exit 1; }
