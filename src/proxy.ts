import { NextResponse, type NextRequest } from "next/server";
import { OTURUM_CEREZI, oturumDogrula } from "@/lib/oturum";

/** İyimser kontrol: geçerli oturum çerezi yoksa personel paneline girilmeden giriş sayfasına yönlendirilir.
 *  Kesin yetki kontrolü her sayfada ve her sunucu işleminde (lib/yetki.ts) ayrıca yapılır. */
export async function proxy(request: NextRequest) {
  const oturum = await oturumDogrula(request.cookies.get(OTURUM_CEREZI)?.value);
  if (!oturum) {
    const hedef = new URL("/giris", request.url);
    hedef.searchParams.set("sonra", request.nextUrl.pathname);
    return NextResponse.redirect(hedef);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/panel/:path*"] };
