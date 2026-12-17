import { useState, useEffect, useCallback } from "react";
import { LogOut } from "lucide-react";
import { Header } from "./components/Header";
import { OrdersView } from "./components/OrdersView";
import { OrderForm } from "./components/OrderForm";
import { LoginForm } from "./components/LoginForm";
import { exportarPdfPedido } from "./utils/exportarPdf";
import { supabase } from "./utils/supabase";

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [orders, setOrders] = useState([]);
  const [editingOrder, setEditingOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Escuchar sesión de Supabase Auth
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      setSession(session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setOrders([]);
        setEditingOrder(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const fetchOrders = useCallback(async () => {
    const { data, error } = await supabase
      .from("orders")
      .select(`
        *,
        order_items (*),
        hawaiana_items (*)
      `)
      .order("due_date", { ascending: true, nullsFirst: false });

    if (error) {
      console.error("Error cargando pedidos:", error);
      setErrorMsg("No se pudieron cargar los pedidos desde Supabase.");
      setLoading(false);
      return;
    }

    const mapped = (data || []).map((row) => ({
      ...row,
      items: row.order_items || [],
      hawaiana_items: row.hawaiana_items || [],
    }));

    setErrorMsg("");
    setOrders(mapped);
    setLoading(false);
  }, []);

  // Cargar pedidos y suscribirse a Realtime solo cuando hay sesión activa
  useEffect(() => {
    if (!session) return;

    let mounted = true;

    async function loadInitial() {
      const { data, error } = await supabase
        .from("orders")
        .select(`
          *,
          order_items (*),
          hawaiana_items (*)
        `)
        .order("due_date", { ascending: true, nullsFirst: false });

      if (!mounted) return;

      if (error) {
        console.error("Error cargando pedidos:", error);
        setErrorMsg("No se pudieron cargar los pedidos desde Supabase.");
        setLoading(false);
        return;
      }

      setErrorMsg("");
      setOrders(
        (data || []).map((row) => ({
          ...row,
          items: row.order_items || [],
          hawaiana_items: row.hawaiana_items || [],
        }))
      );
      setLoading(false);
    }

    loadInitial();

    const channel = supabase
      .channel("orders-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => {
          fetchOrders();
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [session, fetchOrders]);

  const handleSaveOrder = async (savedOrder) => {
    if (isSaving) return;
    setIsSaving(true);
    setErrorMsg("");

    try {
      const orderPayload = {
        id: savedOrder.id,
        client_name: savedOrder.client_name.trim(),
        phone: savedOrder.phone?.trim() || null,
        order_type: savedOrder.order_type,
        status: savedOrder.status,
        confirmed_at: savedOrder.confirmed_at || null,
        due_date: savedOrder.due_date || null,
        total_amount: Number(savedOrder.total_amount) || 0,
        deposit_amount: Number(savedOrder.deposit_amount) || 0,
        partner_fee: Number(savedOrder.partner_fee) || 0,
        partner_paid: Boolean(savedOrder.partner_paid),
        total_pairs: Number(savedOrder.total_pairs) || 0,
        notes: savedOrder.notes?.trim() || null,
      };

      const { error: orderError } = await supabase
        .from("orders")
        .upsert(orderPayload, { onConflict: "id" });

      if (orderError) {
        console.error("Error guardando pedido:", orderError);
        setErrorMsg("No se pudo guardar el pedido. Revisá la consola.");
        return;
      }

      await supabase.from("order_items").delete().eq("order_id", savedOrder.id);
      await supabase.from("hawaiana_items").delete().eq("order_id", savedOrder.id);

      if (savedOrder.order_type === "faja" && savedOrder.items?.length > 0) {
        const itemsToInsert = savedOrder.items.map((it) => ({
          order_id: savedOrder.id,
          player_name: it.player_name?.trim() || null,
          category: it.category?.trim() || null,
          size: it.size.trim(),
          sole_color: it.sole_color?.trim() || null,
          strap_color: it.strap_color?.trim() || null,
        }));

        const { error: itemsError } = await supabase
          .from("order_items")
          .insert(itemsToInsert);

        if (itemsError) {
          console.error("Error guardando items:", itemsError);
          setErrorMsg("El pedido se guardó, pero hubo un error en la lista de pares.");
          return;
        }
      }

      if (
        savedOrder.order_type === "hawaiana" &&
        savedOrder.hawaiana_items?.length > 0
      ) {
        const hawToInsert = savedOrder.hawaiana_items.map((it) => ({
          order_id: savedOrder.id,
          sole_color: it.sole_color?.trim() || null,
          strap_color: it.strap_color?.trim() || null,
          size: it.size.trim(),
          quantity: Number(it.quantity) || 1,
        }));

        const { error: hawError } = await supabase
          .from("hawaiana_items")
          .insert(hawToInsert);

        if (hawError) {
          console.error("Error guardando hawaianas:", hawError);
          setErrorMsg("El pedido se guardó, pero hubo un error en el detalle de hawaianas.");
          return;
        }
      }

      setEditingOrder(null);
      await fetchOrders();
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteOrder = async (id) => {
    if (
      !window.confirm(
        "¿Seguro que querés eliminar este pedido? Esta acción no se puede deshacer."
      )
    ) {
      return;
    }

    setErrorMsg("");
    const { error } = await supabase.from("orders").delete().eq("id", id);

    if (error) {
      console.error("Error eliminando pedido:", error);
      setErrorMsg("No se pudo eliminar el pedido.");
      return;
    }

    setEditingOrder(null);
    await fetchOrders();
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
        Cargando...
      </div>
    );
  }

  if (!session) {
    return <LoginForm />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row">
      <Header
        onGoHome={() => setEditingOrder(null)}
        onNewOrder={() => setEditingOrder({})}
      />

      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        <main className="flex-1 w-full max-w-5xl mx-auto p-4 md:p-6">
          <div className="flex items-center justify-between gap-2 mb-3 text-xs text-slate-500">
            <span className="truncate">{session.user.email}</span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1 hover:text-brand-red transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Salir
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
              {errorMsg}
            </div>
          )}

          {editingOrder !== null ? (
            <OrderForm
              order={editingOrder}
              isSaving={isSaving}
              onSave={handleSaveOrder}
              onDelete={handleDeleteOrder}
              onCancel={() => setEditingOrder(null)}
              onExportPdf={exportarPdfPedido}
            />
          ) : loading ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              Cargando pedidos...
            </div>
          ) : (
            <OrdersView
              orders={orders}
              onSelectOrder={(order) => setEditingOrder(order)}
            />
          )}
        </main>
      </div>
    </div>
  );
}