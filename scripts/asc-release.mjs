// Yeni App Store sürümünü hazırlar ve (SUBMIT=evet ise) Apple incelemesine gönderir.
// Ortam: VERSION (ör. 1.0.1), BUILD (ör. 5), WHATS_NEW, SUBMIT (evet/hayır)
import crypto from 'node:crypto';
import fs from 'node:fs';

const KEY_ID = process.env.EXPO_ASC_KEY_ID;
const ISSUER = process.env.EXPO_ASC_ISSUER_ID;
const APP_ID = process.env.ASC_APP_ID || fs.readFileSync('store/asc-app-id.txt', 'utf8').trim();
if (!APP_ID) throw new Error('store/asc-app-id.txt dosyasına App Store Connect uygulama numarası (Apple ID) yazılmalı.');
const VERSION = process.env.VERSION;
const BUILD = process.env.BUILD;
const WHATS_NEW = process.env.WHATS_NEW || 'Hata düzeltmeleri ve iyileştirmeler.';
const SUBMIT = (process.env.SUBMIT || '').toLowerCase() === 'evet';

const raw = fs.readFileSync(process.env.EXPO_ASC_API_KEY_PATH, 'utf8');
const body = raw.replace(/-----[^-]*-----/g, '').replace(/\\n/g, '').replace(/[^A-Za-z0-9+/=]/g, '');
const p8 = `-----BEGIN PRIVATE KEY-----\n${body.match(/.{1,64}/g).join('\n')}\n-----END PRIVATE KEY-----\n`;
const b64u = (b) => Buffer.from(b).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: 'ES256', kid: KEY_ID, typ: 'JWT' }));
  const c = b64u(JSON.stringify({ iss: ISSUER, iat: now, exp: now + 1000, aud: 'appstoreconnect-v1' }));
  const s = crypto.sign('sha256', Buffer.from(`${h}.${c}`), { key: p8, dsaEncoding: 'ieee-p1363' });
  return `${h}.${c}.${b64u(s)}`;
}
async function api(method, path, data) {
  const r = await fetch('https://api.appstoreconnect.apple.com' + (path.startsWith('/v2/') ? '' : '/v1') + path, {
    method, headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined,
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status}: ${t.slice(0, 2500)}`);
  return t ? JSON.parse(t) : {};
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 1) Yapının Apple'da işlenmesini bekle
let build = null;
for (let i = 0; i < 40; i++) {
  const res = await api('GET', `/builds?filter[app]=${APP_ID}&filter[version]=${BUILD}&limit=1`);
  build = res.data[0];
  const st = build?.attributes?.processingState;
  console.log(`Yapı ${BUILD}: ${st || 'henüz görünmüyor'}`);
  if (st === 'VALID') break;
  if (st === 'INVALID' || st === 'FAILED') throw new Error('Yapı Apple tarafında geçersiz sayıldı.');
  await sleep(30000);
}
if (build?.attributes?.processingState !== 'VALID') throw new Error('Yapı zamanında hazır olmadı, sonra tekrar çalıştırın.');
if (build.attributes.usesNonExemptEncryption == null) {
  await api('PATCH', `/builds/${build.id}`, { data: { type: 'builds', id: build.id, attributes: { usesNonExemptEncryption: false } } });
  console.log('Şifreleme beyanı: standart dışı şifreleme yok ✅');
}

// 1b) İçerik hakları beyanı (üçüncü taraf içerik yok)
try {
  await api('PATCH', `/apps/${APP_ID}`, { data: { type: 'apps', id: APP_ID, attributes: { contentRightsDeclaration: 'DOES_NOT_USE_THIRD_PARTY_CONTENT' } } });
  console.log('İçerik hakları beyanı: üçüncü taraf içerik yok ✅');
} catch (e) { console.log('İçerik hakları beyanı yazılamadı: ' + String(e).slice(0, 300)); }

// 2) Sürümü bul ya da oluştur
const vers = await api('GET', `/apps/${APP_ID}/appStoreVersions?filter[platform]=IOS&limit=10`);
let ver = vers.data.find((v) => v.attributes.versionString === VERSION);
// Düzenlenebilir (henüz gönderilmemiş) bir sürüm varsa onu kullan, numarasını güncelle
if (!ver) {
  const editable = vers.data.find((v) => ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED'].includes(v.attributes.appStoreState || v.attributes.appVersionState));
  if (editable) {
    if (editable.attributes.versionString !== VERSION) {
      await api('PATCH', `/appStoreVersions/${editable.id}`, { data: { type: 'appStoreVersions', id: editable.id, attributes: { versionString: VERSION } } });
      console.log(`Hazırlanan sürüm ${editable.attributes.versionString} → ${VERSION} olarak güncellendi ✅`);
    }
    ver = editable;
  }
}
if (!ver) {
  ver = (await api('POST', '/appStoreVersions', { data: { type: 'appStoreVersions',
    attributes: { platform: 'IOS', versionString: VERSION, releaseType: 'AFTER_APPROVAL' },
    relationships: { app: { data: { type: 'apps', id: APP_ID } } } } })).data;
  console.log(`Sürüm ${VERSION} oluşturuldu ✅`);
} else console.log(`Sürüm ${VERSION} zaten var (durum: ${ver.attributes.appStoreState})`);

// 2b) Sürüm başka bir yapıyla incelemede bekliyorsa gönderimi geri çek (yapı değiştirilebilsin)
if (['WAITING_FOR_REVIEW', 'READY_FOR_REVIEW'].includes(ver.attributes.appStoreState)) {
  const cur = await api('GET', `/appStoreVersions/${ver.id}/build`);
  if (cur.data?.id !== build.id) {
    const subs = await api('GET', `/reviewSubmissions?filter[app]=${APP_ID}&filter[platform]=IOS&filter[state]=WAITING_FOR_REVIEW,READY_FOR_REVIEW&limit=5`);
    for (const s of subs.data) {
      await api('PATCH', `/reviewSubmissions/${s.id}`, { data: { type: 'reviewSubmissions', id: s.id, attributes: { canceled: true } } });
      console.log('Önceki gönderim geri çekildi (yeni yapı eklenecek).');
    }
    for (let i = 0; i < 20; i++) {
      await sleep(15000);
      const v = (await api('GET', `/appStoreVersions/${ver.id}`)).data;
      console.log(`Sürüm durumu: ${v.attributes.appStoreState}`);
      if (!['WAITING_FOR_REVIEW', 'READY_FOR_REVIEW'].includes(v.attributes.appStoreState)) { ver = v; break; }
    }
  }
}

// 3) "Bu sürümde yenilikler" metni
const locs = await api('GET', `/appStoreVersions/${ver.id}/appStoreVersionLocalizations`);
for (const l of locs.data) {
  try {
    await api('PATCH', `/appStoreVersionLocalizations/${l.id}`, { data: { type: 'appStoreVersionLocalizations', id: l.id, attributes: { whatsNew: WHATS_NEW } } });
    console.log(`Yenilikler metni yazıldı (${l.attributes.locale}) ✅`);
  } catch (e) {
    console.log(`Yenilikler metni yazılmadı (ilk sürümde gerekmez): ${String(e).slice(0, 120)}`);
  }
}

// 4) Yapıyı sürüme bağla
await api('PATCH', `/appStoreVersions/${ver.id}/relationships/build`, { data: { type: 'builds', id: build.id } });
console.log(`Yapı ${BUILD} sürüme bağlandı ✅`);

// 5) İncelemeye gönder
if (!SUBMIT) {
  // Göndermeden önce eksik listesi
  const say = async (n, f) => { try { console.log(n + ':', await f()); } catch (e) { console.log(n + ': HATA ' + String(e).slice(0, 200)); } };
  await say('Bağlı yapı', async () => (await api('GET', `/appStoreVersions/${ver.id}/build`)).data?.attributes?.version);
  await say('Sürüm', async () => { const v = (await api('GET', `/appStoreVersions/${ver.id}`)).data.attributes; return `${v.versionString} ${v.appStoreState} yayın: ${v.releaseType} telif: ${v.copyright}`; });
  await say('İnceleme telefonu', async () => ((await api('GET', `/appStoreVersions/${ver.id}/appStoreReviewDetail`)).data.attributes.contactPhone ? 'var' : 'YOK'));
  for (const l of (await api('GET', `/appStoreVersions/${ver.id}/appStoreVersionLocalizations`)).data) await say('Dil ' + l.attributes.locale, async () => {
    const sets = (await api('GET', `/appStoreVersionLocalizations/${l.id}/appScreenshotSets`)).data;
    let n = 0; for (const x of sets) n += (await api('GET', `/appScreenshotSets/${x.id}/appScreenshots`)).data.filter((y) => y.attributes.assetDeliveryState?.state === 'COMPLETE').length;
    return `açıklama ${l.attributes.description?.length ?? 0}, anahtar ${l.attributes.keywords?.length ?? 0}, destek ${l.attributes.supportUrl ? 'var' : 'YOK'}, görsel ${n}`;
  });
  const info = (await api('GET', `/apps/${APP_ID}/appInfos`)).data[0];
  await say('Kategori', async () => (await api('GET', `/appInfos/${info.id}/primaryCategory`)).data?.id);
  for (const l of (await api('GET', `/appInfos/${info.id}/appInfoLocalizations`)).data) console.log('Ad', l.attributes.locale, '|', l.attributes.name, '|', l.attributes.subtitle, '| gizlilik', l.attributes.privacyPolicyUrl ? 'var' : 'YOK');
  await say('Uygulama fiyatı', async () => ((await api('GET', `/apps/${APP_ID}/appPriceSchedule`)).data ? 'var' : 'YOK'));
  for (const g of (await api('GET', `/apps/${APP_ID}/subscriptionGroups`)).data) for (const x of (await api('GET', `/subscriptionGroups/${g.id}/subscriptions`)).data) console.log('Abonelik', x.attributes.productId, x.attributes.state);
  for (const x of (await api('GET', `/v1/apps/${APP_ID}/inAppPurchasesV2`.replace('/v1/', '/'))).data) console.log('Ürün', x.attributes.productId, x.attributes.state);
  console.log('SUBMIT=hayır: gönderilmedi.');
  process.exit(0);
}

// 5) Sürüm + abonelik grubu + abonelikler + ömür boyu ürün TEK gönderimde gider. Biri bile eksikse GÖNDERİLMEZ.
const taslak = (list, ad) => {
  const v = list.data.find((x) => ['PREPARE_FOR_SUBMISSION', 'READY_FOR_REVIEW', 'DEVELOPER_REJECTED'].includes(x.attributes.state));
  console.log(`${ad}: ${list.data.map((x) => x.attributes.state).join(', ') || 'sürüm yok'}`);
  if (!v) throw new Error(`${ad} için gönderilecek taslak yok`);
  return v.id;
};
const parcalar = [['Uygulama sürümü', 'appStoreVersion', 'appStoreVersions', ver.id]];
for (const g of (await api('GET', `/apps/${APP_ID}/subscriptionGroups`)).data) {
  parcalar.push(['Abonelik grubu', 'subscriptionGroupVersion', 'subscriptionGroupVersions', taslak(await api('GET', `/subscriptionGroups/${g.id}/versions`), 'Abonelik grubu')]);
  for (const x of (await api('GET', `/subscriptionGroups/${g.id}/subscriptions`)).data)
    parcalar.push([x.attributes.productId, 'subscriptionVersion', 'subscriptionVersions', taslak(await api('GET', `/subscriptions/${x.id}/versions`), x.attributes.productId)]);
}
for (const x of (await api('GET', `/apps/${APP_ID}/inAppPurchasesV2?limit=50`)).data)
  parcalar.push([x.attributes.productId, 'inAppPurchaseVersion', 'inAppPurchaseVersions', taslak(await api('GET', `/v2/inAppPurchases/${x.id}/versions`), x.attributes.productId)]);
if (parcalar.length !== 5) throw new Error(`5 parça bekleniyordu, ${parcalar.length} bulundu; gönderilmedi`);

const acik = await api('GET', `/reviewSubmissions?filter[app]=${APP_ID}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW&limit=5`);
const sub = acik.data[0] ?? (await api('POST', '/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' },
  relationships: { app: { data: { type: 'apps', id: APP_ID } } } } })).data;
const INC = parcalar.map((x) => x[1]).filter((x, i, a) => a.indexOf(x) === i).join(',');
const icindekiler = async () => (await api('GET', `/reviewSubmissions/${sub.id}/items?include=${INC}&limit=50`)).data
  .flatMap((it) => Object.values(it.relationships ?? {}).map((r) => r?.data?.id).filter(Boolean));
let var_ = await icindekiler();
for (const [ad, rel, type, id] of parcalar) {
  if (var_.includes(id)) { console.log(`Zaten gönderimde: ${ad}`); continue; }
  try {
    await api('POST', '/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: {
      reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.id } }, [rel]: { data: { type, id } } } } });
    console.log(`Gönderime eklendi: ${ad} ✅`);
  } catch (e) { console.log(`EKLENEMEDİ ${ad}: ` + String(e).slice(0, 1800)); }
}
var_ = await icindekiler();
const eksik = parcalar.filter((x) => !var_.includes(x[3])).map((x) => x[0]);
if (eksik.length) { console.log('GÖNDERİLMEDİ, gönderimde eksik: ' + eksik.join(', ')); process.exit(1); }
await api('PATCH', `/reviewSubmissions/${sub.id}`, { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } });
console.log(`Gönderim durumu: ${(await api('GET', `/reviewSubmissions/${sub.id}`)).data.attributes.state}`);
console.log(`Sürüm durumu: ${(await api('GET', `/appStoreVersions/${ver.id}`)).data.attributes.appStoreState}`);
console.log(`Sürüm ${VERSION} Apple incelemesine gönderildi ✅`);
