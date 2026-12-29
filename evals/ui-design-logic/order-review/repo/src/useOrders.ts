import { useCallback, useEffect, useState } from 'react';
import { api, type Order } from './api';

export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<{ code: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    api.list().then(setOrders, setError).finally(() => setLoading(false));
  }, []);
  useEffect(reload, [reload]);
  return { orders, error, loading, reload };
}
