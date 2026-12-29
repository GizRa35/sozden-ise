// expo prebuild sonrası çalışır: expo-widgets'ın JavaScript ile çizen iPhone widget'larını,
// görseli doğrudan dosyadan okuyan yerel SwiftUI widget'larıyla değiştirir.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const app = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8')).expo;
const plug = app.plugins.find((p) => Array.isArray(p) && p[0] === 'expo-widgets')[1];
const dir = path.join(root, 'ios', 'ExpoWidgetsTarget');
const hedef = path.join(dir, 'SmiloToggle.swift');
if (!fs.existsSync(hedef)) throw new Error('SmiloToggle.swift yok: önce expo prebuild çalışmalı');
fs.copyFileSync(path.join(root, 'scripts/SmiloWidgets.swift.txt'), hedef);

// Widget'ı React Native'den ayır: yoksa bellek sınırını aşıp gri kutu olarak kalır.
const names = [...plug.widgets.map((w) => `    ${w.name}()`), '    SmiloLiveActivity()'].join('\n');
fs.writeFileSync(path.join(dir, 'index.swift'), `import WidgetKit
import SwiftUI
import ActivityKit

@main
struct SmiloWidgetBundle: WidgetBundle {
  var body: some Widget {
${names}
  }
}
`);
console.log('index.swift: Smilo düğmesi ve canlı sayaç');

const podfile = path.join(root, 'ios', 'Podfile');
let pod = fs.readFileSync(podfile, 'utf8');
const reqLine = pod.split('\n').find((l) => l.includes('expo-widgets/package.json') && l.includes('scripts/autolinking'));
const start = reqLine ? pod.indexOf(reqLine) : -1;
const tgt = pod.indexOf('target "ExpoWidgetsTarget" do');
if (start >= 0 && tgt > start) {
  // hedef bloğu: "target ... do" ile başlayıp en dıştaki "end" ile biter
  const lines = pod.slice(tgt).split('\n');
  let depth = 0, n = 0;
  for (; n < lines.length; n++) {
    const l = lines[n].trim();
    if (/\bdo(\s*\|.*\|)?$/.test(l) || /^(if|unless|case|begin|def)\b/.test(l)) depth++;
    if (l === 'end') { depth--; if (depth === 0) break; }
  }
  const endIdx = tgt + lines.slice(0, n + 1).join('\n').length;
  pod = pod.slice(0, start) + pod.slice(endIdx);
  pod = pod.replace(/^\s*expo_widgets_post_install\(installer\)\s*\n/m, '');
  fs.writeFileSync(podfile, pod);
  console.log('Podfile: widget hedefinden React Native çıkarıldı');
} else throw new Error('Podfile içinde ExpoWidgetsTarget bloğu bulunamadı');

// Düğme uygulamayla veri paylaşmaz: App Group yetkisini kaldır (Apple'da ayrıca kayıt ister, imzayı durdurur)
for (const d of fs.readdirSync(path.join(root, 'ios'))) {
  const full = path.join(root, 'ios', d);
  if (!fs.statSync(full).isDirectory() || d === 'Pods') continue;
  for (const f of fs.readdirSync(full).filter((x) => x.endsWith('.entitlements'))) {
    const file = path.join(full, f);
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/\s*<key>com\.apple\.security\.application-groups<\/key>\s*<array>[\s\S]*?<\/array>/, ''));
    console.log('yetkiler:', d + '/' + f, /application-groups/.test(fs.readFileSync(file, 'utf8')) ? 'HATA' : 'temiz');
  }
}
