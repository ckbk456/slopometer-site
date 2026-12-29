#!/bin/sh
# Renders the site's see-through widget and chart pictures from the app's own SwiftUI views.
# Needs a Mac with the Xcode the app builds with.
#   tools/capture/capture.sh <app checkout> <release tag> <output folder>
# The app's source is exported from the tag into a scratch folder; nothing is installed,
# and the installed app's data is never read.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
app=$(cd "$1" && pwd)
tag=$2
mkdir -p "$3"
output=$(cd "$3" && pwd)
# Set CAPTURE_SCRATCH to an empty folder to keep the build between runs; it is reused.
if [ -n "${CAPTURE_SCRATCH:-}" ]; then
  scratch=$CAPTURE_SCRATCH
  mkdir -p "$scratch"
else
  scratch=$(mktemp -d "${TMPDIR:-/tmp}/slopometer-capture.XXXXXX")
  trap 'rm -rf "$scratch"' EXIT
fi

mkdir -p "$scratch/app"
git -C "$app" archive "$tag" | tar -x -C "$scratch/app"
cp -R "$here/Package.swift" "$here/Sources" "$scratch/"
views=$scratch/Sources/Capture
cp "$scratch"/app/Shared/*.swift "$scratch/app/App/MenuPanel.swift" \
  "$scratch/app/App/Glass.swift" "$views/"

# Liquid Glass is drawn by the window server, so it is blank offscreen. Turning off the
# compiler check picks the app's macOS 14 and 15 code instead, and the edits below take out the
# backgrounds that code draws: the page puts its own glass behind these see-through pictures.
sed -i '' 's/#if compiler(>=6.2)/#if compiler(>=99)/' "$views/Glass.swift" "$views/MenuPanel.swift"
sed -i '' -e 's/content.buttonStyle(.bordered)/content.buttonStyle(PanelButton())/' \
  -e 's/Color(nsColor: .windowBackgroundColor).opacity(0.82)/Color.clear/' "$views/MenuPanel.swift"
sed -i '' 's/background(.quaternary.opacity(0.5), in: shape)/self/' "$views/Glass.swift"
# On the desktop, macOS sets the numbers on the tiles a little lighter than an offscreen render.
sed -i '' 's/.font(.system(textStyle, design: .rounded, weight: .semibold))/.font(.system(textStyle, design: .rounded, weight: .medium))/' \
  "$views/WidgetContent.swift"

# Views the app keeps private to a file, copied out whole.
extract() { # <file> <first line of the declaration>
  awk -v start="$2" 'index($0, start) == 1 { on = 1 } on { print } on && /^}/ { exit }' \
    "$scratch/app/App/$1" | sed '1s/^private //'
  echo
}
{
  printf 'import AppKit\nimport SlopometerCore\nimport SwiftUI\n\n'
  extract MainView.swift 'private struct QuotaCard'
  extract MainView.swift 'private struct EvidenceRow'
  extract MainView.swift 'extension String'
  extract SlopometerApp.swift 'private struct MenuBarLabel'
} >"$views/Extracted.swift"

cd "$scratch"
swift build --product Capture
bin=$(swift build --show-bin-path)
# Image("octicon-…") looks in the main bundle, which for a tool is its own folder.
xcrun actool "$scratch/app/App/Assets.xcassets" --compile "$bin" --platform macosx \
  --minimum-deployment-target 14.0 --output-format human-readable-text >/dev/null
version=${tag#v}
build=$(git -C "$app" rev-list --count "$tag")
commit=$(git -C "$app" rev-parse --short=7 "$tag")
TZ=UTC CAPTURE_COMMIT=$commit CAPTURE_VERSION="$version ($build, $commit)" \
  "$bin/Capture" "$output" -AppleLocale en_US -AppleLanguages '(en)'
