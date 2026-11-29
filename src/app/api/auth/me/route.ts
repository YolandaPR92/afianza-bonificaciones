import { NextResponse } from "next/server";
import { getSession, tieneEdicionInterna } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ session: null });

  // Se recalcula en cada llamada (nunca se guarda en el JWT) para que revocar la
  // autorización de un técnico se note de inmediato en la interfaz, sin esperar a que
  // vuelva a iniciar sesión.
  const autorizadoEdicion = await tieneEdicionInterna(session);
  return NextResponse.json({ session: { ...session, autorizadoEdicion } });
}
