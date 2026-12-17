export const ESTADOS = [
  {
    id: "esperando_sena",
    label: "Esperando seña",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  {
    id: "diseno",
    label: "Diseño",
    badgeClass: "bg-amber-50 text-amber-800 border-brand-gold/60",
  },
  {
    id: "en_armado",
    label: "En armado",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  {
    id: "listo",
    label: "Listo",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    id: "entregado",
    label: "Entregado",
    badgeClass: "bg-slate-200 text-slate-600 border-slate-300",
  },
];

export function getEstado(id) {
  return (
    ESTADOS.find((e) => e.id === id) ?? {
      id,
      label: id || "Sin estado",
      badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
    }
  );
}