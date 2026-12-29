import { useEffect, useRef } from 'react';

export function OrderDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="order-title" className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
      <h2 id="order-title" className="text-lg font-semibold text-gray-900">Đơn {id}</h2>
      <form method="dialog" className="mt-6 text-right">
        <button className="h-11 rounded-md bg-blue-700 px-4 text-white focus-visible:ring-2">Đóng đơn này</button>
      </form>
    </dialog>
  );
}
