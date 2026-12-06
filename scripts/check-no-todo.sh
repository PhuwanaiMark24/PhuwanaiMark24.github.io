#!/usr/bin/env bash
# Fails if a "[[TODO" Placeholder is in the build output (GLOSSARY "Placeholder").
#
# Usage: bash scripts/check-no-todo.sh   (after `npm run build`)
#
# Needs no server. It reads the files in .next directly:
#   .next/server/app  the pages' HTML, rendered on the server
#   .next/static      the JavaScript sent to the browser
# Text inside a client component (for example content/contact.ts, used by
# ContactForm) is not always in the page HTML. It is in .next/static, so a
# check of the HTML alone can miss it.
#
# "::error::" lines show up as red annotations in GitHub Actions.

dirs=(.next/server/app .next/static)

for dir in "${dirs[@]}"; do
  if [ ! -d "$dir" ]; then
    echo "::error::$dir not found. Run npm run build first."
    exit 1
  fi
done

# -r: search folders, -l: print only the file names, -F: plain text, not a regex.
found=$(grep -rlF '[[TODO' "${dirs[@]}")

if [ -n "$found" ]; then
  echo "::error::Placeholder '[[TODO' found in the build output. Fill it in before merging to main."
  echo "Files:"
  echo "$found"
  exit 1
fi

echo "No [[TODO Placeholder in the build output."
