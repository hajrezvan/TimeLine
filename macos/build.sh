#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(cat macos/version.txt)
app=dist/Hamdore.app
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources/public"
cp public/* "$app/Contents/Resources/public/"
cp macos/bridge.js "$app/Contents/Resources/"
cat > "$app/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>com.hajrezvan.hamdore</string>
<key>CFBundleExecutable</key><string>Hamdore</string>
<key>CFBundleName</key><string>Hamdore</string>
<key>CFBundleDisplayName</key><string>هم‌دوره</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleVersion</key><string>$version</string>
<key>CFBundleShortVersionString</key><string>$version</string>
<key>LSMinimumSystemVersion</key><string>14.0</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
plutil -lint "$app/Contents/Info.plist"
swiftc -swift-version 5 -O -target arm64-apple-macos14.0 macos/main.swift -o "$app/Contents/MacOS/Hamdore"
lipo "$app/Contents/MacOS/Hamdore" -verify_arch arm64
codesign --force --sign - "$app"
codesign --verify --strict --verbose "$app"
"$app/Contents/MacOS/Hamdore" --self-test
cd dist
zip="Hamdore-$version-macOS-arm64.zip"
ditto -c -k --keepParent Hamdore.app "$zip"
shasum -a 256 "$zip" > SHA256SUMS
