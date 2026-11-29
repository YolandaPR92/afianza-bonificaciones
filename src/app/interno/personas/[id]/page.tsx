"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import TopBar from "@/components/TopBar";
import HistorialModal from "@/components/HistorialModal";
import { fetchMensHistorial } from "@/lib/historial";
import { avisosElegibilidadVinculo } from "@/lib/elegibilidad";

const MESES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

function Badge({ estado }: { estado: string }) {
  const map: Record<string, [string, string]> = {
    pendiente: ["badge-pend", "Pendiente de aportar"],
    en_revision: ["badge-rev", "En revisión"],
    validada: ["badge-ok", "Validada"],
    rechazada: ["badge-bad", "Rechazada"],
  };
  const [cls, label] = map[estado] || ["badge-pend", estado];
  return <span className={`badge ${cls}`}>{label}</span>;
}

export default function PersonaDetallePage({ params }: { params: { id: string } }) {
  const personaId = parseInt(params.id);
  const [session, setSession] = useState<any>(null);
  const [persona, setPersona] = useState<any>(null);
  const [vinculos, setVinculos] = useState<any[]>([]);
  const [mensualidades, setMensualidades] = useState<any[]>([]);
  const [historyFor, setHistoryFor] = useState<any[] | null>(null);
  const [editandoAportar, setEditandoAportar] = useState(false);
  const [queDebeAportar, setQueDebeAportar] = useState("");
  const [editandoBasico, setEditandoBasico] = useState(false);

  async function loadAll() {
    const me = await fetch("/api/auth/me").then((r) => r.json());
    setSession(me.session);
    const [p, v, m] = await Promise.all([
      fetch(`/api/personas/${personaId}`).then((r) => r.json()),
      fetch("/api/vinculos").then((r) => r.json()),
      fetch("/api/mensualidades").then((r) => r.json()),
    ]);
    setPersona(p.persona);
    setQueDebeAportar(p.persona?.queDebeAportar || "");
    setVinculos(v.vinculos.filter((vi: any) => vi.personaId === personaId));
    setMensualidades(m.mensualidades);
  }

  useEffect(() => { loadAll(); }, []); // eslint-disable-line

  async function openMensHistory(mensId: number) {
    setHistoryFor(await fetchMensHistorial(mensId));
  }

  async function guardarQueDebeAportar() {
    const res = await fetch(`/api/personas/${personaId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ queDebeAportar }),
    });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || "Error al guardar");
      return;
    }
    setEditandoAportar(false);
    await loadAll();
  }

  async function guardarBasico(data: any) {
    const res = await fetch(`/api/personas/${personaId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || "Error al guardar");
      return;
    }
    setEditandoBasico(false);
    await loadAll();
  }

  if (!session || !persona) return <div className="max-w-5xl mx-auto px-7 py-16 text-muted">Cargando…</div>;

  const puedeEditar = session.rol === "admin_consultora" || !!session.autorizadoEdicion;

  return (
    <div className="max-w-5xl mx-auto px-7 pb-16">
      <TopBar email={session.email} subtitle="Ficha de persona" />
      <Link href="/interno" className="text-sm text-muted underline inline-block mt-3 mb-1">&larr; Volver al panel interno</Link>

      <div className="panel mt-3">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h2 className="font-serif text-2xl text-steel">{persona.nombre}</h2>
          <div className="flex items-center gap-2">
            {persona.estado === "Baja" ? <span className="badge badge-bad">Baja</span> : <span className="badge badge-ok">Activo</span>}
            {puedeEditar && !editandoBasico && <button className="btn btn-ghost" onClick={() => setEditandoBasico(true)}>Editar</button>}
          </div>
        </div>
        {editandoBasico ? (
          <EditarBasicoForm persona={persona} onSave={guardarBasico} onCancel={() => setEditandoBasico(false)} />
        ) : (
          <div className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm">
            <div><span className="label">Cliente</span>{persona.clienteNombre || "—"}</div>
            <div><span className="label">ID de usuario</span>{persona.idUsuario || "—"}</div>
            <div><span className="label">Puesto</span>{persona.puesto || "—"}</div>
            <div><span className="label">Departamento</span>{persona.departamento || "—"}</div>
            <div><span className="label">Titulación</span>{persona.titulacion || "—"}</div>
            <div><span className="label">Fecha de incorporación</span>{persona.fechaIncorporacion || "—"}</div>
            <div><span className="label">Fecha de alta en bonificación</span>{persona.fechaAltaBonificacion || "—"}</div>
            <div><span className="label">Fecha de baja en bonificación</span>{persona.fechaBajaBonificacion || "—"}</div>
          </div>
        )}

        <div className="mt-4 pt-4 border-t border-line">
          <div className="flex items-center justify-between mb-1.5">
            <span className="label">Qué debe aportar <span className="text-muted font-normal">(visible para el cliente)</span></span>
            {puedeEditar && !editandoAportar && <button className="btn btn-ghost" onClick={() => setEditandoAportar(true)}>Editar</button>}
          </div>
          {editandoAportar ? (
            <>
              <textarea className="field min-h-[70px]" value={queDebeAportar} onChange={(e) => setQueDebeAportar(e.target.value)} />
              <div className="flex justify-end gap-2 mt-2">
                <button className="btn btn-ghost" onClick={() => { setQueDebeAportar(persona.queDebeAportar || ""); setEditandoAportar(false); }}>Cancelar</button>
                <button className="btn btn-primary" onClick={guardarQueDebeAportar}>Guardar</button>
              </div>
            </>
          ) : (
            <p className="text-sm">{persona.queDebeAportar || "—"}</p>
          )}
        </div>
      </div>

      <h3 className="font-serif text-lg text-steel mt-6 mb-3">Proyectos vinculados</h3>
      {vinculos.length === 0 && <div className="text-muted text-sm py-6 text-center">Sin proyectos vinculados.</div>}
      {vinculos.map((v) => {
        const mens = mensualidades
          .filter((m: any) => m.vinculoId === v.id)
          .sort((a: any, b: any) => a.anio - b.anio || a.mes - b.mes);
        return (
          <div key={v.id} className="border border-line rounded-lg mb-4 overflow-hidden">
            <div className="bg-paper px-4 py-3 border-b border-line flex justify-between items-center flex-wrap gap-2">
              <div>
                <span className="font-bold text-sm">{v.proyecto.nombre}</span>{" "}
                <span className="text-xs text-muted font-mono">· {v.proyecto.codigo || "—"}</span>
              </div>
              <div className="text-sm text-muted flex items-center gap-3">
                {v.rol && <span>{v.rol}</span>}
                <span>Dedicación {v.dedicacion ?? "—"}%</span>
                {v.activo ? <span className="badge badge-ok">Activo</span> : <span className="badge badge-bad">Inactivo</span>}
              </div>
            </div>
            {avisosElegibilidadVinculo(v).length > 0 && (
              <div className="px-4 py-2 border-b border-[#EFF1F3] text-sm space-y-0.5">
                {avisosElegibilidadVinculo(v).map((a, i) => (
                  <div key={i} className={a.nivel === "error" ? "text-bad" : "text-pend"}>{a.nivel === "error" ? "❌" : "⚠"} {a.texto}</div>
                ))}
              </div>
            )}
            {mens.length === 0 && <div className="px-4 py-3 text-sm text-muted">Sin mensualidades generadas todavía.</div>}
            {mens.map((m: any) => (
              <button
                key={m.id}
                className="w-full flex items-center justify-between px-4 py-2.5 border-b last:border-0 border-[#EFF1F3] text-sm text-left hover:bg-paper transition-colors"
                onClick={() => openMensHistory(m.id)}
              >
                <span className="font-semibold w-36">{MESES[m.mes - 1]} {m.anio}</span>
                <Badge estado={m.estado} />
              </button>
            ))}
          </div>
        );
      })}

      <HistorialModal historyFor={historyFor} onClose={() => setHistoryFor(null)} />
    </div>
  );
}

function EditarBasicoForm({ persona, onSave, onCancel }: { persona: any; onSave: (data: any) => void; onCancel: () => void }) {
  const [nombre, setNombre] = useState(persona.nombre);
  const [idUsuario, setIdUsuario] = useState(persona.idUsuario || "");
  const [puesto, setPuesto] = useState(persona.puesto || "");
  const [departamento, setDepartamento] = useState(persona.departamento || "");
  const [titulacion, setTitulacion] = useState(persona.titulacion || "");
  const [fechaIncorporacion, setFechaIncorporacion] = useState(persona.fechaIncorporacion || "");
  const [fechaAltaBonificacion, setFechaAltaBonificacion] = useState(persona.fechaAltaBonificacion || "");
  const [fechaBajaBonificacion, setFechaBajaBonificacion] = useState(persona.fechaBajaBonificacion || "");
  const [estado, setEstado] = useState(persona.estado);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 mb-2">
      <label className="flex flex-col gap-1 text-sm text-muted">
        Nombre completo
        <input className="field" value={nombre} onChange={(e) => setNombre(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-sm text-muted">
        ID de usuario
        <input className="field" value={idUsuario} onChange={(e) => setIdUsuario(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-sm text-muted">
        Puesto
        <input className="field" value={puesto} onChange={(e) => setPuesto(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-sm text-muted">
        Departamento
        <input className="field" value={departamento} onChange={(e) => setDepartamento(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-sm text-muted">
        Titulación
        <input className="field" value={titulacion} onChange={(e) => setTitulacion(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-sm text-muted">
        Fecha de incorporación
        <input className="field" type="date" value={fechaIncorporacion} onChange={(e) => setFechaIncorporacion(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-sm text-muted">
        Fecha de alta en bonificación
        <input className="field" type="date" value={fechaAltaBonificacion} onChange={(e) => setFechaAltaBonificacion(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-sm text-muted">
        Fecha de baja en bonificación
        <input className="field" type="date" value={fechaBajaBonificacion} onChange={(e) => setFechaBajaBonificacion(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-sm text-muted">
        Estado
        <select className="field" value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="Activo">Activo</option>
          <option value="Baja">Baja</option>
        </select>
      </label>
      <div className="flex items-end gap-2 sm:col-span-2">
        <button
          className="btn btn-primary"
          onClick={() => onSave({
            nombre, idUsuario, puesto, departamento, titulacion,
            fechaIncorporacion, fechaAltaBonificacion, fechaBajaBonificacion, estado,
          })}
        >
          Guardar
        </button>
        <button className="btn btn-ghost" onClick={onCancel}>Cancelar</button>
      </div>
    </div>
  );
}
