# Eval Sistemi (v0.2)

## Konum

- Dashboard: `/admin/evals`
- Veri tabloları: `evalCases`, `evalRuns`

## Desteklenen Metrikler

- `citationCoverage`
- `refusalAccuracy`
- `retrievalHitRate`
- `wrongSourceRate`
- `jsonValidityRate`
- `averageLatency`
- `averageCost`

## Çalıştırma Akışı

1. Admin eval vakalarını `evalCases` içine ekler.
2. Dashboard üzerinden `Eval Çalıştır` tetiklenir.
3. Sistem retrieval tabanlı davranış tahmini yapar ve run sonucunu `evalRuns` tablosuna kaydeder.
4. Sonuçlar UI’da listelenir, istenirse JSON export alınır.

## Notlar

- v0.2 eval pipeline retrieval kalitesi ve refusal doğruluğunu sürekli izlemeye odaklıdır.
- Her run kaydı tarih/saat bazında saklanır; regresyon karşılaştırması için geçmiş run’lar korunur.

