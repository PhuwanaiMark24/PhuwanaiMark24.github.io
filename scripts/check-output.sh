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

# 1b. The story page (v2): a <noscript> link to /details, Open Graph tags for a
#     shared link, and the og:image file must be served. `fetch /` left the page
#     in $body above, but only if it answered 200.
fetch /
if [ "$status" = 200 ]; then
  if ! echo "$body" | grep -q '<noscript>.*href="/details"'; then
    fail "Home page (/) has no <noscript> link to /details. Visitors without JavaScript cannot reach the plain page (app/(story)/page.tsx)."
  fi
  for og in title description type image; do
    if ! echo "$body" | grep -q "<meta property=\"og:$og\" content=\"[^\"]"; then
      fail "Home page (/) has no og:$og meta tag. Set openGraph in app/(story)/page.tsx."
    fi
  done
  # The og:image URL is absolute (it uses the Production URL). Take its path and
  # ask the site we are checking, so this also works on localhost and Previews.
  og_image=$(echo "$body" | grep -o '<meta property="og:image" content="[^"]*"' | head -1 | sed 's/.*content="//; s/"$//')
  og_path=$(echo "$og_image" | sed -E 's#^https?://[^/]+##')
  if [ -n "$og_path" ]; then
    og_status=$(curl -s -o /dev/null -w '%{http_code}' "$base_url$og_path")
    if [ "$og_status" != 200 ]; then
      fail "og:image ($og_path) returned HTTP $og_status, expected 200."
    fi
  fi
fi

# 1c. The details page (/details) holds the real text of the story. It must
#     exist, have no Placeholder and stay indexable. The old /skip link must
#     redirect to it (next.config.ts redirects).
fetch /details
if [ "$status" != 200 ]; then
  fail "Details page: GET /details returned HTTP $status, expected 200. Check app/details/page.tsx."
else
  check_no_todo /details
  if echo "$body" | grep -q "$noindex"; then
    fail "Details page (/details) has a noindex directive. Remove robots noindex from app/details/page.tsx."
  fi
fi
old_status=$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "$base_url/skip")
case "$old_status" in
  30[78]\ */details) ;;
  *) fail "Old link: GET /skip returned \"$old_status\", expected a redirect to /details. Check redirects() in next.config.ts." ;;
esac

# 1d. The nine room pictures the story uses must be served.
for room in room-1-morning room-desk-3840 room-notebook room-shelf room-board room-2-sunset room-3-dusk room-4-night room-5-lamp; do
  status=$(curl -s -o /dev/null -w '%{http_code}' "$base_url/story/rooms/$room.webp")
  if [ "$status" != 200 ]; then
    fail "Room picture missing: GET /story/rooms/$room.webp returned HTTP $status. Add it to public/story/rooms/."
  fi
done

# 1e. Round 2 (scenes 2 to 4): the handwriting pictures, the certificate photo
#     and the board/shelf/notebook words must be served.
for picture in handwriting/hand-lg-1 handwriting/hand-lg-2 handwriting/hand-lg-3 handwriting/hand-lg-4 certificate; do
  status=$(curl -s -o /dev/null -w '%{http_code}' "$base_url/story/$picture.webp")
  if [ "$status" != 200 ]; then
    fail "Story picture missing: GET /story/$picture.webp returned HTTP $status. Add it to public/story/."
  fi
done

# The real words of scenes 2, 3 and 4 are in the page (not only in pictures):
# the story page, for a screen reader, and the details page, for everyone.
for page in / /details; do
  fetch "$page"
  if [ "$status" = 200 ]; then
    for words in "Keep moving forward, and charge in." "The Mountain Is You" "I like action RPGs where I catch monsters, fight, farm for hours, and build something new." "AI HACKATHON ROUTE OPTIMIZATION 2026"; do
      if ! echo "$body" | grep -qF "$words"; then
        fail "Round 2 text missing on $page: \"$words\". Check content/story.ts and the scene."
      fi
    done
  fi
done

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

# 4b. The hidden 3D house (ADR-0004, ticket 24) answers, stays out of search
#     results (noindex and nofollow) and has no Placeholder.
fetch /house
if [ "$status" != 200 ]; then
  fail "House: GET /house returned HTTP $status, expected 200. Check app/house/page.tsx."
else
  check_no_todo /house
  if ! echo "$body" | grep -q "$noindex"; then
    fail "House (/house) has no noindex directive. Set robots: { index: false, follow: false } in app/house/page.tsx."
  fi
  if ! echo "$body" | grep -q '<meta name="robots" content="[^"]*nofollow'; then
    fail "House (/house) has no nofollow directive. Set robots: { index: false, follow: false } in app/house/page.tsx."
  fi
  # Ticket 25: the server HTML must already hold real links to /details, so
  # keyboard and no-JS visitors are never stuck (skip link and fallback link).
  if ! echo "$body" | grep -q '<a [^>]*href="/details"[^>]*>Skip to the plain page'; then
    fail "House (/house) server HTML has no skip link to /details. Check the skip link in app/house/page.tsx."
  fi
  if ! echo "$body" | grep -q '<a [^>]*href="/details"[^>]*>Open the plain page'; then
    fail "House (/house) server HTML has no fallback link to /details. Check components/house/HouseFallback.tsx."
  fi
fi

# 5. The /admin pages (ADR-0003, ticket 11). No session is needed and none is
#    given, so these checks never see a real Message.
#    5a. The login page answers, stays out of search results, has no Placeholder.
fetch /admin/login
if [ "$status" != 200 ]; then
  fail "Admin login: GET /admin/login returned HTTP $status, expected 200. Check app/admin/login/page.tsx."
else
  check_no_todo /admin/login
  if ! echo "$body" | grep -q "$noindex"; then
    fail "Admin login (/admin/login) has no noindex directive. Set robots: { index: false } in app/admin/login/page.tsx."
  fi
fi

#    5b. /admin without a session must send the visitor to the login page and
#        show nothing of the signed-in page. It is tried twice: with no cookie,
#        and with a made-up cookie (a forged session must not be believed).
#        The words below are the signed-in page's own words (content/admin.ts);
#        if they change there, change them here too.
check_admin_closed() {
  label="$1"
  shift
  response=$(curl -s -D - -w '\n%{http_code}' "$@" "$base_url/admin")
  code="${response##*$'\n'}"
  for signed_in_text in "Messages from the Contact form" "Delete for good" "Log out"; do
    if echo "$response" | grep -qF "$signed_in_text"; then
      fail "/admin ($label) shows signed-in text \"$signed_in_text\" without a session. Check requireAdmin() in lib/admin-auth.ts and the /admin layout and page."
    fi
  done
  case "$code" in
    30[1-8])
      if ! echo "$response" | grep -qi '^location: .*/admin/login'; then
        fail "/admin ($label) redirected somewhere other than /admin/login (HTTP $code)."
      fi
      ;;
    200)
      # Next can answer a redirect with a 200 page that carries the target.
      if ! echo "$response" | grep -q '/admin/login'; then
        fail "/admin ($label) returned HTTP 200 without sending the visitor to /admin/login."
      fi
      ;;
    *)
      fail "/admin ($label) returned HTTP $code, expected a redirect to /admin/login."
      ;;
  esac
}
check_admin_closed "no cookie"
check_admin_closed "forged cookie" -H "Cookie: admin_session=v1.9999999999.not-a-real-signature"

if [ "$failed" -eq 1 ]; then
  exit 1
fi
echo "Page checks passed."
