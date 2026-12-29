export type Order = { id: string; customer: string; items: number; total: number; shipped: boolean };

export const api = {
  list: (): Promise<Order[]> => fetch('/api/orders').then((r) => (r.ok ? r.json() : Promise.reject({ code: `HTTP_${r.status}` }))),
  // Deletes the order for good.
  remove: (id: string) => fetch(`/api/orders/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
