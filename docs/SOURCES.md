# MVP Kaynak Kapsamı

v0.2 döneminde desteklenen resmi içerik alanları:

1. SGK prosedürleri
2. KOSGEB destek sayfaları
3. e-Devlet servis açıklamaları
4. Engelsiz İŞKUR bilgilendirmeleri

## Kaynak Ekleme Kriterleri

- Kamu kurumu veya yetkili resmi kuruluş olmalı
- URL doğrulanabilir olmalı
- İçerik başlığı açık olmalı
- Metin doğrudan kopyalanabilir veya yapıştırılabilir formatta olmalı
- Belirsiz tarihli içeriklerde `fetchedAt` zorunlu tutulmalı

## v0.2 Ek Kurallar

- URL ingestion ile eklenen dokümanlar önce `draft` durumunda tutulur.
- Kullanıcı retrieval’ına yalnızca `active` dokümanlar girer.
- Freshness kontrolünde içeriği değişen kaynaklar `outdated` olarak işaretlenir.
- Citation kartlarında kaynak tazelik rozeti gösterilir (`Fresh`, `Changed`, `Outdated`, `Fetch failed`, `Unknown`).
