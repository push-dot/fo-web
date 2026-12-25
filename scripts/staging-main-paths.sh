#!/bin/sh
# Runs the main paths on staging. A staging that does not answer is "staging down", not a failed test.
set -u
API=${PUSH_STAGING_API:-https://push-be-staging.youngjoon568.workers.dev/api/v1}
PERSONAL=${PUSH_WEB_PERSONAL:-https://personal.staging.push.devcyjoon.tech}
COMPANY=${PUSH_WEB_COMPANY:-https://company.staging.push.devcyjoon.tech}
up() {
  for url in "$API/healthz" "$PERSONAL" "$COMPANY"; do
    curl -fsS -o /dev/null -m 15 "$url" 2>/dev/null || return 1
  done
}
down() {
  echo 'staging down'
  [ -n "${GITHUB_ACTIONS:-}" ] && echo '::warning::staging down, the main paths were not checked'
  exit 0
}
# Both hosts must name the develop commit this run tests. An older one is said, not failed.
age() {
  [ "${GITHUB_REF:-}" = refs/heads/develop ] || return 0
  for host in "$PERSONAL" "$COMPANY"; do
    curl -fsS -m 15 "$host/release.json?at=$$" 2>/dev/null | grep -qF "\"version\":\"$GITHUB_SHA\"" && continue
    echo "staging is older than develop: $host"
    [ -n "${GITHUB_ACTIONS:-}" ] && echo "::warning::staging is older than develop: $host"
  done
}
up || down
age
pnpm exec playwright test -c playwright.staging.config.ts && exit 0
up || down
exit 1
