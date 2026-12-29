import { api, type Order } from './api';

const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

export function OrderRow({ order, onOpen }: { order: Order; onOpen: (id: string) => void }) {
  return (
    <div className="flex min-h-12 items-center gap-4 bg-white px-4 py-2">
      <div onClick={() => onOpen(order.id)} className="min-w-0 flex-1 cursor-pointer">
        <span className="block truncate font-medium text-gray-900" title={order.customer}>
          {order.customer}
        </span>
        <span className="block text-sm text-gray-600">{order.id}</span>
      </div>

      <div className="w-28 text-sm text-gray-700">
        {order.shipped ? 'Đã giao' : 'Chờ giao'}
      </div>

      <div className="w-20 text-right text-sm tabular-nums text-gray-700">
        {order.items} món
      </div>

      <div className="w-32 text-right">
        <span className="text-sm text-gray-300">{money.format(order.total)}</span>
      </div>

      <div className="w-20 text-right">
        <button
          type="button"
          className="h-11 px-3 text-sm text-red-700 focus-visible:ring-2"
          onClick={() => api.remove(order.id)}
        >
          Xoá đơn
        </button>
      </div>
    </div>
  );
}
