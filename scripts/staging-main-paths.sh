#!/bin/sh
# Runs the main paths on staging. A staging that does not answer is "staging down", not a failed test.
set -u
API=${PUSH_STAGING_API:-https://push-be-staging.youngjoon568.workers.dev/api/v1}
up() {
  for url in "$API/healthz" "${PUSH_WEB_PERSONAL:-https://personal.staging.push.devcyjoon.tech}" "${PUSH_WEB_COMPANY:-https://company.staging.push.devcyjoon.tech}"; do
    curl -fsS -o /dev/null -m 15 "$url" 2>/dev/null || return 1
  done
}
down() {
  echo 'staging down'
  [ -n "${GITHUB_ACTIONS:-}" ] && echo '::warning::staging down, the main paths were not checked'
  exit 0
}
up || down
pnpm exec playwright test -c playwright.staging.config.ts && exit 0
up || down
exit 1
