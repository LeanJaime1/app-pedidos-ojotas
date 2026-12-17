export function sumarDiasHabiles(fechaStr, dias = 10) {
  if (!fechaStr) return "";
  const [y, m, d] = fechaStr.split("-").map(Number);
  const fecha = new Date(y, m - 1, d);
  let sumados = 0;

  while (sumados < dias) {
    fecha.setDate(fecha.getDate() + 1);
    if (fecha.getDay() !== 0) {
      sumados += 1;
    }
  }

  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

export function diasRestantes(fechaEntregaStr) {
  if (!fechaEntregaStr) return null;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const [y, m, d] = fechaEntregaStr.split("-").map(Number);
  const entrega = new Date(y, m - 1, d);
  entrega.setHours(0, 0, 0, 0);

  const diffMs = entrega - hoy;
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function formatearFecha(fechaStr) {
  if (!fechaStr) return "-";
  const [y, m, d] = fechaStr.split("-");
  return `${d}/${m}/${y.slice(-2)}`;
}