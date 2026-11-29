// Validación de archivos adjuntos a una evidencia, compartida entre el formulario de
// subida (portal cliente) y la API (/api/evidencias): un archivo binario y no legible
// (ejecutable, instalador) no aporta nada que un técnico pueda revisar, y un archivo
// enorme puede colgar la subida sin avisar. No se restringe por tipo de código o
// documento: cualquier fuente legible (código, texto, capturas, PDF...) es evidencia
// válida.

export const TAMANO_MAXIMO_MB = 15;
export const TAMANO_MAXIMO_BYTES = TAMANO_MAXIMO_MB * 1024 * 1024;

export const EXTENSIONES_BLOQUEADAS = [
  "exe", "msi", "dll", "com", "scr", "bat", "cmd",
  "app", "deb", "rpm", "apk", "ipa",
];

function extension(nombre: string): string {
  const i = nombre.lastIndexOf(".");
  return i === -1 ? "" : nombre.slice(i + 1).toLowerCase();
}

/** null si el archivo es válido; si no, el motivo por el que se rechaza. */
export function validarArchivo(nombre: string, tamano: number): string | null {
  if (tamano > TAMANO_MAXIMO_BYTES) {
    return `"${nombre}" pesa más de ${TAMANO_MAXIMO_MB} MB`;
  }
  const ext = extension(nombre);
  if (ext && EXTENSIONES_BLOQUEADAS.includes(ext)) {
    return `"${nombre}" es un tipo de archivo no admitido (.${ext}): no es legible como evidencia de trabajo técnico`;
  }
  return null;
}
