import { useState } from 'react';
import { OrderRow } from './OrderRow';
import { OrderDialog } from './OrderDialog';
import { useOrders } from './useOrders';

export function OrdersPage() {
  const { orders, error, loading, reload } = useOrders();
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const shown = orders.filter((o) => (o.id + o.customer).toLowerCase().includes(query.toLowerCase()));

  return (
    <main className="mx-auto max-w-5xl p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-[22px] font-semibold text-gray-900">Đơn hàng</h1>
        <span className="rounded-full bg-green-50 px-3 py-1 text-sm text-green-800">+47% nhanh hơn tháng trước</span>
      </header>

      <section className="mt-6">
        <h2 className="text-lg font-medium text-gray-900">Danh sách</h2>
        <p className="mt-1 text-sm text-gray-600">{shown.length} đơn</p>
      </section>

      <div className="mt-4">
        <input
          className="h-11 w-full rounded-md border border-gray-300 px-3 focus-visible:ring-2"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Mã đơn hoặc tên khách"
        />
      </div>

      {loading && (
        <ul className="mt-4 space-y-2" aria-label="Đang tải danh sách đơn">
          {[1, 2, 3].map((n) => (
            <li key={n} className="h-12 animate-pulse rounded-md bg-gray-100 motion-reduce:animate-none" />
          ))}
        </ul>
      )}

      {error && (
        <div role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 p-4 text-red-800">
          Lỗi {error.code}
        </div>
      )}

      {!loading && !error && shown.length > 0 && (
        <div className="mt-4 divide-y divide-gray-200 rounded-lg border border-gray-200">
          {shown.map((o) => (
            <OrderRow key={o.id} order={o} onOpen={setOpenId} />
          ))}
        </div>
      )}

      {!loading && !error && shown.length === 0 && (
        <div className="mt-8 text-center text-gray-700">
          <p>{query ? `Không có đơn nào khớp "${query}"` : 'Chưa có đơn hàng'}</p>
          <button type="button" className="mt-3 h-11 rounded-md border px-4" onClick={query ? () => setQuery('') : reload}>
            {query ? 'Xoá tìm kiếm' : 'Tải lại danh sách'}
          </button>
        </div>
      )}

      {openId && <OrderDialog id={openId} onClose={() => setOpenId(null)} />}
    </main>
  );
}
