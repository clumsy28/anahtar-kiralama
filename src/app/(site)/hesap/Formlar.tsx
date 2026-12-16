"use client";

import Link from "next/link";
import { useActionState } from "react";
import { bilgileriGuncelle, parolaDegistir, uyeGirisi, uyeOl, type FormDurumu } from "./islemler";

export function UyeGirisFormu({ sonra }: { sonra: string }) {
  const [d, eylem, bekliyor] = useActionState<FormDurumu, FormData>(uyeGirisi, {});
  return (
    <form action={eylem} className="hesap-form">
      <input type="hidden" name="sonra" value={sonra} />
      <div className="alan"><label htmlFor="eposta">E-posta adresi</label>
        <input id="eposta" name="eposta" type="email" autoComplete="username" defaultValue={d.alanlar?.eposta} required /></div>
      <div className="alan"><label htmlFor="parola">Parola</label>
        <input id="parola" name="parola" type="password" autoComplete="current-password" required /></div>
      {d.hata && <div className="hata-kutusu" role="alert">{d.hata}</div>}
      <button className="dugme" type="submit" disabled={bekliyor}>{bekliyor ? "Giriş yapılıyor…" : "Giriş yap"}</button>
      <p className="hesap-alt">Hesabınız yok mu? <Link href={`/hesap/uye-ol${sonra !== "/hesap" ? `?sonra=${encodeURIComponent(sonra)}` : ""}`}>Üye olun</Link></p>
    </form>
  );
}

export function UyeOlFormu({ sonra }: { sonra: string }) {
  const [d, eylem, bekliyor] = useActionState<FormDurumu, FormData>(uyeOl, {});
  const a = d.alanlar ?? {};
  return (
    <form action={eylem} className="hesap-form">
      <input type="hidden" name="sonra" value={sonra} />
      <div className="alan"><label htmlFor="adSoyad">Ad soyad</label><input id="adSoyad" name="adSoyad" autoComplete="name" defaultValue={a.adSoyad} required /></div>
      <div className="alan"><label htmlFor="kimlik">T.C. kimlik no</label><input id="kimlik" name="kimlik" inputMode="numeric" autoComplete="off" defaultValue={a.kimlik} required />
        <span className="ipucu">Kiralama sözleşmesi ve KABİS bildirimi için gereklidir. Deneme için 10000000146 kullanabilirsiniz.</span></div>
      <div className="izgara2">
        <div className="alan"><label htmlFor="telefon">Cep telefonu</label><input id="telefon" name="telefon" type="tel" placeholder="05xx xxx xx xx" autoComplete="tel" defaultValue={a.telefon} required /></div>
        <div className="alan"><label htmlFor="eposta">E-posta adresi</label><input id="eposta" name="eposta" type="email" autoComplete="email" defaultValue={a.eposta} required /></div>
        <div className="alan"><label htmlFor="parola">Parola</label><input id="parola" name="parola" type="password" autoComplete="new-password" minLength={8} required />
          <span className="ipucu">En az 8 karakter.</span></div>
        <div className="alan"><label htmlFor="parola2">Parola (tekrar)</label><input id="parola2" name="parola2" type="password" autoComplete="new-password" minLength={8} required /></div>
      </div>
      <label className="onay-kutusu"><input type="checkbox" name="aydinlatma" defaultChecked={a.aydinlatma === "on"} required />
        <span><a href="/aydinlatma" target="_blank">Kişisel verilerin işlenmesine ilişkin aydınlatma metnini</a> okudum.</span></label>
      <label className="onay-kutusu"><input type="checkbox" name="kampanya" defaultChecked={a.kampanya === "on"} />
        <span>Kampanyalardan SMS ve e-posta ile haberdar olmak istiyorum. <span className="soluk">(İsteğe bağlı)</span></span></label>
      {d.hata && <div className="hata-kutusu" role="alert">{d.hata}</div>}
      <button className="dugme" type="submit" disabled={bekliyor}>{bekliyor ? "Hesabınız açılıyor…" : "Üye ol"}</button>
      <p className="hesap-alt">Zaten üye misiniz? <Link href={`/hesap/giris${sonra !== "/hesap" ? `?sonra=${encodeURIComponent(sonra)}` : ""}`}>Giriş yapın</Link></p>
    </form>
  );
}

export function BilgiFormu({ u }: { u: { telefon: string; eposta: string; adres: string; kampanya: boolean } }) {
  const [d, eylem, bekliyor] = useActionState<FormDurumu, FormData>(bilgileriGuncelle, {});
  return (
    <form action={eylem} className="hesap-form">
      <div className="izgara2">
        <div className="alan"><label htmlFor="telefon">Cep telefonu</label><input id="telefon" name="telefon" type="tel" defaultValue={u.telefon} required /></div>
        <div className="alan"><label htmlFor="eposta">E-posta adresi</label><input id="eposta" name="eposta" type="email" defaultValue={u.eposta} required /></div>
      </div>
      <div className="alan"><label htmlFor="adres">Tebligat adresi</label><input id="adres" name="adres" defaultValue={u.adres} />
        <span className="ipucu">Trafik cezası gibi resmî bildirimlerin size ulaşması için kullanılır.</span></div>
      <label className="onay-kutusu"><input type="checkbox" name="kampanya" defaultChecked={u.kampanya} /><span>Kampanyalardan SMS ve e-posta ile haberdar olmak istiyorum.</span></label>
      {d.hata && <div className="hata-kutusu" role="alert">{d.hata}</div>}
      {d.tamam && <div className="basari-kutusu" role="status">{d.tamam}</div>}
      <div><button className="dugme" type="submit" disabled={bekliyor}>{bekliyor ? "Kaydediliyor…" : "Bilgilerimi kaydet"}</button></div>
    </form>
  );
}

export function ParolaFormu() {
  const [d, eylem, bekliyor] = useActionState<FormDurumu, FormData>(parolaDegistir, {});
  return (
    <form action={eylem} className="hesap-form">
      <div className="alan"><label htmlFor="eskiParola">Mevcut parola</label><input id="eskiParola" name="eskiParola" type="password" autoComplete="current-password" required /></div>
      <div className="izgara2">
        <div className="alan"><label htmlFor="yeniParola">Yeni parola</label><input id="yeniParola" name="yeniParola" type="password" autoComplete="new-password" minLength={8} required /></div>
        <div className="alan"><label htmlFor="yeniParola2">Yeni parola (tekrar)</label><input id="yeniParola2" name="yeniParola2" type="password" autoComplete="new-password" minLength={8} required /></div>
      </div>
      {d.hata && <div className="hata-kutusu" role="alert">{d.hata}</div>}
      {d.tamam && <div className="basari-kutusu" role="status">{d.tamam}</div>}
      <div><button className="dugme ikincil" type="submit" disabled={bekliyor}>{bekliyor ? "Değiştiriliyor…" : "Parolayı değiştir"}</button></div>
    </form>
  );
}
