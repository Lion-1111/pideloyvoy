import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useAuth } from "../hooks/use-auth";
import { getRestaurants, saveRestaurant, deleteRestaurant, generateRestaurantId, type Restaurant } from "../lib/restaurant-store";

export const Route = createFileRoute("/super-admin")({
  component: SuperAdmin,
});

function SuperAdmin() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState<Restaurant | null>(null);

  const [form, setForm] = useState({
    name: "",
    slug: "",
    whatsapp: "",
    currency: "MXN ($)",
    schedule: "",
    primaryColor: "#ea580c",
    deliveryFee: "25",
    minDeliveryOrder: "150",
  });

  useEffect(() => {
    setRestaurants(getRestaurants());
  }, []);

  const handleOpenNew = () => {
    setEditingRestaurant(null);
    setForm({
      name: "",
      slug: "",
      whatsapp: "",
      currency: "MXN ($)",
      schedule: "",
      primaryColor: "#ea580c",
      deliveryFee: "25",
      minDeliveryOrder: "150",
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (restaurant: Restaurant) => {
    setEditingRestaurant(restaurant);
    setForm({
      name: restaurant.name,
      slug: restaurant.slug,
      whatsapp: restaurant.whatsapp,
      currency: restaurant.currency,
      schedule: restaurant.schedule,
      primaryColor: restaurant.primaryColor,
      deliveryFee: String(restaurant.deliveryFee),
      minDeliveryOrder: String(restaurant.minDeliveryOrder),
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const restaurant: Restaurant = editingRestaurant
      ? {
          ...editingRestaurant,
          name: form.name,
          slug: form.slug,
          whatsapp: form.whatsapp,
          currency: form.currency,
          schedule: form.schedule,
          primaryColor: form.primaryColor,
          deliveryFee: Number(form.deliveryFee),
          minDeliveryOrder: Number(form.minDeliveryOrder),
        }
      : {
          id: generateRestaurantId(),
          name: form.name,
          slug: form.slug,
          whatsapp: form.whatsapp,
          currency: form.currency,
          schedule: form.schedule,
          primaryColor: form.primaryColor,
          deliveryFee: Number(form.deliveryFee),
          minDeliveryOrder: Number(form.minDeliveryOrder),
          isActive: true,
          subscriptionStatus: "trial",
          createdAt: new Date().toISOString(),
        };

    saveRestaurant(restaurant);
    setRestaurants(getRestaurants());
    setModalOpen(false);
  };

  const handleDelete = (id: string) => {
    if (confirm("¿Eliminar este restaurante? Esta acción no se puede deshacer.")) {
      deleteRestaurant(id);
      setRestaurants(getRestaurants());
    }
  };

  const getSubscriptionBadge = (status: Restaurant["subscriptionStatus"]) => {
    switch (status) {
      case "active":
        return <span className="text-xs px-2 py-1 rounded bg-emerald-500/20 text-emerald-400">Activo</span>;
      case "trial":
        return <span className="text-xs px-2 py-1 rounded bg-amber-500/20 text-amber-400">Prueba</span>;
      case "expired":
        return <span className="text-xs px-2 py-1 rounded bg-red-500/20 text-red-400">Expirado</span>;
      case "cancelled":
        return <span className="text-xs px-2 py-1 rounded bg-stone-500/20 text-stone-400">Cancelado</span>;
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0906] text-white">
      {/* Header */}
      <header className="bg-[#140e09] border-b border-[#26170f] px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Super Admin</h1>
          <p className="text-xs text-stone-400">Gestión de Restaurantes</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-stone-300">{user?.name}</span>
          <button
            onClick={logout}
            className="text-xs text-stone-400 hover:text-white transition-colors"
          >
            Cerrar sesión
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold">Restaurantes</h2>
            <p className="text-sm text-stone-400 mt-1">{restaurants.length} restaurantes registrados</p>
          </div>
          <button
            onClick={handleOpenNew}
            className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-sm font-bold transition-colors"
          >
            Nuevo Restaurante
          </button>
        </div>

        {/* Restaurants Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {restaurants.map((restaurant) => (
            <div
              key={restaurant.id}
              className="bg-[#140e09] border border-[#26170f] rounded-xl p-5"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-bold text-lg">{restaurant.name}</h3>
                  <p className="text-xs text-stone-400">/{restaurant.slug}</p>
                </div>
                {getSubscriptionBadge(restaurant.subscriptionStatus)}
              </div>

              <div className="space-y-2 text-xs text-stone-400 mb-4">
                <div className="flex justify-between">
                  <span>WhatsApp:</span>
                  <span className="text-stone-300">{restaurant.whatsapp}</span>
                </div>
                <div className="flex justify-between">
                  <span>Envío:</span>
                  <span className="text-stone-300">${restaurant.deliveryFee}</span>
                </div>
                <div className="flex justify-between">
                  <span>Min. pedido:</span>
                  <span className="text-stone-300">${restaurant.minDeliveryOrder}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleOpenEdit(restaurant)}
                  className="flex-1 py-2 rounded bg-[#26170f] hover:bg-[#302018] text-xs font-medium transition-colors"
                >
                  Editar
                </button>
                <button
                  onClick={() => handleDelete(restaurant.id)}
                  className="px-3 py-2 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-medium transition-colors"
                >
                  Eliminar
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
          <div className="bg-[#140e09] border border-[#26170f] rounded-xl p-6 w-full max-w-md">
            <h3 className="text-xl font-bold mb-4">
              {editingRestaurant ? "Editar Restaurante" : "Nuevo Restaurante"}
            </h3>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1">Nombre</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full bg-[#120b07] border border-[#2d1e15] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-orange-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1">Slug (URL)</label>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  className="w-full bg-[#120b07] border border-[#2d1e15] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-orange-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1">WhatsApp</label>
                <input
                  type="text"
                  value={form.whatsapp}
                  onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                  className="w-full bg-[#120b07] border border-[#2d1e15] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-orange-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">Envío</label>
                  <input
                    type="number"
                    value={form.deliveryFee}
                    onChange={(e) => setForm({ ...form, deliveryFee: e.target.value })}
                    className="w-full bg-[#120b07] border border-[#2d1e15] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-orange-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">Min. pedido</label>
                  <input
                    type="number"
                    value={form.minDeliveryOrder}
                    onChange={(e) => setForm({ ...form, minDeliveryOrder: e.target.value })}
                    className="w-full bg-[#120b07] border border-[#2d1e15] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-orange-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1">Horario</label>
                <input
                  type="text"
                  value={form.schedule}
                  onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                  className="w-full bg-[#120b07] border border-[#2d1e15] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-orange-500"
                  required
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 py-2 rounded-lg bg-[#26170f] hover:bg-[#302018] text-sm font-medium transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-sm font-bold transition-colors"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
