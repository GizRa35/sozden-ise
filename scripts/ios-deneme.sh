#!/bin/bash
mkdir -p shots
APP=$(find ios/build/Build/Products/Release-iphonesimulator -maxdepth 1 -name '*.app' | head -1)
ID=$(xcrun simctl list devices available -j | python3 -c "import json,sys;d=json.load(sys.stdin)['devices'];print([x['udid'] for k in sorted(d) for x in d[k] if 'iPhone' in x['name'] and 'Pro' in x['name']][-1])")
xcrun simctl boot "$ID"; xcrun simctl bootstatus "$ID" -b
xcrun simctl install "$ID" "$APP"
# Gerçek Türkçe ses dosyasıyla baştan sona deneme (src/deneme.ts okur)
V=$(say -v '?' < /dev/null | awk '/tr_TR/{print $1; exit}')
say -v "${V:-Yelda}" -o /tmp/d.aiff "Ayşe cumaya kadar sunumu hazırlasın. Mehmet yarın saat üçte müşteriyi arayacak. Ben bütçeyi güncelleyeceğim." && afconvert -f m4af -d aac@24000 -c 1 -b 48000 /tmp/d.aiff /tmp/deneme.m4a
xcrun simctl launch "$ID" com.gizra35.sozdenise >/dev/null 2>&1; sleep 3; xcrun simctl terminate "$ID" com.gizra35.sozdenise
VERI=$(xcrun simctl get_app_container "$ID" com.gizra35.sozdenise data); mkdir -p "$VERI/Documents"; cp /tmp/deneme.m4a "$VERI/Documents/deneme.m4a"
(for k in $(seq 1 70); do xcrun simctl io "$ID" screenshot --type=jpeg "shots/$(printf %02d $k).jpg" >/dev/null 2>&1; sleep 2; done) &
SP=$!
xcrun simctl launch "$ID" com.gizra35.sozdenise > shots/baslat.txt 2>&1; date >> shots/baslat.txt
wait $SP
xcrun simctl spawn "$ID" log show --last 4m --predicate 'process == "SozdenIse"' --style compact 2>/dev/null | grep -E "ExceptionsManager|Unhandled|Error" | head -40 > shots/log.txt
cp ~/Library/Logs/DiagnosticReports/SozdenIse*.ips shots/ 2>/dev/null || true
xcrun simctl spawn "$ID" launchctl list | grep -i sozdenise >> shots/baslat.txt

cp "$VERI/Documents/deneme-sonuc.json" shots/ 2>/dev/null || echo "sonuç dosyası yok" > shots/deneme-sonuc.json
ls -la "$VERI/Documents" "$VERI/Documents/ses" > shots/dosyalar.txt 2>&1
