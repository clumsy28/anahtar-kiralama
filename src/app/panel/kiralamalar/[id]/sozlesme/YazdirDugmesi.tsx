"use client";

export function YazdirDugmesi({ metin = "Yazdır / PDF olarak kaydet" }: { metin?: string }) {
  return <button className="dugme" type="button" onClick={() => window.print()}>{metin}</button>;
}
