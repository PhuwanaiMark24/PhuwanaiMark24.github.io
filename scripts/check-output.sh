#!/usr/bin/env bash
# Checks the built site over HTTP before it is deployed (spec: Hosting and build).
#
# Usage:
#   bash scripts/check-output.sh          Start `next start` on the last
#                                         `npm run build`, check it, stop it.
#   bash scripts/check-output.sh <url>    Check a site that is already running,
#                                         e.g. a Vercel Preview URL.
#
# Runs every check, prints one clear error per problem, then exits 1 if any
# check failed. "::error::" lines show up as red annotations in GitHub Actions.

port=3100
base_url="${1:-}"
failed=0

fail() {
  echo "::error::$1"
  failed=1
}

if [ -z "$base_url" ]; then
  if [ ! -f .next/BUILD_ID ]; then
    echo "::error::No production build found (.next/BUILD_ID). Run npm run build first."
    exit 1
  fi

  base_url="http://localhost:$port"
  server_log=$(mktemp)

  # Run the Next.js binary directly (not through npx), so $server_pid is the
  # server itself and `kill` stops it.
  node node_modules/next/dist/bin/next start -p "$port" >"$server_log" 2>&1 &
  server_pid=$!

  # Always stop the server when this script exits, even after a failed check.
  trap 'kill "$server_pid" 2>/dev/null; rm -f "$server_log"' EXIT

  # Wait up to 30 seconds for the server to answer.
  for _ in $(seq 1 30); do
    if curl -s -o /dev/null "$base_url/"; then
      break
    fi
    if ! kill -0 "$server_pid" 2>/dev/null; then
      echo "::error::next start exited before it was ready. Its output:"
      cat "$server_log"
      exit 1
    fi
    sleep 1
  done
fi

base_url="${base_url%/}"
echo "Checking $base_url"

# Downloads a page into $body and its HTTP status code into $status.
fetch() {
  body=$(curl -s -w '\n%{http_code}' "$base_url$1")
  status="${body##*$'\n'}"
  body="${body%$'\n'*}"
}

# A robots meta tag whose content includes "noindex".
noindex='<meta name="robots" content="[^"]*noindex'

# No Placeholder may reach the live site (GLOSSARY "Placeholder").
check_no_todo() {
  if echo "$body" | grep -qF '[[TODO'; then
    fail "Placeholder '[[TODO' found on $1. Fill it in before deploying."
  fi
}

# 1. The home page must exist, have no Placeholder and stay indexable.
fetch /
if [ "$status" != 200 ]; then
  fail "Home page: GET / returned HTTP $status, expected 200."
else
  check_no_todo /
  if echo "$body" | grep -q "$noindex"; then
    fail "Home page (/) has a noindex directive. Remove robots noindex from the home page metadata."
  fi
fi

# 2. The Styleguide must exist, have no Placeholder and stay out of search results.
fetch /styleguide
if [ "$status" != 200 ]; then
  fail "Styleguide: GET /styleguide returned HTTP $status, expected 200."
else
  check_no_todo /styleguide
  if ! echo "$body" | grep -q "$noindex"; then
    fail "Styleguide (/styleguide) has no noindex directive. Set robots: { index: false } in app/styleguide/page.tsx."
  fi
fi

# 3. The Privacy page must exist (the Contact form's consent links to it),
#    have no Placeholder and stay indexable (BRIEF §5).
fetch /privacy
if [ "$status" != 200 ]; then
  fail "Privacy page missing: GET /privacy returned HTTP $status, expected 200. Add app/privacy/page.tsx."
else
  check_no_todo /privacy
  if echo "$body" | grep -q "$noindex"; then
    fail "Privacy page (/privacy) has a noindex directive. Remove robots noindex from app/privacy/page.tsx."
  fi
fi

# 4. The Resume is the main call to action, so its link must not 404.
status=$(curl -s -o /dev/null -w '%{http_code}' "$base_url/resume.pdf")
if [ "$status" != 200 ]; then
  fail "Resume missing: GET /resume.pdf returned HTTP $status. Add public/resume.pdf."
fi

if [ "$failed" -eq 1 ]; then
  exit 1
fi
echo "Page checks passed."
