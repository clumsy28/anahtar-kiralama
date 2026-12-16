import Link from "next/link";

/** Giriş ve üyelik sayfalarının yanındaki kısa açıklama */
export function YanBilgi() {
  return (
    <aside className="hesap-yan">
      <h2>Üyelikle neler yapabilirsiniz?</h2>
      <ul>
        <li>Sürücü bilgileriniz bir sonraki rezervasyonda hazır gelir, formu yeniden doldurmazsınız.</li>
        <li>Yaklaşan ve geçmiş bütün rezervasyonlarınızı tek ekranda görürsünüz.</li>
        <li>Rezervasyonunuzu hesabınızdan iptal edebilir, kapora iadesini takip edebilirsiniz.</li>
      </ul>
      <p>
        Üye olmadan rezervasyon yaptıysanız <Link href="/rezervasyon-sorgula">rezervasyon numaranız ve soyadınızla</Link> sorgulayabilirsiniz.
        Aynı kimlik numarası ve e-posta adresiyle üye olursanız eski rezervasyonlarınız da hesabınızda görünür.
      </p>
    </aside>
  );
}
