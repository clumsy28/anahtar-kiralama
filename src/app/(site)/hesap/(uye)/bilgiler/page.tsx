import { Suspense } from "react";
import { Yukleniyor } from "@/components/ortak";
import { maskele } from "@/lib/kimlik";
import { uyeIste } from "@/lib/uyelik";
import { yaz } from "@/lib/zaman";
import { BilgiFormu, ParolaFormu } from "../../Formlar";

export const metadata = { title: "Bilgilerim" };

async function Icerik() {
  const u = await uyeIste("/hesap/bilgiler");
  return (
    <>
      <section className="blok">
        <h2>Kişisel bilgiler</h2>
        <div className="bilgi-izgara" style={{ marginBottom: 14 }}>
          <div><b>Ad soyad</b>{u.adSoyad}</div>
          <div><b>T.C. kimlik no</b>{maskele(u.kimlikSon4)}</div>
          {u.uyelikZamani && <div><b>Üyelik tarihi</b>{yaz.tarih(u.uyelikZamani)}</div>}
        </div>
        <p className="soluk" style={{ marginBottom: 14 }}>Ad soyad ve kimlik numarası sözleşmelerde kullanıldığı için buradan değiştirilemez; değişiklik için şubemize başvurabilirsiniz.</p>
        <BilgiFormu u={{ telefon: u.telefon, eposta: u.eposta, adres: u.adres ?? "", kampanya: u.kampanyaOnayi }} />
      </section>
      <section className="blok">
        <h2>Parola</h2>
        <ParolaFormu />
      </section>
    </>
  );
}

export default function Bilgilerim() {
  return (
    <>
      <h1>Bilgilerim</h1>
      <Suspense fallback={<Yukleniyor />}><Icerik /></Suspense>
    </>
  );
}
