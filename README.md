# Smilo: Aligner & Retainer Timer

Şeffaf plak (aligner) ve retainer takma süresi takibi. Expo, yalnızca iPhone (App Store); tr, en, de, es, fr, pt. Sunucu yok, tüm veri telefonda.

- **Takip:** `src/wear.ts` (gün hesabı, seri, ortalama). Deneme: `test/wear.test.ts`
- **Hatırlatma ve canlı sayaç:** `src/actions.ts`, `modules/smilo-live` (ActivityKit), widget: `scripts/SmiloWidgets.swift.txt` (+ `scripts/widget-yerli.mjs`)
- **Pro:** `smilo_aylik`, `smilo_yillik`, `smilo_omur`. Ücretsiz: reklamlı; ödüllü reklamla bir PDF rapor.
- **Yayın:** `smilo-kimlik` dalı uygulama kimliklerini kaydeder, `smilo-testflight` dalı deneme reklamıyla paketleyip TestFlight'a yükler, `smilo-magaza-surumu` gerçek reklamla paketler.
- Bu dal Sözden İşe deposunda durur, çünkü Apple anahtarı (ASC_API_KEY_P8) bu depoda.

- App Store Connect: 6853583469
