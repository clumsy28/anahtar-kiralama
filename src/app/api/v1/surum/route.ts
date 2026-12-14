import { API_SURUMU, yanit } from "@/lib/api";
import { UYGULAMA } from "@/lib/uygulama";

/** GET /api/v1/surum: API sürümü ve uygulamanın en son sürümü (uygulama güncelleme uyarısı için). */
export async function GET() {
  return yanit({ api: API_SURUMU, uygulama: { surum: UYGULAMA.surum, apk: UYGULAMA.apk } });
}
