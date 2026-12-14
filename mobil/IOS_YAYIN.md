# iOS sürümünü App Store Connect'e yükleme

Bu belge, ücretli Apple Developer Program üyeliği olan birinin uygulamayı tek komutla derleyip App Store Connect'e
(TestFlight ve App Store) yüklemesi içindir. İki yol vardır; ikisi de aynı kaynaktan aynı uygulamayı üretir.

| | Yol A: `npm run ios:magaza` (önerilen) | Yol B: `npm run ios:ipa` |
|---|---|---|
| Bilgisayar | Windows, Linux veya Mac | Yalnızca Mac (Xcode 27) |
| Hesap | Apple Developer + ücretsiz Expo hesabı | Apple Developer (Xcode'da oturum açık) |
| Sertifika ve profil | EAS kendisi oluşturur ve saklar | Xcode otomatik imzalama oluşturur |
| Çıktı | Bulutta `.ipa`, otomatik olarak App Store Connect'e gönderilir | `mobil/cikti/Anahtar.ipa` (Transporter ile yüklenir) |

## 1. Hazırlık (bir kez)

1. [Node.js 22](https://nodejs.org) ve Git kurulu olsun.
2. Depoyu indirip uygulama klasörüne geçin:
   ```bash
   git clone https://github.com/clumsy28/anahtar-kiralama.git
   cd anahtar-kiralama/mobil
   npm install
   ```
3. **Paket kimliği (Bundle ID).** App Store'da her uygulamanın kimliği benzersizdir. Varsayılan `com.anahtarkiralama.mobil`
   kullanılmışsa kendi kimliğinizi verin; aşağıdaki komutların başına eklemeniz yeterlidir:
   ```bash
   export IOS_BUNDLE_ID=com.<adiniz>.anahtar
   ```

## 2a. Yol A: EAS ile tek komut (Mac gerekmez)

```bash
npm run ios:magaza
```

İlk çalıştırmada komut sırayla şunları sorar; hepsine yönergedeki gibi yanıt verin:

1. **Expo hesabıyla giriş.** Hesabınız yoksa <https://expo.dev/signup> adresinden ücretsiz açın.
2. **"Create an EAS project?"** Evet. Proje kimliği `app.json` dosyasına yazılır.
3. **Apple hesabıyla giriş.** Apple ID, parola ve iki adımlı doğrulama kodu. Birden çok ekibiniz varsa doğru ekibi seçin.
4. **Distribution Certificate ve Provisioning Profile oluşturulsun mu?** Evet. EAS bunları sizin hesabınızda oluşturur.
5. **App Store Connect'te uygulama kaydı yoksa oluşturulsun mu?** Evet.

Derleme Expo'nun sunucularında yaklaşık 15–25 dakika sürer. Bittiğinde `.ipa` için indirme bağlantısı verilir ve derleme
otomatik olarak App Store Connect'e gönderilir. Apple'ın derlemeyi işlemesi 10–30 dakika daha sürer; sonra TestFlight'ta görünür.

Sonraki sürümlerde aynı komut yeterlidir. Derleme numarası her seferinde kendiliğinden artar.

## 2b. Yol B: Mac ve Xcode ile

1. Xcode > Settings > Accounts bölümünde Apple Developer hesabınızla oturum açın.
2. Takım kimliğinizi (Team ID) <https://developer.apple.com/account> > Membership details sayfasından alın.
3. Çalıştırın:
   ```bash
   APPLE_TEAM_ID=ABCDE12345 npm run ios:ipa          # mobil/cikti/Anahtar.ipa üretir
   APPLE_TEAM_ID=ABCDE12345 YUKLE=1 npm run ios:ipa  # ya da doğrudan App Store Connect'e yükler
   ```
4. `.ipa` dosyasını Mac App Store'daki **Transporter** uygulamasına sürükleyip "Deliver" deyin.

App Store Connect'te uygulama kaydı yoksa önce <https://appstoreconnect.apple.com> > Apps > "+" > New App ile oluşturun
(Platform iOS, ad "Anahtar Araç Kiralama", Bundle ID yukarıdaki kimlik).

## 3. App Store Connect'te doldurulacaklar

| Alan | Değer |
|---|---|
| Ad | Anahtar Araç Kiralama |
| Alt başlık | Araç kirala, teslimi telefondan yap |
| Kategori | Seyahat (ikincil: İş) |
| Gizlilik politikası URL'si | https://anahtar-kiralama.vercel.app/aydinlatma |
| Destek URL'si | https://anahtar-kiralama.vercel.app/uygulama |
| Telif | 2026 Anahtar Araç Kiralama (ders prototipi) |
| Yaş sınırı | 4+ (anketteki tüm sorular "Hayır") |

**Açıklama:**

> Anahtar Araç Kiralama'nın uygulamasıyla Kozyatağı, Ataşehir ve Sabiha Gökçen Havalimanı noktalarından araç kiralayın.
> Tarih ve süreyi seçin, müsait araç sınıflarını ve toplam fiyatı görün, rezervasyonunuzu birkaç adımda tamamlayın.
> Rezervasyonunuzun durumunu, ödemelerinizi ve size gönderilen mesajları tek yerden takip edin; alıştan 24 saat öncesine
> kadar ücretsiz iptal edin. Şube personeli aynı uygulamayla teslim ve iade belgesini araç başında doldurur: aracın
> fotoğraflarını çeker, hasarı krokide işaretler ve sözleşmeyi müşterinin telefonuna gelen kodla onaylatır.
> Bu uygulama bir üniversite dersi için hazırlanmış prototiptir; ödemeler test amaçlıdır.

**Anahtar kelimeler:** araç kiralama,rent a car,kiralık araç,havalimanı,Sabiha Gökçen,Ataşehir,Kadıköy

**App Review bilgileri (Sign-in information):**
- Kullanıcı adı: `danisman@anahtar.test`
- Parola: `Anahtar2027`
- Not: "Customer features (Araç kirala, Rezervasyonlarım) need no account. The Personel tab is for staff; use the demo
  account above. Payments are simulated test payments; no real card data is collected."

**App Privacy (Uygulama gizliliği):** "Data Used to Track You" yok. Toplanan veriler, hepsi "Linked to the user" ve yalnızca
"App Functionality" amacıyla:
- Contact Info: Name, Email Address, Phone Number, Physical Address
- Identifiers: (yok)
- User Content: Photos (yalnızca personelin teslim/iade fotoğrafları)

**İhracat uyumluluğu (Export Compliance):** Uygulama yalnızca HTTPS kullanır; `usesNonExemptEncryption: false` ayarlı
olduğu için soru sorulmaz.

**Ekran görüntüleri:** `mobil/magaza/` klasöründeki 6,9 inç (1320×2868) görselleri yükleyin. iPad sürümü olmadığı için iPad
görseli gerekmez.

## 4. TestFlight ve sonrası

1. Derleme App Store Connect'te işlendikten sonra **TestFlight > Internal Testing** grubuna kendinizi ekleyip iPhone'daki
   TestFlight uygulamasından kurun.
2. Herkesin kurabilmesi için **External Testing** grubu oluşturup "Public Link" açın. İlk dış test için Apple kısa bir
   beta incelemesi yapar (genellikle 1 gün).
3. Herkese açık TestFlight bağlantısını bize iletin; web sitesindeki `/uygulama` sayfasına eklenecek.

**Not:** Uygulama kurgusal bir işletmenin ders prototipidir. App Store'da yayına almak için incelemeye gönderilebilir, ancak
Apple gerçek bir işletmeye ait olmayan uygulamaları reddedebilir (Guideline 2.1 ve 4.2). TestFlight üzerinden dağıtım bu
incelemeden bağımsız olarak çalışır.
