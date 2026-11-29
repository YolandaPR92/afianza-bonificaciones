import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { get, run } from "@/lib/db";
import { requireRole, withAuthErrors } from "@/lib/auth";
import { logEvento } from "@/lib/audit";

async function patchHandler(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireRole(["admin_consultora"]);
  const id = parseInt(params.id);
  const body = await req.json();
  const current = await get<any>("SELECT * FROM Usuario WHERE id = $1", [id]);
  if (!current) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  if ("autorizadoEdicion" in body) {
    if (current.rol !== "tecnico") {
      return NextResponse.json({ error: "Solo se puede modificar la autorización de usuarios con rol técnico" }, { status: 400 });
    }
    const autorizadoEdicion = !!body.autorizadoEdicion;
    await run("UPDATE Usuario SET autorizadoEdicion = $1 WHERE id = $2", [autorizadoEdicion, id]);
    await logEvento(
      "Usuario",
      id,
      autorizadoEdicion ? "autorización de edición concedida" : "autorización de edición revocada",
      session.email
    );
  }

  if ("activo" in body) {
    const activo = !!body.activo;
    if (!activo && id === session.userId) {
      return NextResponse.json({ error: "No puedes dar de baja tu propia cuenta" }, { status: 400 });
    }
    await run("UPDATE Usuario SET activo = $1 WHERE id = $2", [activo, id]);
    await logEvento("Usuario", id, activo ? "reactivado" : "dado de baja", session.email);
  }

  if (typeof body.password === "string" && body.password) {
    if (body.password.length < 6) {
      return NextResponse.json({ error: "La contraseña debe tener al menos 6 caracteres" }, { status: 400 });
    }
    const passwordHash = await bcrypt.hash(body.password, 10);
    await run("UPDATE Usuario SET passwordHash = $1 WHERE id = $2", [passwordHash, id]);
    await logEvento("Usuario", id, "contraseña reseteada", session.email);
  }

  const usuario = await get<any>(
    "SELECT id, email, rol, clienteId, personaId, autorizadoEdicion, activo, createdAt FROM Usuario WHERE id = $1",
    [id]
  );
  return NextResponse.json({ usuario: { ...usuario, autorizadoEdicion: !!usuario.autorizadoEdicion, activo: !!usuario.activo } });
}

export const PATCH = withAuthErrors(patchHandler);
