import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  maxWidthClass = 'max-w-xl',
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0c1f16]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[90vh] flex flex-col bg-white dark:bg-[#14211b] border border-[#ddd6c7] dark:border-[#2a3c33] rounded-xl overflow-hidden shadow-xl`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#ece7dc] dark:border-[#24342c]">
          <div className="min-w-0">
            <h2
              id="modal-title"
              className="text-lg font-semibold text-[#1c1f1d] dark:text-[#ecebe6] leading-tight"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-sm text-[#5f6661] dark:text-[#9eb0a5]">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-[#5f6661] dark:text-[#9eb0a5] hover:bg-[#f7f5ef] dark:hover:bg-[#1e3028] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto crm-scroll">{children}</div>
      </div>
    </div>
  );
}
