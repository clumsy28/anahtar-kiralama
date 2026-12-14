# Anahtar mobil uygulaması (Android ve iOS)

Anahtar Araç Kiralama'nın müşteri ve saha personeli uygulaması. React Native ve Expo (SDK 58) ile yazılmıştır; aynı kod
tabanından Android ve iOS sürümü derlenir. Uygulama, web sitesi ve personel paneliyle aynı sunucuya ve veritabanına
bağlanır ([API belgesi](../docs/API.md)). İş kuralları sunucudadır; uygulama yalnızca sonuçları gösterir.

| Sekme | Kim kullanır | Ne yapar |
|---|---|---|
| Araç kirala | Müşteri | Şube, gün, saat ve süre seçip müsait sınıfları görür; rezervasyon yapar, test POS ile kapora öder |
| Rezervasyonlarım | Müşteri | Rezervasyonun durumu, ödemeleri, iptali ve kendisine giden SMS/e-postaların kopyası |
| Personel | Vale, şube danışmanı | Bugünkü teslim ve iade listesi; araç başında teslim ve iade belgesi (fotoğraf, hasar krokisi, km, yakıt, KABİS, onay kodu) |

Teslim ve iade belgeleri her değişiklikte cihaza taslak olarak kaydedilir. Bağlantı koparsa belge kaybolmaz; bağlantı gelince
"Gönder" yeniden denenir. Filo, ceza ve raporlar web panelinde kalır.

## Klasörler

```
src/app/          ekranlar (Expo Router; her dosya bir ekran)
src/bilesenler/   ortak bileşenler: logo, plaka, düğme, hasar krokisi, yakıt göstergesi, fotoğraf yuvaları
src/lib/          API istemcisi, cihazda saklama, personel oturumu, renkler, Türkiye saati
eklentiler/       Android sürüm imzası için Expo config eklentisi
betikler/         tek komutluk APK ve IPA derleme betikleri
.maestro/         otomatik arayüz testleri (Maestro)
tasarim/          ikon ve açılış görselinin SVG kaynakları
```

## Geliştirme

```bash
npm install
EXPO_PUBLIC_API_URL=http://localhost:3100 npx expo run:ios       # iOS simülatörü (Mac + Xcode)
EXPO_PUBLIC_API_URL=http://10.0.2.2:3100 npx expo run:android    # Android emülatörü
npm run tip && npm run lint                                       # tip denetimi ve lint
```

`EXPO_PUBLIC_API_URL` verilmezse uygulama yayındaki sunucuya (`https://anahtar-kiralama.vercel.app`) bağlanır.

## Android APK

```bash
npm run android:apk        # → cikti/anahtar-kiralama.apk
```

JDK 17 ve Android SDK (platform 37, build-tools 37, NDK 27) gerekir. Betik `expo prebuild` ve `gradlew assembleRelease`
çalıştırır, APK'nın boyutunu ve SHA-256 özetini yazar. Sürüm imzası için `~/.gradle/gradle.properties` dosyasında şu
değerler bulunmalıdır (anahtar deposu ve parola depoya girmez):

```
ANAHTAR_IMZA_DOSYASI=/Users/<kullanıcı>/.anahtar-imza/anahtar-yukleme.jks
ANAHTAR_IMZA_TAKMA_AD=anahtar
ANAHTAR_IMZA_PAROLA=...
```

Yayımlanan APK: <https://github.com/clumsy28/anahtar-kiralama/releases/latest/download/anahtar-kiralama.apk>

## iOS (App Store / TestFlight)

Adım adım anlatım: [IOS_YAYIN.md](IOS_YAYIN.md). Kısaca:

```bash
npm run ios:magaza                          # Mac gerekmez: EAS bulutta derler ve App Store Connect'e yükler
APPLE_TEAM_ID=ABCDE12345 npm run ios:ipa     # Mac + Xcode: cikti/Anahtar.ipa üretir
```

## Testler

```bash
maestro test .maestro/musteri-rezervasyon.yaml
maestro test -e NO=A26-XXXX -e KOD=123456 .maestro/personel-teslim.yaml
maestro test -e SOZLESME=S26-00012 -e KM=48210 .maestro/personel-iade.yaml
```

Bu uygulama Nişantaşı Üniversitesi EYON203 Sistem Analizi ve Tasarımı dersi için hazırlanmış bir prototiptir;
"Anahtar Araç Kiralama" kurgusal bir işletmedir.
