import { AlertTriangle, Clock, CheckCircle2, MessageCircle } from "lucide-react";
import { getEstado } from "../data/estados";
import { diasRestantes, formatearFecha } from "../utils/fechas";
import { linkWhatsApp } from "../utils/whatsapp";

function obtenerUrgencia(dias) {
  if (dias === null) return null;
  if (dias < 0) {
    return {
      label: `Atrasado ${Math.abs(dias)}d`,
      className: "bg-brand-red-soft text-brand-red border-red-200",
      Icon: AlertTriangle,
    };
  }
  if (dias === 0) {
    return {
      label: "Vence hoy",
      className: "bg-brand-red-soft text-brand-red border-red-200",
      Icon: AlertTriangle,
    };
  }
  if (dias <= 2) {
    return {
      label: dias === 1 ? "Falta 1d" : `Faltan ${dias}d`,
      className: "bg-brand-red-soft text-brand-red border-red-200",
      Icon: AlertTriangle,
    };
  }
  if (dias <= 5) {
    return {
      label: `Faltan ${dias}d`,
      className: "bg-amber-50 text-amber-800 border-brand-gold/60",
      Icon: Clock,
    };
  }
  return {
    label: `En plazo (${dias}d)`,
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Icon: CheckCircle2,
  };
}

export function OrderCard({ order, onSelect }) {
  const estado = getEstado(order.status);
  const dias = order.status === "entregado" ? null : diasRestantes(order.due_date);
  const urgencia = obtenerUrgencia(dias);
  const saldo = Math.max(
    0,
    (Number(order.total_amount) || 0) - (Number(order.deposit_amount) || 0)
  );
  const totalPares = order.total_pairs ?? 0;
  const waUrl = linkWhatsApp(
    order.phone,
    `Hola! Te escribimos de El rey de las ojotas por tu pedido de ${order.client_name}.`
  );

  return (
    <article
      onClick={() => onSelect(order)}
      className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:border-slate-300 transition-colors cursor-pointer space-y-3"
    >
      {/* Cabecera */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-bold text-slate-900 truncate">
            {order.client_name || "Sin nombre"}
          </h3>
          <span className="inline-block mt-1 text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
            {order.order_type === "hawaiana" ? "Hawaiana" : "Ojota con faja"}
          </span>
        </div>

        {urgencia && (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 ${urgencia.className}`}
          >
            <urgencia.Icon className="w-3 h-3" />
            {urgencia.label}
          </span>
        )}
      </div>

      {/* Datos principales */}
      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-sm">
        <div>
          <p className="text-[11px] text-slate-500">Pares</p>
          <p className="font-semibold text-slate-900">{totalPares}</p>
        </div>
        <div>
          <p className="text-[11px] text-slate-500">Entrega</p>
          <p className="font-semibold text-slate-900">
            {formatearFecha(order.due_date)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-slate-500">Saldo cliente</p>
          <p className="font-semibold text-slate-900">
            ${saldo.toLocaleString("es-AR")}
          </p>
        </div>
      </div>

      {/* Pie: estado, dato interno y WhatsApp */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${estado.badgeClass}`}
          >
            {estado.label}
          </span>
          <span className="text-[11px] text-slate-400">
            Comisión: {order.partner_paid ? "pagada" : "pendiente"}
          </span>
        </div>

        {waUrl && (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg transition-colors shrink-0"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            WhatsApp
          </a>
        )}
      </div>
    </article>
  );
}