'use client';

import { useEffect, useId, useRef } from 'react';

/** Explains an unavailable storefront operation without collecting submission data. */
export function UnavailableFeatureDialog({ title, description, onClose }: {
  title: string;
  description: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      onCancel={onClose}
      aria-labelledby={titleId}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-stone-brand bg-white p-6 backdrop:bg-black/60"
    >
      <h2 id={titleId} className="font-serif text-xl font-semibold">{title}</h2>
      <p className="my-4 text-sm text-neutral-700">{description}</p>
      <button type="button" className="rounded-md bg-neutral-900 px-4 py-2 text-sm text-white" onClick={onClose}>
        Kapat
      </button>
    </dialog>
  );
}
