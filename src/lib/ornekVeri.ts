/**
 * Örnek (kurgusal) veri üreteci. Bütün tarihler "bugün"e göre üretilir; böylece prototip hangi gün açılırsa
 * açılsın bugün teslim edilecek, iade alınacak araçlar ve yaklaşan uyarılar görünür.
 * Kişi adları rastgele birleştirilmiştir; e-postalar example.com, telefonlar 555'li ve kimlik numaraları geçersizdir.
 */
import bcrypt from "bcryptjs";
import type { Musteri, PrismaClient, Surucu } from "@/generated/prisma/client";
import { fiyatHesapla } from "./fiyat";
import { kimlikOzeti, kimlikSifrele } from "./kimlik";
import { GUN_MS, SAAT_MS, tarihDegeri, trGunAnahtari, trGunBasi } from "./zaman";

export const DEMO_PAROLA = "Anahtar2027";

function rastgele(tohum: number) {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ADLAR = ["Ahmet", "Elif", "Murat", "Zeynep", "Kerem", "Selin", "Hakan", "Ayşe", "Mert", "Deniz", "Burak", "Ece", "Emre",
  "Merve", "Can", "Gizem", "Onur", "Derya", "Serkan", "Pınar", "Tolga", "Seda", "Cem", "Buse", "Oğuz", "İrem", "Kaan", "Nazlı",
  "Barış", "Ceren", "Volkan", "Esra", "Umut", "Gamze", "Furkan", "Melis", "Sinan", "Tuğba", "Yusuf", "Damla"];
const SOYADLAR = ["Karaca", "Aydın", "Öztürk", "Demir", "Yıldız", "Arslan", "Kaya", "Şahin", "Çelik", "Koç", "Kurt", "Özkan",
  "Erdem", "Aksoy", "Polat", "Tekin", "Güneş", "Bulut", "Kılıç", "Doğan", "Ateş", "Yalçın", "Kaplan", "Uçar", "Sezer", "Tuna"];
const SIRKETLER = ["Atlas Lojistik A.Ş.", "Marmara Yapı Ltd. Şti.", "Pera Danışmanlık A.Ş.", "Moda Tekstil Ltd. Şti.",
  "Kuzey Enerji A.Ş.", "Boğaz Medya Ltd. Şti."];

const SINIFLAR = [
  { ad: "Ekonomi", ornekler: "Fiat Egea, Renault Clio veya benzeri", ozellikler: "5 kişi, manuel / otomatik, benzin / dizel",
    gunlukFiyat: 1450, depozito: 4000, gunlukKmLimiti: 150, kmAsimUcreti: 6, minYas: 21, minEhliyetYili: 2, siralama: 1 },
  { ad: "Orta sınıf", ornekler: "Toyota Corolla, Renault Megane veya benzeri", ozellikler: "5 kişi, otomatik, hibrit / benzin",
    gunlukFiyat: 2050, depozito: 6000, gunlukKmLimiti: 150, kmAsimUcreti: 7, minYas: 23, minEhliyetYili: 3, siralama: 2 },
  { ad: "SUV", ornekler: "Peugeot 2008, Dacia Duster veya benzeri", ozellikler: "5 kişi, otomatik / manuel, benzin / dizel",
    gunlukFiyat: 2600, depozito: 7500, gunlukKmLimiti: 150, kmAsimUcreti: 8, minYas: 24, minEhliyetYili: 3, siralama: 3 },
  { ad: "Elektrikli SUV", ornekler: "Togg T10X", ozellikler: "5 kişi, otomatik, elektrik (teslimde şarj %80+)",
    gunlukFiyat: 3400, depozito: 9000, gunlukKmLimiti: 200, kmAsimUcreti: 9, minYas: 25, minEhliyetYili: 3, siralama: 4 },
  { ad: "Ticari", ornekler: "Fiat Doblo, Renault Kangoo veya benzeri", ozellikler: "2–5 kişi, manuel, dizel, geniş yük alanı",
    gunlukFiyat: 1900, depozito: 5000, gunlukKmLimiti: 200, kmAsimUcreti: 6, minYas: 23, minEhliyetYili: 3, siralama: 5 },
];

const MODELLER: Record<string, [string, string][]> = {
  Ekonomi: [["Fiat Egea Sedan 1.4", "Benzin, manuel"], ["Renault Clio 1.0 TCe", "Benzin, otomatik"], ["Hyundai i20 1.4", "Benzin, otomatik"], ["Dacia Sandero 1.0", "Benzin, manuel"]],
  "Orta sınıf": [["Toyota Corolla 1.8 Hibrit", "Hibrit, otomatik"], ["Renault Megane Sedan 1.3", "Benzin, otomatik"], ["Honda Civic 1.5", "Benzin, otomatik"]],
  SUV: [["Peugeot 2008 1.2", "Benzin, otomatik"], ["Dacia Duster 1.3", "Benzin, manuel"]],
  "Elektrikli SUV": [["Togg T10X V2", "Elektrik, otomatik"]],
  Ticari: [["Fiat Doblo 1.6 Multijet", "Dizel, manuel"], ["Renault Kangoo 1.5 dCi", "Dizel, manuel"]],
};
const FILO: Record<string, number> = { Ekonomi: 28, "Orta sınıf": 16, SUV: 8, "Elektrikli SUV": 2, Ticari: 8 };
const RENKLER = ["Beyaz", "Gri", "Siyah", "Lacivert", "Kırmızı", "Gümüş"];
const BOLGELER: [string, number, number][] = [["Ön tampon sol", 30, 8], ["Ön tampon sağ", 70, 8], ["Sol ön kapı", 12, 40],
  ["Sağ ön kapı", 88, 40], ["Sol arka çamurluk", 14, 72], ["Sağ arka kapı", 86, 62], ["Arka tampon sağ", 66, 93], ["Bagaj kapağı", 50, 88]];

export async function ornekVeriOlustur(db: PrismaClient, simdi = new Date()) {
  const r = rastgele(20270114);
  const sec = <T,>(d: T[]) => d[Math.floor(r() * d.length)];
  const tam = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const bugun = trGunBasi(simdi);
  const gun = (n: number, saat = 10, dk = 0) => new Date(bugun.getTime() + n * GUN_MS + saat * SAAT_MS + dk * 60_000);
  const buYil = Number(new Intl.DateTimeFormat("en", { timeZone: "Europe/Istanbul", year: "numeric" }).format(simdi));

  // ---------------------------------------------------------------- temizlik (bağımlılık sırasıyla)
  await db.$transaction([
    db.bildirim.deleteMany(), db.islemGunlugu.deleteMany(), db.odeme.deleteMany(), db.fotograf.deleteMany(),
    db.hasar.deleteMany(), db.ceza.deleteMany(), db.kontrolFormu.deleteMany(), db.kiralamaSurucu.deleteMany(),
    db.kiralama.deleteMany(), db.rezervasyonHizmet.deleteMany(), db.rezervasyon.deleteMany(), db.bakim.deleteMany(),
    db.surucu.deleteMany(), db.musteri.deleteMany(), db.arac.deleteMany(), db.ekHizmet.deleteMany(),
    db.aracSinifi.deleteMany(), db.personel.deleteMany(), db.sube.deleteMany(),
  ]);

  // ---------------------------------------------------------------- sabit veriler
  const koz = await db.sube.create({ data: { ad: "Kozyatağı", tur: "SUBE", adres: "Kozyatağı Mah., Kadıköy / İstanbul (örnek adres)", telefon: "0216 555 01 34", saatler: "08.00–21.00", siralama: 1 } });
  const ata = await db.sube.create({ data: { ad: "Ataşehir", tur: "SUBE", adres: "Atatürk Mah., Ataşehir / İstanbul (örnek adres)", telefon: "0216 555 02 34", saatler: "09.00–19.00", siralama: 2 } });
  const saw = await db.sube.create({ data: { ad: "Sabiha Gökçen Havalimanı", tur: "TESLIM_NOKTASI", adres: "Sabiha Gökçen Havalimanı otoparkı, Pendik / İstanbul", telefon: "0216 555 03 34", saatler: "Uçuş saatine göre 7/24", siralama: 3 } });
  const subeler = [koz, ata, saw];

  const ozet = await bcrypt.hash(DEMO_PAROLA, 10);
  const personel = await Promise.all([
    db.personel.create({ data: { subeId: koz.id, adSoyad: "Burcu Şahin", rol: "DANISMAN", eposta: "danisman@anahtar.test", parolaOzeti: ozet } }),
    db.personel.create({ data: { subeId: ata.id, adSoyad: "Emre Aksoy", rol: "DANISMAN", eposta: "atasehir@anahtar.test", parolaOzeti: ozet } }),
    db.personel.create({ data: { subeId: saw.id, adSoyad: "Can Yurt", rol: "VALE", eposta: "vale@anahtar.test", parolaOzeti: ozet } }),
    db.personel.create({ data: { subeId: koz.id, adSoyad: "Okan Çelik", rol: "OPERASYON", eposta: "operasyon@anahtar.test", parolaOzeti: ozet } }),
    db.personel.create({ data: { subeId: koz.id, adSoyad: "Hüseyin Ergin", rol: "YONETICI", eposta: "yonetici@anahtar.test", parolaOzeti: ozet } }),
  ]);

  const siniflar = [];
  for (const s of SINIFLAR) siniflar.push(await db.aracSinifi.create({ data: s }));
  const sinifAd = new Map(siniflar.map((s) => [s.id, s.ad]));

  await Promise.all([
    db.ekHizmet.create({ data: { ad: "Ek sürücü", aciklama: "Ek sürücünün bilgileri teslimde ehliyetiyle birlikte alınır.", fiyat: 150, ucretTipi: "GUNLUK" } }),
    db.ekHizmet.create({ data: { ad: "Çocuk koltuğu (9–18 kg)", aciklama: "Teslimden önce takılmış olarak hazırlanır.", fiyat: 100, ucretTipi: "GUNLUK" } }),
    db.ekHizmet.create({ data: { ad: "Mini hasar güvencesi", aciklama: "İsteğe bağlıdır; 5.000 TL'ye kadar olan küçük hasarlarda muafiyeti sıfırlar.", fiyat: 220, ucretTipi: "GUNLUK" } }),
    db.ekHizmet.create({ data: { ad: "Kar zinciri", aciklama: "Kış aylarında istenirse araçta hazır bulunur.", fiyat: 300, ucretTipi: "TEK_SEFER" } }),
  ]);

  // ---------------------------------------------------------------- filo
  const kullanilanPlaka = new Set<string>();
  const plakaUret = () => {
    const harf = "ABCDEFGHJKLMNPRSTUVYZ";
    for (;;) {
      const p = `34 K${harf[tam(0, harf.length - 1)]}${harf[tam(0, harf.length - 1)]} ${tam(10, 989)}`;
      if (!kullanilanPlaka.has(p)) { kullanilanPlaka.add(p); return p; }
    }
  };
  const araclar = [];
  for (const s of siniflar) {
    for (let i = 0; i < FILO[s.ad]; i++) {
      const [mm, yv] = MODELLER[s.ad][i % MODELLER[s.ad].length];
      const yil = s.ad === "Elektrikli SUV" ? buYil - 1 : buYil - tam(0, 5);
      const km = s.ad === "Elektrikli SUV" ? tam(9000, 26000) : tam(12000, 30000) * (buYil - yil + 1);
      araclar.push(await db.arac.create({
        data: {
          sinifId: s.id, subeId: sec(subeler).id, plaka: plakaUret(), markaModel: mm, modelYili: yil, yakitVites: yv,
          renk: sec(RENKLER), km: Math.min(km, 168000), hgsEtiketNo: `HGS${tam(1000000, 9999999)}`, gpsCihazNo: `GPS-${tam(100000, 999999)}`,
        },
      }));
    }
  }
  // Yönetmelik km sınırına yaklaşan bir araç (uyarı ekranı için)
  await db.arac.update({ where: { id: araclar[3].id }, data: { km: 171400, modelYili: buYil - 5 } });
  araclar[3].km = 171400;

  // ---------------------------------------------------------------- müşteriler
  const musteriler: { m: Musteri; s: Surucu }[] = [];
  for (let i = 0; i < 90; i++) {
    const kurumsal = i < SIRKETLER.length;
    const ad = kurumsal ? SIRKETLER[i] : `${sec(ADLAR)} ${sec(SOYADLAR)}`;
    const kimlik = kurumsal ? String(tam(1000000000, 9999999999)) : `9${tam(100000000, 999999999)}0`;
    const m = await db.musteri.create({
      data: {
        tur: kurumsal ? "KURUMSAL" : "BIREYSEL", adUnvan: ad, kimlikVergiNo: kimlikSifrele(kimlik),
        kimlikOzeti: kimlikOzeti(kimlik), kimlikSon4: kimlik.slice(-4),
        telefon: `05${sec(["32", "33", "42", "44", "05", "54"])} 555 ${tam(10, 99)} ${tam(10, 99)}`,
        eposta: `musteri${i + 1}@example.com`, adres: `${sec(["Kadıköy", "Ataşehir", "Üsküdar", "Maltepe", "Kartal", "Beşiktaş"])} / İstanbul (örnek adres)`,
        karaListe: i === 89, karaListeNotu: i === 89 ? "İki kez hasarı bildirmeden iade etti." : null,
        kvkkOnayZamani: gun(-tam(10, 400)), kayitZamani: gun(-tam(10, 400)),
      },
    });
    const surucuAd = kurumsal ? `${sec(ADLAR)} ${sec(SOYADLAR)}` : ad;
    const s = await db.surucu.create({
      data: {
        musteriId: m.id, adSoyad: surucuAd, kimlikNo: kimlikSifrele(`9${tam(100000000, 999999999)}0`),
        dogumTarihi: new Date(Date.UTC(buYil - tam(24, 60), tam(0, 11), tam(1, 28))), ehliyetNo: String(tam(100000, 999999)),
        ehliyetTarihi: new Date(Date.UTC(buYil - tam(4, 25), tam(0, 11), tam(1, 28))),
      },
    });
    musteriler.push({ m, s });
  }

  // ---------------------------------------------------------------- rezervasyonlar ve kiralamalar
  // Sözleşme numarası her yıl 1'den başlar (S26-00001, S27-00001); sayaç yıla göre tutulur.
  const sozlesmeSayac: Record<string, number> = {};
  const kiralamaKayitlari: { kiralamaId: number; aracId: number; alis: Date; iade: Date; kabis: boolean; musteriId: number }[] = [];
  const kanalSec = () => sec(["WEB", "WEB", "WEB", "TELEFON", "TELEFON", "OFIS", "ACENTE", "KURUMSAL"] as const);
  const saatSec = () => sec([8, 9, 9, 10, 10, 11, 12, 13, 14, 15, 16, 17, 18]);
  const danisman = personel[0], vale = personel[2];
  // Aynı sürücü aynı anda iki araç kiralamış görünmesin: her müşterinin dolu zaman aralıkları tutulur.
  const mesgul = new Map<number, [number, number][]>();
  const musteriSec = (alis: Date, iade: Date) => {
    const adaylar = musteriler.slice(0, 89), bas = Math.floor(r() * adaylar.length);
    for (let d = 0; d < adaylar.length; d++) {
      const aday = adaylar[(bas + d * 7) % adaylar.length];
      const araliklar = mesgul.get(aday.m.id) ?? [];
      if (araliklar.some(([b, e]) => alis.getTime() < e + 6 * SAAT_MS && iade.getTime() + 6 * SAAT_MS > b)) continue;
      araliklar.push([alis.getTime(), iade.getTime()]);
      mesgul.set(aday.m.id, araliklar);
      return aday;
    }
    return null; // o tarihlerde boşta müşteri yoksa bu rezervasyon oluşturulmaz
  };

  for (const a of araclar) {
    const s = siniflar.find((x) => x.id === a.sinifId)!;
    let t = -tam(55, 70);
    let sonIade = 0; // aynı araçta iki kiralama arasında temizlik ve hazırlık için en az 2 saat bırakılır
    while (t < 26) {
      t += tam(0, 3);
      const sure = sec([1, 2, 2, 3, 3, 4, 4, 5, 6, 7, 9]);
      const alis = gun(t, saatSec(), sec([0, 0, 30]));
      const iade = new Date(alis.getTime() + sure * GUN_MS);
      t += sure;
      if (t > 30) break;
      // Gelecek takvim giderek seyrelsin: yakın günler dolu, uzak günlerde müsaitlik kalsın
      const gunSonra = (alis.getTime() - simdi.getTime()) / GUN_MS;
      if (gunSonra > 0 && r() > (gunSonra < 3 ? 0.85 : gunSonra < 10 ? 0.5 : 0.25)) continue;
      if (alis.getTime() < sonIade + 2 * SAAT_MS) continue;
      const secilen = musteriSec(alis, iade);
      if (!secilen) continue;
      const { m, s: surucu } = secilen;
      const kanal = kanalSec();
      const alisSube = sec(subeler), iadeSube = r() < 0.75 ? alisSube : sec(subeler);
      const fiyat = fiyatHesapla({ gunlukFiyat: Number(s.gunlukFiyat), depozito: Number(s.depozito), gunlukKmLimiti: s.gunlukKmLimiti }, alis, iade);
      const gecmis = iade.getTime() < simdi.getTime() - 2 * SAAT_MS;
      const devam = alis.getTime() <= simdi.getTime() && !gecmis;
      const yakin = alis.getTime() - simdi.getTime() < 3 * GUN_MS;
      let durum: "TAMAMLANDI" | "KIRADA" | "ONAYLANDI" | "IPTAL" | "GELMEDI" = gecmis ? "TAMAMLANDI" : devam ? "KIRADA" : "ONAYLANDI";
      if (gecmis && r() < 0.06) durum = "IPTAL";
      else if (gecmis && r() < 0.015) durum = "GELMEDI";
      // Bugün alınacak rezervasyon geçmiş saatteyse ve teslim yapılmadıysa hâlâ teslim bekliyor olsun
      if (devam && alis.getTime() > simdi.getTime() - 4 * SAAT_MS && r() < 0.5) durum = "ONAYLANDI";
      const aracAtanmis = durum !== "IPTAL" && (durum !== "ONAYLANDI" || yakin);
      const rez = await db.rezervasyon.create({
        data: {
          rezervasyonNo: `A${trGunAnahtari(alis).slice(2, 4)}-${(100000 + Math.floor(r() * 899999)).toString(36).toUpperCase().slice(0, 5)}`,
          musteriId: m.id, surucuId: surucu.id, sinifId: s.id, aracId: aracAtanmis ? a.id : null,
          alisSubeId: alisSube.id, iadeSubeId: iadeSube.id, alisZamani: alis, iadeZamani: iade, kanal, tutar: fiyat.toplam, durum,
          olusturmaZamani: new Date(alis.getTime() - tam(1, 20) * GUN_MS),
          iptalZamani: durum === "IPTAL" ? new Date(alis.getTime() - 2 * GUN_MS) : null,
          iptalNedeni: durum === "IPTAL" ? "Müşteri iptali (ücretsiz)" : null,
        },
      }).catch(() => null);
      if (!rez) continue;
      if (durum !== "IPTAL" && durum !== "GELMEDI") sonIade = iade.getTime();
      if (kanal === "WEB" && durum !== "IPTAL") {
        await db.odeme.create({ data: { rezervasyonId: rez.id, tur: "KAPORA", tutar: fiyat.kapora, yontem: "KART", posReferans: `TEST-${tam(100000, 999999)}`, durum: "BASARILI", zaman: rez.olusturmaZamani } });
      }
      if (durum !== "TAMAMLANDI" && durum !== "KIRADA") continue;

      // Teslim
      const sYil = trGunAnahtari(alis).slice(2, 4);
      sozlesmeSayac[sYil] = (sozlesmeSayac[sYil] ?? 0) + 1;
      const kabisVar = r() > 0.04;
      const kir = await db.kiralama.create({
        data: {
          rezervasyonId: rez.id, sozlesmeNo: `S${sYil}-${String(sozlesmeSayac[sYil]).padStart(5, "0")}`,
          kabisBildirimNo: kabisVar ? String(tam(8000000, 8999999)) : null, kabisBildirimZamani: kabisVar ? new Date(alis.getTime() - 6 * 60_000) : null,
          smsOnayZamani: alis, toplamTutar: fiyat.toplam, durum: durum === "TAMAMLANDI" ? "KAPANDI" : "ACIK",
        },
      });
      await db.kiralamaSurucu.create({ data: { kiralamaId: kir.id, surucuId: surucu.id, anaSurucu: true } });
      const cikisKm = a.km;
      const cikisYakit = sec([6, 7, 8, 8]);
      await db.kontrolFormu.create({ data: { kiralamaId: kir.id, personelId: alisSube.id === saw.id ? vale.id : danisman.id, tip: "TESLIM", zaman: alis, km: cikisKm, yakitSeviyesi: cikisYakit } });
      const kalan = fiyat.toplam - (kanal === "WEB" ? fiyat.kapora : 0);
      if (kalan > 0) await db.odeme.create({ data: { rezervasyonId: rez.id, tur: "KIRA", tutar: kalan, yontem: "KART", posReferans: `TEST-${tam(100000, 999999)}`, durum: "BASARILI", zaman: alis } });
      await db.odeme.create({ data: { rezervasyonId: rez.id, tur: "PROVIZYON", tutar: fiyat.depozito, yontem: "KART", posReferans: `PRV-${tam(100000, 999999)}`, durum: "BASARILI", zaman: alis } });
      kiralamaKayitlari.push({ kiralamaId: kir.id, aracId: a.id, alis, iade, kabis: kabisVar, musteriId: m.id });

      const yapilan = tam(60, 230) * fiyat.gun;
      a.km = cikisKm + yapilan;
      if (durum === "KIRADA") continue;

      // İade
      const donusYakit = r() < 0.85 ? cikisYakit : cikisYakit - tam(1, 3);
      const iadeForm = await db.kontrolFormu.create({ data: { kiralamaId: kir.id, personelId: iadeSube.id === saw.id ? vale.id : danisman.id, tip: "IADE", zaman: iade, km: a.km, yakitSeviyesi: donusYakit } });
      let ek = 0;
      if (donusYakit < cikisYakit) ek += (cikisYakit - donusYakit) * 450;
      if (yapilan > fiyat.kmHakki) ek += (yapilan - fiyat.kmHakki) * Number(s.kmAsimUcreti);
      if (ek > 0) await db.odeme.create({ data: { rezervasyonId: rez.id, tur: "EK_UCRET", tutar: ek, yontem: "KART", durum: "BASARILI", zaman: iade } });
      if (r() < 0.08) {
        const [bolge, x, y] = sec(BOLGELER);
        await db.hasar.create({ data: { aracId: a.id, formId: iadeForm.id, bolge, tur: sec(["CIZIK", "GOCUK", "CIZIK"] as const), konumX: x, konumY: y, durum: r() < 0.5 ? "ONARILDI" : "ACIK", ekspertizRaporNo: r() < 0.6 ? `EKS-${tam(10000, 99999)}` : null, tahminiMaliyet: tam(15, 90) * 100, tespitZamani: iade } });
      }
      // Depozito: iadeden 2 günden eski olanların provizyonu kaldırılmış
      if (iade.getTime() < simdi.getTime() - 2 * GUN_MS) {
        await db.odeme.create({ data: { rezervasyonId: rez.id, tur: "PROVIZYON_IADE", tutar: fiyat.depozito, yontem: "KART", posReferans: `PRV-IADE-${tam(1000, 9999)}`, durum: "IADE", zaman: new Date(iade.getTime() + tam(1, 2) * GUN_MS) } });
        await db.kiralama.update({ where: { id: kir.id }, data: { depozitoIadeZamani: new Date(iade.getTime() + 1 * GUN_MS) } });
      }
      await db.kiralama.update({ where: { id: kir.id }, data: { toplamTutar: fiyat.toplam + ek } });
    }
    // Araç durumu ve konumu
    const kirada = await db.kiralama.count({ where: { durum: "ACIK", rezervasyon: { aracId: a.id } } });
    await db.arac.update({ where: { id: a.id }, data: { km: a.km, durum: kirada ? "KIRADA" : r() < 0.06 ? "HAZIRLIKTA" : "MUSAIT" } });
  }
  // İki araç bakımda (o an kirada olmayanlardan)
  const bosta = await db.arac.findMany({ where: { durum: "MUSAIT", sinifId: siniflar[0].id }, take: 2 });
  for (const a of bosta) await db.arac.update({ where: { id: a.id }, data: { durum: "BAKIMDA" } });

  // Bugün Kozyatağı'ndan en az birkaç teslim olsun: yarınki atanmamış rezervasyonlardan birkaçını bugüne çek
  // (atanmamış oldukları için çakışma kısıtı etkilenmez)
  // (müşterinin o günlerde başka bir kiralaması olmayanlar seçilir)
  const atanmamis = await db.rezervasyon.findMany({ where: { durum: "ONAYLANDI", aracId: null }, take: 20, orderBy: { alisZamani: "asc" } });
  let tasinan = 0;
  for (const rz of atanmamis) {
    if (tasinan === 3) break;
    const alis = gun(0, 15 + tasinan, 30), iade = new Date(alis.getTime() + 3 * GUN_MS);
    const dolu = await db.rezervasyon.count({ where: { musteriId: rz.musteriId, id: { not: rz.id }, durum: { in: ["ONAYLANDI", "KIRADA", "TAMAMLANDI"] },
      alisZamani: { lt: new Date(iade.getTime() + 6 * SAAT_MS) }, iadeZamani: { gt: new Date(alis.getTime() - 6 * SAAT_MS) } } });
    if (dolu) continue;
    await db.rezervasyon.update({ where: { id: rz.id }, data: { alisSubeId: koz.id, alisZamani: alis, iadeZamani: iade } });
    tasinan++;
  }
  // Ödeme bekleyen (yeni) bir çevrim içi rezervasyon
  {
    const alis = gun(9, 11), iade = new Date(alis.getTime() + 4 * GUN_MS);
    const { m, s: surucu } = musteriSec(alis, iade) ?? musteriler[20];
    await db.rezervasyon.create({ data: { rezervasyonNo: `A${trGunAnahtari(alis).slice(2, 4)}-WEB01`, musteriId: m.id, surucuId: surucu.id, sinifId: siniflar[1].id, alisSubeId: saw.id, iadeSubeId: saw.id, alisZamani: alis, iadeZamani: iade, kanal: "WEB", tutar: 8200, durum: "BEKLEMEDE", olusturmaZamani: new Date(simdi.getTime() - 5 * 60_000) } });
  }

  // ---------------------------------------------------------------- web sitesi üyeleri
  // Bireysel müşterilerin yaklaşık üçte biri üyedir. Deneme hesabı (musteri@anahtar.test), hem geçmiş hem de
  // yaklaşan rezervasyonu olan ilk bireysel müşteriye verilir; böylece "Rezervasyonlarım" sayfası boş görünmez.
  const bireysel = musteriler.filter(({ m }) => m.tur === "BIREYSEL" && !m.karaListe).map(({ m }) => m);
  // Aday müşterilerden en az rezervasyonu olan seçilir (bir bireysel müşteri için gerçekçi bir geçmiş).
  let deneme: (typeof bireysel)[number] | undefined, enAz = Infinity;
  for (const m of bireysel) {
    const [gecmis, yaklasan, toplam] = await Promise.all([
      db.rezervasyon.count({ where: { musteriId: m.id, durum: "TAMAMLANDI" } }),
      db.rezervasyon.count({ where: { musteriId: m.id, durum: "ONAYLANDI", alisZamani: { gt: simdi } } }),
      db.rezervasyon.count({ where: { musteriId: m.id } }),
    ]);
    if (gecmis > 0 && yaklasan > 0 && toplam < enAz) { deneme = m; enAz = toplam; }
  }
  for (const [i, m] of bireysel.entries()) {
    const denemeMi = m.id === deneme?.id;
    if (!denemeMi && i % 3 !== 0) continue;
    await db.musteri.update({ where: { id: m.id }, data: { parolaOzeti: ozet, uyelikZamani: m.kayitZamani, ...(denemeMi ? { eposta: "musteri@anahtar.test" } : {}) } });
  }

  // ---------------------------------------------------------------- cezalar
  const gecmisKir = kiralamaKayitlari.filter((k) => k.iade.getTime() < simdi.getTime() - 5 * GUN_MS);
  const cezaOlustur = async (k: (typeof gecmisKir)[number], p: { tur: "TRAFIK" | "HGS_OGS" | "OTOPARK"; durum: string; tutar: number; tebligGunOnce: number; aciklama: string; tahsil?: boolean }) => {
    const ihlal = new Date(k.alis.getTime() + (k.iade.getTime() - k.alis.getTime()) * 0.55);
    const c = await db.ceza.create({ data: {
      aracId: k.aracId, kiralamaId: k.kiralamaId, tur: p.tur, belgeNo: `${p.tur === "TRAFIK" ? "EDS" : p.tur === "HGS_OGS" ? "KGM" : "OTP"}-${tam(1000000, 9999999)}`,
      ihlalZamani: ihlal, tebligTarihi: tarihDegeri(trGunAnahtari(new Date(simdi.getTime() - p.tebligGunOnce * GUN_MS))), tutar: p.tutar,
      durum: p.durum as never, aciklama: p.aciklama,
    } });
    if (p.tahsil) await db.odeme.create({ data: { cezaId: c.id, tur: "CEZA", tutar: p.tutar, yontem: "KART", durum: "BASARILI", zaman: new Date(simdi.getTime() - 2 * GUN_MS) } });
  };
  const kabisli = gecmisKir.filter((k) => k.kabis);
  if (kabisli.length > 8) {
    await cezaOlustur(kabisli[0], { tur: "TRAFIK", durum: "ESLESTIRILDI", tutar: 4000, tebligGunOnce: 12, aciklama: "Hız sınırı 11–15 km/sa aşımı, D-100 Kartal" });
    await cezaOlustur(kabisli[1], { tur: "TRAFIK", durum: "ITIRAZ_EDILDI", tutar: 5000, tebligGunOnce: 20, aciklama: "Kırmızı ışık ihlali, Kozyatağı kavşağı" });
    await cezaOlustur(kabisli[2], { tur: "HGS_OGS", durum: "BILDIRILDI", tutar: 118, tebligGunOnce: 3, aciklama: "15 Temmuz Şehitler Köprüsü, ihlalli geçiş" });
    await cezaOlustur(kabisli[3], { tur: "HGS_OGS", durum: "TAHSIL_EDILDI", tutar: 59, tebligGunOnce: 9, aciklama: "FSM Köprüsü, depozitodan mahsup", tahsil: true });
    await cezaOlustur(kabisli[4], { tur: "OTOPARK", durum: "TAHSIL_EDILDI", tutar: 650, tebligGunOnce: 25, aciklama: "Belediye otoparkı, ücret ödenmeden çıkış", tahsil: true });
    await cezaOlustur(kabisli[5], { tur: "HGS_OGS", durum: "TAHSIL_EDILDI", tutar: 235, tebligGunOnce: 30, aciklama: "Kuzey Marmara Otoyolu", tahsil: true });
    await cezaOlustur(kabisli[6], { tur: "TRAFIK", durum: "IPTAL_EDILDI", tutar: 2000, tebligGunOnce: 40, aciklama: "Hız ihlali; itiraz kabul edildi" });
    await cezaOlustur(kabisli[7], { tur: "HGS_OGS", durum: "FIRMADA_KALDI", tutar: 295, tebligGunOnce: 50, aciklama: "Kiracıya ulaşılamadı" });
  }
  const kabissiz = gecmisKir.find((k) => !k.kabis);
  if (kabissiz) await cezaOlustur(kabissiz, { tur: "TRAFIK", durum: "FIRMADA_KALDI", tutar: 4000, tebligGunOnce: 35, aciklama: "KABİS kaydı olmadığı için ceza firmaya kesildi (sistem öncesi)" });

  // ---------------------------------------------------------------- bakım, muayene, sigorta
  for (const [i, a] of araclar.entries()) {
    const sonMuayene = gun(-tam(30, 600));
    const muayeneBitis = i === 5 ? gun(12) : i === 9 ? gun(24) : new Date(sonMuayene.getTime() + 730 * GUN_MS);
    const sigortaBitis = i === 7 ? gun(20) : gun(tam(40, 360));
    const kaskoBitis = i === 11 ? gun(27) : gun(tam(40, 360));
    await db.bakim.createMany({ data: [
      { aracId: a.id, tur: "MUAYENE", islemTarihi: sonMuayene, km: Math.max(0, a.km - tam(5000, 20000)), tutar: 2340, gecerlilikBitis: muayeneBitis },
      { aracId: a.id, tur: "TRAFIK_SIGORTASI", islemTarihi: new Date(sigortaBitis.getTime() - 365 * GUN_MS), km: Math.max(0, a.km - tam(1000, 30000)), tutar: tam(9, 16) * 1000, gecerlilikBitis: sigortaBitis },
      { aracId: a.id, tur: "KASKO", islemTarihi: new Date(kaskoBitis.getTime() - 365 * GUN_MS), km: Math.max(0, a.km - tam(1000, 30000)), tutar: tam(28, 60) * 1000, gecerlilikBitis: kaskoBitis },
      { aracId: a.id, tur: "PERIYODIK", islemTarihi: gun(-tam(10, 150)), km: Math.max(0, a.km - tam(1000, 9000)), tutar: tam(45, 120) * 100, sonrakiKm: Math.ceil(a.km / 15000) * 15000 + (i === 2 ? 0 : 15000) },
    ] });
  }
  // Açık hasarlar (krokide gri görünenler)
  for (const a of araclar.slice(0, 18)) {
    const [bolge, x, y] = sec(BOLGELER);
    await db.hasar.create({ data: { aracId: a.id, bolge, tur: "CIZIK", konumX: x, konumY: y, durum: "ACIK", ekspertizRaporNo: `EKS-${tam(10000, 99999)}`, tahminiMaliyet: tam(5, 30) * 100, tespitZamani: gun(-tam(20, 120)) } });
  }

  // Kiralamalar araç araç üretildiği için sözleşme numaraları en sonda teslim zamanına göre sıraya konur
  // (gerçekte numara teslim anında verilir). Benzersizlik kısıtı yüzünden önce geçici numara yazılır.
  await db.$executeRaw`UPDATE kiralama SET sozlesme_no = 'G-' || kiralama_id`;
  await db.$executeRaw`UPDATE kiralama k SET sozlesme_no = 'S' || x.yy || '-' || lpad(x.sira::text, 5, '0')
    FROM (SELECT f.kiralama_id, to_char(f.zaman AT TIME ZONE 'Europe/Istanbul', 'YY') yy,
            row_number() OVER (PARTITION BY to_char(f.zaman AT TIME ZONE 'Europe/Istanbul', 'YY') ORDER BY f.zaman, f.kiralama_id) sira
          FROM kontrol_formu f WHERE f.tip = 'TESLIM') x
    WHERE x.kiralama_id = k.kiralama_id`;

  await db.islemGunlugu.create({ data: { personelId: personel[4].id, islem: "ORNEK_VERI", ayrinti: `Örnek veriler ${simdi.toISOString()} tarihine göre oluşturuldu.` } });
  return { araclar: araclar.length, musteriler: musteriler.length, siniflar: siniflar.map((s) => sinifAd.get(s.id)), personel: personel.length };
}
