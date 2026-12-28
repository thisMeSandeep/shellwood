import { type ReactNode, useEffect, useRef } from "react";

export function Modal({ title, className = "", onClose, children }: { title: string; className?: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  return (
    <dialog ref={dialog} className={`panel modal ${className}`} aria-label={title} onClose={onClose}
      onClick={(event) => { if (event.target === dialog.current) dialog.current.close(); }}>
      <div className="modal-inside">
        <header>
          <h2>{title}</h2>
          <button className="button small" onClick={() => dialog.current?.close()}>Close</button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
