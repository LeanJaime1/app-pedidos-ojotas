import { useState, useMemo, useRef } from "react";
import {
  ArrowLeft,
  Save,
  Trash2,
  Plus,
  MessageCircle,
  FileDown,
} from "lucide-react";
import { ESTADOS } from "../data/estados";
import { sumarDiasHabiles } from "../utils/fechas";
import { linkWhatsApp } from "../utils/whatsapp";

function hoyISO() {
  const hoy = new Date();
  const y = hoy.getFullYear();
  const m = String(hoy.getMonth() + 1).padStart(2, "0");
  const d = String(hoy.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function OrderForm({
  order,
  isSaving = false,
  onSave,
  onDelete,
  onCancel,
  onExportPdf,
}) {
  const isEditing = Boolean(order?.id);
  const confirmedInitial = order?.confirmed_at || hoyISO();

  const [form, setForm] = useState({
    client_name: order?.client_name || "",
    phone: order?.phone || "",
    order_type: order?.order_type || "faja",
    status: order?.status || "esperando_sena",
    confirmed_at: confirmedInitial,
    due_date: order?.due_date || sumarDiasHabiles(confirmedInitial, 10),
    total_amount: order?.total_amount ?? "",
    deposit_amount: order?.deposit_amount ?? "",
    partner_fee: order?.partner_fee ?? "",
    partner_paid: Boolean(order?.partner_paid),
    notes: order?.notes || "",
    items: order?.items || [],
    hawaiana_items: order?.hawaiana_items || [],
  });

  // Carga rápida para Ojota con faja (mantiene categoría, goma y tira)
  const [newItem, setNewItem] = useState({
    player_name: "",
    category: "",
    size: "",
    sole_color: "Negro",
    strap_color: "Negro",
  });
  const nameInputRef = useRef(null);

  // Carga rápida para Hawaiana (mantiene goma y tira)
  const [newHaw, setNewHaw] = useState({
    sole_color: "Negro",
    strap_color: "Negro",
    size: "",
    quantity: 1,
  });

  const handleField = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "confirmed_at" && value) {
        next.due_date = sumarDiasHabiles(value, 10);
      }
      return next;
    });
  };

  const handleAddClubItem = () => {
    if (!newItem.size.trim()) return;

    const item = {
      id: crypto.randomUUID(),
      player_name: newItem.player_name.trim(),
      category: newItem.category.trim(),
      size: newItem.size.trim(),
      sole_color: newItem.sole_color.trim() || "Sin color",
      strap_color: newItem.strap_color.trim() || "Sin color",
    };

    setForm((prev) => ({ ...prev, items: [...prev.items, item] }));
    setNewItem((prev) => ({
      ...prev,
      player_name: "",
      size: "",
    }));
    nameInputRef.current?.focus();
  };

  const handleUpdateClubItem = (id, field, value) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it.id === id ? { ...it, [field]: value } : it
      ),
    }));
  };

  const handleRemoveClubItem = (id) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((it) => it.id !== id),
    }));
  };

  const handleAddHaw = () => {
    const qty = Number(newHaw.quantity);
    if (!newHaw.size.trim() || !qty || qty < 1) return;

    const entry = {
      id: crypto.randomUUID(),
      sole_color: newHaw.sole_color.trim() || "Sin color",
      strap_color: newHaw.strap_color.trim() || "Sin color",
      size: newHaw.size.trim(),
      quantity: qty,
    };

    setForm((prev) => ({
      ...prev,
      hawaiana_items: [...prev.hawaiana_items, entry],
    }));
    setNewHaw((prev) => ({ ...prev, size: "", quantity: 1 }));
  };

  const handleRemoveHaw = (id) => {
    setForm((prev) => ({
      ...prev,
      hawaiana_items: prev.hawaiana_items.filter((it) => it.id !== id),
    }));
  };

  const totalPairs = useMemo(() => {
    if (form.order_type === "hawaiana") {
      return form.hawaiana_items.reduce(
        (acc, it) => acc + (Number(it.quantity) || 0),
        0
      );
    }
    return form.items.length;
  }, [form.order_type, form.items, form.hawaiana_items]);

  // Agrupado por combinación "Goma X / Tira Y" y talle
  const summaryByComboAndSize = useMemo(() => {
    const grouped = {};
    const list =
      form.order_type === "hawaiana"
        ? form.hawaiana_items.map((it) => ({
            combo: `Goma ${it.sole_color || "-"} / Tira ${it.strap_color || "-"}`,
            size: it.size,
            qty: Number(it.quantity) || 0,
          }))
        : form.items.map((it) => ({
            combo: `Goma ${it.sole_color || "-"} / Tira ${it.strap_color || "-"}`,
            size: it.size,
            qty: 1,
          }));

    for (const row of list) {
      if (!grouped[row.combo]) grouped[row.combo] = {};
      grouped[row.combo][row.size] = (grouped[row.combo][row.size] || 0) + row.qty;
    }
    return grouped;
  }, [form.order_type, form.items, form.hawaiana_items]);

  const saldoCliente = Math.max(
    0,
    (Number(form.total_amount) || 0) - (Number(form.deposit_amount) || 0)
  );

  const waUrl = linkWhatsApp(
    form.phone,
    `Hola! Te escribimos de El rey de las ojotas por tu pedido de ${form.client_name}.`
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.client_name.trim() || isSaving) return;

    onSave({
      ...order,
      ...form,
      id: order?.id || crypto.randomUUID(),
      total_amount: Number(form.total_amount) || 0,
      deposit_amount: Number(form.deposit_amount) || 0,
      partner_fee:
        form.partner_fee !== ""
          ? Number(form.partner_fee)
          : totalPairs * 650,
      total_pairs: totalPairs,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Barra superior */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={isSaving}
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-60 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver
        </button>

        {isEditing && onDelete && (
          <button
            type="button"
            disabled={isSaving}
            onClick={() => onDelete(order.id)}
            className="p-2 text-slate-400 hover:text-brand-red rounded-lg hover:bg-brand-red-soft disabled:opacity-60 transition-colors cursor-pointer"
            title="Eliminar pedido"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Datos generales */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <h2 className="font-bold text-slate-900 text-sm">
          {isEditing ? "Editar pedido" : "Nuevo pedido"}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Cliente / Club *
            </label>
            <input
              type="text"
              required
              value={form.client_name}
              onChange={(e) => handleField("client_name", e.target.value)}
              placeholder="Ej: Club Atlético Lanús"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Celular (WhatsApp)
            </label>
            <div className="flex gap-2">
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => handleField("phone", e.target.value)}
                placeholder="Ej: 11 1234 5678"
                className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
              />
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center px-3 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                  title="Abrir WhatsApp"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Tipo de pedido
            </label>
            <select
              value={form.order_type}
              onChange={(e) => handleField("order_type", e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
            >
              <option value="faja">Ojota con faja (Clubes / Gimnasios)</option>
              <option value="hawaiana">Hawaiana (Eventos)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Estado
            </label>
            <select
              value={form.status}
              onChange={(e) => handleField("status", e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
            >
              {ESTADOS.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Fecha de confirmación
            </label>
            <input
              type="date"
              value={form.confirmed_at}
              onChange={(e) => handleField("confirmed_at", e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Entrega (+10 días hábiles lun–sáb)
            </label>
            <input
              type="date"
              value={form.due_date}
              onChange={(e) => handleField("due_date", e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
            />
          </div>
        </div>
      </div>

      {/* Sección económica */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <h3 className="font-bold text-slate-900 text-sm">Importes</h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Total cliente ($)
            </label>
            <input
              type="number"
              min="0"
              value={form.total_amount}
              onChange={(e) => handleField("total_amount", e.target.value)}
              placeholder="0"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Seña pagada ($)
            </label>
            <input
              type="number"
              min="0"
              value={form.deposit_amount}
              onChange={(e) => handleField("deposit_amount", e.target.value)}
              placeholder="0"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Saldo cliente ($)
            </label>
            <div className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold text-slate-800">
              ${saldoCliente.toLocaleString("es-AR")}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Comisión diseño ($)
            </label>
            <input
              type="number"
              min="0"
              value={form.partner_fee}
              onChange={(e) => handleField("partner_fee", e.target.value)}
              placeholder={String(totalPairs * 650)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 pt-1 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={form.partner_paid}
            onChange={(e) => handleField("partner_paid", e.target.checked)}
            className="w-4 h-4 accent-emerald-600"
          />
          <span className="text-xs font-medium text-slate-600">
            Comisión diseño pagada
          </span>
        </label>
      </div>

      {/* Detalle de pares según tipo */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">
              {form.order_type === "hawaiana"
                ? "Colores y talles (Hawaiana)"
                : "Lista individual del club"}
            </h3>
            <p className="text-xs text-slate-500">
              Total actual:{" "}
              <span className="font-semibold text-slate-900">
                {totalPairs} pares
              </span>
            </p>
          </div>

          {form.order_type === "faja" && form.items.length > 0 && onExportPdf && (
            <button
              type="button"
              onClick={() =>
                onExportPdf({
                  ...form,
                  total_pairs: totalPairs,
                  summary: summaryByComboAndSize,
                })
              }
              className="inline-flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-brand-gold/70 text-xs font-semibold px-3 py-2 rounded-lg transition-colors cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              Exportar PDF
            </button>
          )}
        </div>

        {form.order_type === "faja" ? (
          <>
            {/* Carga rápida con labels claros (solo Talle obligatorio) */}
            <div className="grid grid-cols-2 md:grid-cols-12 gap-2 items-end bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div className="col-span-2 md:col-span-3">
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Nombre (opcional)
                </label>
                <input
                  ref={nameInputRef}
                  type="text"
                  placeholder="Ej: Milo"
                  value={newItem.player_name}
                  onChange={(e) =>
                    setNewItem((prev) => ({ ...prev, player_name: e.target.value }))
                  }
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
                />
              </div>

              <div className="col-span-1 md:col-span-2">
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Cat. (opc.)
                </label>
                <input
                  type="text"
                  placeholder="Ej: 2017"
                  value={newItem.category}
                  onChange={(e) =>
                    setNewItem((prev) => ({ ...prev, category: e.target.value }))
                  }
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
                />
              </div>

              <div className="col-span-1 md:col-span-2">
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Talle *
                </label>
                <input
                  type="text"
                  placeholder="37/38"
                  value={newItem.size}
                  onChange={(e) =>
                    setNewItem((prev) => ({ ...prev, size: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddClubItem();
                    }
                  }}
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
                />
              </div>

              <div className="col-span-1 md:col-span-2">
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Goma
                </label>
                <input
                  type="text"
                  placeholder="Negro"
                  value={newItem.sole_color}
                  onChange={(e) =>
                    setNewItem((prev) => ({ ...prev, sole_color: e.target.value }))
                  }
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
                />
              </div>

              <div className="col-span-1 md:col-span-2">
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Tira
                </label>
                <input
                  type="text"
                  placeholder="Negro"
                  value={newItem.strap_color}
                  onChange={(e) =>
                    setNewItem((prev) => ({ ...prev, strap_color: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddClubItem();
                    }
                  }}
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
                />
              </div>

              <button
                type="button"
                onClick={handleAddClubItem}
                className="col-span-2 md:col-span-1 h-[38px] flex items-center justify-center bg-brand-red hover:bg-brand-red-dark text-white rounded-lg cursor-pointer"
                title="Agregar fila"
              >
                <Plus className="w-4 h-4 text-brand-gold" />
              </button>
            </div>

            {/* Tabla editable */}
            {form.items.length > 0 && (
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-2 text-left font-medium w-8">#</th>
                      <th className="py-2 px-2 text-left font-medium">Nombre</th>
                      <th className="py-2 px-2 text-left font-medium">Cat.</th>
                      <th className="py-2 px-2 text-left font-medium">Talle</th>
                      <th className="py-2 px-2 text-left font-medium">Goma</th>
                      <th className="py-2 px-2 text-left font-medium">Tira</th>
                      <th className="py-2 px-2 w-8"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {form.items.map((item, idx) => (
                      <tr key={item.id}>
                        <td className="py-1.5 px-2 text-xs text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-1.5 px-1">
                          <input
                            type="text"
                            placeholder="Sin nombre"
                            value={item.player_name}
                            onChange={(e) =>
                              handleUpdateClubItem(
                                item.id,
                                "player_name",
                                e.target.value
                              )
                            }
                            className="w-full min-w-[100px] px-1.5 py-1 rounded border border-transparent hover:border-slate-200 focus:border-brand-amber focus:outline-none placeholder:text-slate-300"
                          />
                        </td>
                        <td className="py-1.5 px-1">
                          <input
                            type="text"
                            placeholder="-"
                            value={item.category}
                            onChange={(e) =>
                              handleUpdateClubItem(
                                item.id,
                                "category",
                                e.target.value
                              )
                            }
                            className="w-16 px-1.5 py-1 rounded border border-transparent hover:border-slate-200 focus:border-brand-amber focus:outline-none placeholder:text-slate-300"
                          />
                        </td>
                        <td className="py-1.5 px-1">
                          <input
                            type="text"
                            value={item.size}
                            onChange={(e) =>
                              handleUpdateClubItem(
                                item.id,
                                "size",
                                e.target.value
                              )
                            }
                            className="w-16 px-1.5 py-1 rounded border border-transparent hover:border-slate-200 focus:border-brand-amber focus:outline-none font-semibold"
                          />
                        </td>
                        <td className="py-1.5 px-1">
                          <input
                            type="text"
                            value={item.sole_color}
                            onChange={(e) =>
                              handleUpdateClubItem(
                                item.id,
                                "sole_color",
                                e.target.value
                              )
                            }
                            className="w-20 px-1.5 py-1 rounded border border-transparent hover:border-slate-200 focus:border-brand-amber focus:outline-none"
                          />
                        </td>
                        <td className="py-1.5 px-1">
                          <input
                            type="text"
                            value={item.strap_color}
                            onChange={(e) =>
                              handleUpdateClubItem(
                                item.id,
                                "strap_color",
                                e.target.value
                              )
                            }
                            className="w-20 px-1.5 py-1 rounded border border-transparent hover:border-slate-200 focus:border-brand-amber focus:outline-none"
                          />
                        </td>
                        <td className="py-1.5 px-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveClubItem(item.id)}
                            className="text-slate-400 hover:text-brand-red cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <>
            {/* Carga rápida Hawaiana con labels claros */}
            <div className="grid grid-cols-2 md:grid-cols-12 gap-2 items-end bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div className="col-span-1 md:col-span-3">
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Goma
                </label>
                <input
                  type="text"
                  placeholder="Negro"
                  value={newHaw.sole_color}
                  onChange={(e) =>
                    setNewHaw((prev) => ({ ...prev, sole_color: e.target.value }))
                  }
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
                />
              </div>

              <div className="col-span-1 md:col-span-3">
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Tira
                </label>
                <input
                  type="text"
                  placeholder="Negro"
                  value={newHaw.strap_color}
                  onChange={(e) =>
                    setNewHaw((prev) => ({ ...prev, strap_color: e.target.value }))
                  }
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
                />
              </div>

              <div className="col-span-1 md:col-span-2">
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Talle *
                </label>
                <input
                  type="text"
                  placeholder="37/38"
                  value={newHaw.size}
                  onChange={(e) =>
                    setNewHaw((prev) => ({ ...prev, size: e.target.value }))
                  }
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
                />
              </div>

              <div className="col-span-1 md:col-span-2">
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Cantidad
                </label>
                <input
                  type="number"
                  min="1"
                  value={newHaw.quantity}
                  onChange={(e) =>
                    setNewHaw((prev) => ({ ...prev, quantity: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddHaw();
                    }
                  }}
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
                />
              </div>

              <button
                type="button"
                onClick={handleAddHaw}
                className="col-span-2 md:col-span-2 h-[38px] flex items-center justify-center gap-1 bg-brand-red hover:bg-brand-red-dark text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                <Plus className="w-4 h-4 text-brand-gold" />
                Agregar
              </button>
            </div>

            {form.hawaiana_items.length > 0 && (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {form.hawaiana_items.map((it) => (
                  <div
                    key={it.id}
                    className="flex items-center justify-between px-3 py-2 text-sm"
                  >
                    <span>
                      <strong className="text-slate-900">
                        Goma {it.sole_color} / Tira {it.strap_color}
                      </strong>{" "}
                      · Talle {it.size} ·{" "}
                      <span className="font-semibold text-brand-red">
                        {it.quantity} pares
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveHaw(it.id)}
                      className="text-slate-400 hover:text-brand-red cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Resumen consolidado por combinación (Goma / Tira) y talle */}
        {Object.keys(summaryByComboAndSize).length > 0 && (
          <div className="pt-3 border-t border-slate-200 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Resumen para armar
            </h4>
            <div className="space-y-2">
              {Object.entries(summaryByComboAndSize).map(([combo, talles]) => (
                <div
                  key={combo}
                  className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex flex-wrap items-center gap-2 text-xs"
                >
                  <span className="font-bold text-slate-800 mr-1">{combo}:</span>
                  {Object.entries(talles)
                    .sort(([a], [b]) =>
                      a.localeCompare(b, undefined, { numeric: true })
                    )
                    .map(([talle, cant]) => (
                      <span
                        key={talle}
                        className="bg-white border border-slate-200 px-2 py-0.5 rounded font-medium text-slate-700"
                      >
                        T.{talle}: <strong>{cant}</strong>
                      </span>
                    ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Notas */}
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <label className="block text-xs font-medium text-slate-600 mb-1">
          Notas internas
        </label>
        <textarea
          rows={2}
          value={form.notes}
          onChange={(e) => handleField("notes", e.target.value)}
          placeholder="Aclaraciones de entrega, colores especiales, escudo..."
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/70"
        />
      </div>

      {/* Barra inferior de guardado */}
      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 pb-6">
        <button
          type="button"
          disabled={isSaving}
          onClick={onCancel}
          className="w-full sm:w-auto px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-700 text-sm font-medium transition-colors cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-brand-red hover:bg-brand-red-dark disabled:opacity-60 text-white text-sm font-semibold px-6 py-2.5 rounded-lg shadow-sm transition-colors cursor-pointer"
        >
          <Save className="w-4 h-4 text-brand-gold" />
          {isSaving
            ? "Guardando..."
            : isEditing
              ? "Guardar cambios"
              : "Guardar pedido"}
        </button>
      </div>
    </form>
  );
}