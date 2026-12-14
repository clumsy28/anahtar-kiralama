#!/usr/bin/env bash
# Mac + Xcode ile App Store Connect'e yüklenebilir .ipa üretir (Expo hesabı gerekmez).
#   APPLE_TEAM_ID=ABCDE12345 npm run ios:ipa            → cikti/Anahtar.ipa (Transporter ile yüklenir)
#   APPLE_TEAM_ID=ABCDE12345 YUKLE=1 npm run ios:ipa    → arşivi doğrudan App Store Connect'e yükler
#   IMZASIZ=1 npm run ios:ipa                           → imzasız arşiv (yalnızca derlemenin denenmesi için)
# Xcode > Settings > Accounts bölümünde geliştirici hesabıyla oturum açılmış olmalıdır.
set -euo pipefail
cd "$(dirname "$0")/.."
npx expo prebuild --platform ios --clean
WS=$(ls -d ios/*.xcworkspace | head -1)
SEMA=$(basename "$WS" .xcworkspace)
mkdir -p cikti
ARSIV=cikti/Anahtar.xcarchive
if [ "${IMZASIZ:-}" = "1" ]; then
  xcodebuild -workspace "$WS" -scheme "$SEMA" -configuration Release -destination "generic/platform=iOS" \
    -archivePath "$ARSIV" archive CODE_SIGNING_ALLOWED=NO -quiet
  echo "İmzasız arşiv hazır: $ARSIV"; exit 0
fi
: "${APPLE_TEAM_ID:?APPLE_TEAM_ID tanımlayın (developer.apple.com > Account > Membership details > Team ID)}"
xcodebuild -workspace "$WS" -scheme "$SEMA" -configuration Release -destination "generic/platform=iOS" \
  -archivePath "$ARSIV" archive DEVELOPMENT_TEAM="$APPLE_TEAM_ID" CODE_SIGN_STYLE=Automatic -allowProvisioningUpdates
HEDEF=$([ "${YUKLE:-}" = "1" ] && echo upload || echo export)
cat > cikti/ExportOptions.plist <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>method</key><string>app-store-connect</string>
  <key>teamID</key><string>${APPLE_TEAM_ID}</string>
  <key>signingStyle</key><string>automatic</string>
  <key>destination</key><string>${HEDEF}</string>
  <key>uploadSymbols</key><true/>
</dict></plist>
PLIST
xcodebuild -exportArchive -archivePath "$ARSIV" -exportPath cikti -exportOptionsPlist cikti/ExportOptions.plist -allowProvisioningUpdates
if [ "$HEDEF" = "upload" ]; then echo "Derleme App Store Connect'e yüklendi (TestFlight'ta işlenmesi 10-30 dk sürer)."; else ls cikti/*.ipa && echo "IPA hazır; Transporter uygulamasıyla App Store Connect'e yükleyin."; fi
