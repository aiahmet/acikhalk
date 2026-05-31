# Gizlilik Katmanı (v0.2)

## PII Tespiti

Algılanan desenler:

- T.C. kimlik numarası
- E-posta
- Telefon
- Adres benzeri ifade

## PII Modları

- `off`: yalnızca tespit, müdahale yok
- `warn`: kullanıcıya uyarı, metin olduğu gibi kalır
- `redact`: hassas alanlar redakte edilir
- `block`: hassas içerik varsa yanıt süreci bloklanır

Önerilen varsayılan:

- `redact`

## Ek Ayarlar

- `noRetention`: sorular ham haliyle saklanmaz
- `loggingMode`:
  - `full`: retrieval debug dahil ayrıntılı log
  - `minimal`: sınırlı kayıt
  - `none`: soru metni yerine placeholder saklama

## Davranış Özeti

1. Soru gönderimi öncesi PII taraması yapılır.
2. Mode’a göre uyarı/redaksiyon/blok uygulanır.
3. Bloklanan sorular deterministik refusal olarak döner.
4. No-retention açıksa ham kullanıcı sorusu kalıcı depoya yazılmaz.

