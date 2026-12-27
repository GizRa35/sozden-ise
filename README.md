# Sözden İşe: Sesli Not ve Görev

Toplantı kaydından görev, kişi ve tarih çıkaran iPhone uygulaması (Expo, yalnızca App Store; tr, en, de, es, fr).

- **Yazıya dökme:** `modules/soz-analiz` (iOS 26: SpeechAnalyzer, öncesi: cihaz içi SFSpeechRecognizer). Sunucu yok.
- **Görev bulma:** Apple Intelligence varsa `TaskFinder.swift`, sonucu `checkAi` metne göre doğrular. Yoksa `src/engine/extract.ts` kuralları.
- **Tarih:** her iki yolda da `src/engine/dates.ts`. **Test:** `test/motor.ts`
- **Pro:** `sozdenise_aylik`, `sozdenise_yillik`, `sozdenise_omur`. Ücretsiz: ayda 3 analiz, ödüllü reklam +1.
- **Mağaza:** `scripts/magaza-yazilari.py`, `scripts/gorseller.py`
- **Yayın:** `testflight` dalı deneme reklamıyla, `magaza-surumu` dalı gerçek reklamla paketler. `magaza` dalı mağaza bilgilerini günceller.

## Sıradaki aşama (gelir gelince hemen)
Zoom eklentisi, ardından Teams: toplantıya katılıp kaydeden bot. Sunucu ve yazıya dökme masrafı olduğu için ayrı, daha pahalı paket. Gizlilik metni ve "ses telefondan çıkmaz" sözü bu paket için ayrıca yazılmalı.
