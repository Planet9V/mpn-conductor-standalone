#!/bin/bash

# verify_wiki.sh
# Automated audit tool for the Cyborg Conductor Wiki
# Checks for ghost pages, broken links, and outdated timestamps.

WIKI_ROOT="src/app/wiki"
WIKI_URL_PREFIX="/wiki"
EXIT_CODE=0

echo "🔍 Starting Wiki Verification Scan..."
echo "======================================"

# 1. SCAN FOR INTERNAL LINKS
# Pattern: href="/wiki/..."
echo "🔗 Checking internal links..."

# Find all internal links in .tsx files
links=$(grep -r "href=\"/wiki/" "$WIKI_ROOT" | awk -F 'href="' '{print $2}' | awk -F '"' '{print $1}')

for link in $links; do
    # Remove prefix /wiki/ to get file path relative to wiki root
    # e.g. /wiki/architecture/data-flow -> architecture/data-flow
    
    # Handle root /wiki case
    if [ "$link" == "/wiki" ]; then
        continue # valid
    fi

    # Trim leading /wiki/
    rel_path=${link#/wiki/}
    
    # Check if page.tsx exists at that location
    if [ ! -f "$WIKI_ROOT/$rel_path/page.tsx" ]; then
        echo "❌ BROKEN LINK: $link"
        echo "   Found in: $(grep -l "$link" -r "$WIKI_ROOT")"
        EXIT_CODE=1
    fi
done

if [ $EXIT_CODE -eq 0 ]; then
    echo "✅ All internal links are valid."
else
    echo "⚠️  Broken links detected."
fi

echo "======================================"
echo "📝 Checking for 'Stub' pages..."

# Find pages with less than 100 lines (heuristic for stubs)
stubs=$(find "$WIKI_ROOT" -name "page.tsx" -type f -print0 | xargs -0 wc -l | awk '$1 < 100 {print $2}')

for stub in $stubs; do
    if [[ "$stub" != *"total"* ]]; then
      echo "⚠️  Potential Stub (Short File): $stub"
    fi
done

echo "======================================"
echo "🕒 Checking Timestamps..."

# Check if 'Last Updated' is present in key files
key_files=(
    "$WIKI_ROOT/page.tsx"
    "$WIKI_ROOT/architecture/data-flow/page.tsx"
    "$WIKI_ROOT/features/physics/page.tsx"
)

for file in "${key_files[@]}"; do
    if grep -q "Last updated" "$file" || grep -q "Updated:" "$file"; then
        echo "✅ Timestamp present: $(basename $file)"
    else
        echo "❌ MISSING TIMESTAMP: $file"
        EXIT_CODE=1
    fi
done

echo "======================================"
if [ $EXIT_CODE -eq 0 ]; then
    echo "✅ WIKI VERIFICATION PASSED. READY FOR DEPLOY."
else
    echo "❌ WIKI VERIFICATION FAILED. FIX ERRORS ABOVE."
fi

exit $EXIT_CODE
