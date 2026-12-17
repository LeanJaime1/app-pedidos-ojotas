import { useState, useMemo } from "react";
import { Search } from "lucide-react";
import { ESTADOS } from "../data/estados";
import { OrderCard } from "./OrderCard";

export function OrdersView({ orders, onSelectOrder }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...orders]
      .filter((order) => {
        if (statusFilter !== "todos" && order.status !== statusFilter) {
          return false;
        }
        if (!query) return true;
        return (order.client_name || "").toLowerCase().includes(query);
      })
      .sort((a, b) => {
        // Los entregados van al final; el resto por fecha de entrega más próxima
        if (a.status === "entregado" && b.status !== "entregado") return 1;
        if (a.status !== "entregado" && b.status === "entregado") return -1;
        return (a.due_date || "9999-12-31").localeCompare(
          b.due_date || "9999-12-31"
        );
      });
  }, [orders, search, statusFilter]);

  return (
    <section className="space-y-4">
      {/* Buscador */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por cliente o club..."
          className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-gold/70 focus:border-brand-amber"
        />
      </div>

      {/* Filtros por estado */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 md:mx-0 md:px-0">
        <button
          onClick={() => setStatusFilter("todos")}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
            statusFilter === "todos"
              ? "bg-brand-red text-white border-brand-red"
              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
          }`}
        >
          Todos ({orders.length})
        </button>

        {ESTADOS.map((estado) => {
          const isActive = statusFilter === estado.id;
          return (
            <button
              key={estado.id}
              onClick={() => setStatusFilter(estado.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                isActive
                  ? "bg-brand-red text-white border-brand-red"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {estado.label}
            </button>
          );
        })}
      </div>

      {/* Lista de pedidos */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-xl p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            No hay pedidos para mostrar
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Probá cambiar el filtro o cargá un pedido nuevo.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onSelect={onSelectOrder}
            />
          ))}
        </div>
      )}
    </section>
  );
}