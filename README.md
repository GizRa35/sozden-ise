# Sözden İşe: Sesli Not ve Görev

Toplantı kaydından görev, kişi ve tarih çıkaran iPhone uygulaması (Expo, yalnızca App Store; tr, en, de, es, fr).

- **Yazıya dökme:** `modules/soz-analiz` (iOS 26: SpeechAnalyzer, öncesi: cihaz içi SFSpeechRecognizer). Sunucu yok.
- **Görev bulma:** Apple Intelligence varsa `TaskFinder.swift`, sonucu `checkAi` metne göre doğrular. Yoksa `src/engine/extract.ts` kuralları.
- **Tarih:** her iki yolda da `src/engine/dates.ts`. **Test:** `test/motor.ts`
- **Pro:** `sozdenise_aylik`, `sozdenise_yillik`, `sozdenise_omur`. Ücretsiz: ayda 3 analiz, ödüllü reklam +1.
- **Mağaza:** `scripts/magaza-yazilari.py`, `scripts/gorseller.py`
- **Eksik:** `src/config.ts` ve `app.json` içindeki AdMob kimlikleri (şu an Google deneme kimlikleri), `store/asc-app-id.txt`
