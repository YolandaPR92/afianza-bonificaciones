import { describe, expect, it } from "vitest";
import { TAMANO_MAXIMO_BYTES, validarArchivo } from "./validacionArchivo";

describe("validarArchivo", () => {
  it("archivo normal: sin motivo de rechazo", () => {
    expect(validarArchivo("captura.png", 1024)).toBeNull();
  });

  it("archivo sin extensión: sin motivo de rechazo", () => {
    expect(validarArchivo("Dockerfile", 1024)).toBeNull();
  });

  it("demasiado grande", () => {
    expect(validarArchivo("video.mp4", TAMANO_MAXIMO_BYTES + 1)).toMatch(/pesa más de/);
  });

  it("justo en el límite: válido", () => {
    expect(validarArchivo("documento.pdf", TAMANO_MAXIMO_BYTES)).toBeNull();
  });

  it("extensión ejecutable bloqueada", () => {
    expect(validarArchivo("instalador.exe", 1024)).toMatch(/no admitido/);
  });

  it("extensión bloqueada no distingue mayúsculas", () => {
    expect(validarArchivo("INSTALADOR.EXE", 1024)).toMatch(/no admitido/);
  });

  it("código fuente: sin motivo de rechazo", () => {
    expect(validarArchivo("script.sh", 1024)).toBeNull();
    expect(validarArchivo("app.js", 1024)).toBeNull();
  });
});
