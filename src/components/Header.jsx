import { ClipboardList, Plus } from "lucide-react";

export function Header({ onGoHome, onNewOrder }) {
  return (
    <>
      {/* Sidebar solo en desktop */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200 z-20">
        <button
          onClick={onGoHome}
          className="px-2 py-4 flex items-center justify-center border-b border-slate-200 cursor-pointer"
        >
          <img
            src="/logo.png"
            alt="El rey de las ojotas"
            className="w-full h-auto max-h-24 object-contain"
          />
        </button>

        <nav className="flex-1 p-3 space-y-1">
          <button
            onClick={onGoHome}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium bg-brand-red-soft text-brand-red border-l-4 border-brand-gold cursor-pointer"
          >
            <ClipboardList className="w-4 h-4" />
            Pedidos
          </button>
        </nav>

        <div className="p-3 border-t border-slate-200">
          <button
            onClick={onNewOrder}
            className="w-full flex items-center justify-center gap-2 bg-brand-red hover:bg-brand-red-dark text-white font-semibold text-sm py-2.5 px-4 rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-brand-gold" />
            Nuevo pedido
          </button>
        </div>
      </aside>

      {/* Header superior solo en móvil */}
      <header className="md:hidden sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-3 py-2 flex items-center justify-between gap-2">
        <button onClick={onGoHome} className="shrink-0 max-w-[75%]">
          <img
            src="/logo.png"
            alt="El rey de las ojotas"
            className="h-12 w-auto object-contain"
          />
        </button>

        <button
          onClick={onNewOrder}
          className="flex items-center gap-1 bg-brand-red active:bg-brand-red-dark text-white text-xs font-semibold px-3 py-2 rounded-lg shadow-sm shrink-0"
        >
          <Plus className="w-3.5 h-3.5 text-brand-gold" />
          Nuevo
        </button>
      </header>
    </>
  );
}