# Hizmet Platformu

Armut benzeri bir hizmet pazaryeri uygulaması (React Native + Expo Router). Müşteriler talep oluşturur, hizmet verenler teklif verir, müşteri en uygun teklifi seçer.

Bu ilk sürüm **sadece arayüz + sahte veri** içerir; backend yoktur, veriler uygulama kapandığında sıfırlanır.

## Özellikler

**Hizmet alan modu**
- Kategoriler, popüler hizmetler, en beğenilen hizmet verenler ve hizmet arama
- Adım adım talep oluşturma (hizmete özel sorular, ilçe, tarih, not)
- Talep gönderildikten sonra birkaç saniye içinde simüle edilmiş teklifler gelir
- Teklifleri karşılaştırma (en uygun fiyat etiketi), kabul etme, talebi iptal etme / tamamlandı olarak işaretleme
- Hizmet veren profili: puan, yorumlar, hizmetler
- Mesajlaşma (otomatik yanıtlarla simüle)

**Hizmet veren modu** (Profil → Hesap modu → Hizmet Veren)
- “İşler” sekmesinde kendi hizmet alanlarına uyan açık talepler
- Talebe teklif verme / teklifi güncelleme

## Çalıştırma

```bash
cd hizmet-platformu
npm install
npx expo start
```

Telefonda **Expo Go** ile QR kodu okutun, ya da `w` tuşuyla tarayıcıda açın.

## Klasör yapısı

```
src/
  app/                 Ekranlar (Expo Router, dosya tabanlı yönlendirme)
    (tabs)/            Keşfet, Taleplerim/İşler, Mesajlar, Profil
    category/[id]      Kategoriye ait hizmetler
    request/new        Talep oluşturma sihirbazı
    request/[id]       Talep detayı ve gelen teklifler
    provider/[id]      Hizmet veren profili
    chat/[id]          Mesajlaşma
    quote/[requestId]  Teklif verme (hizmet veren)
  components/          Ortak arayüz bileşenleri
  data/                Tipler ve sahte veri (mock.ts)
  store/AppContext.tsx Uygulama durumu ve işlemler
  theme.ts             Renkler ve yardımcılar
```

## Sonraki adımlar

- Gerçek backend (ör. Firebase / Supabase): kimlik doğrulama, veritabanı, gerçek zamanlı mesajlaşma
- Push bildirimleri (yeni teklif, yeni mesaj)
- Ödeme altyapısı (iyzico / PayTR) ve hizmet veren için kredi/komisyon modeli
- Yorum bırakma, fotoğraf yükleme, konum seçimi
