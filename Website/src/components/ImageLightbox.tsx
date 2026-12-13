import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/**
 * A full-size image over the page, instead of opening the bare image file (which leaves phone users
 * without a way back). Closes with ✕, Esc, a tap outside, or the Back button: opening adds a history
 * step, so Back closes the viewer and keeps the page where it was.
 */
export function ImageLightbox({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  useEffect(() => {
    window.history.pushState({ lightbox: true }, '');
    const onPop = () => onClose();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && window.history.back();
    window.addEventListener('popstate', onPop);
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('popstate', onPop);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  // Closing by ✕ or a tap goes back one step, removing the history entry added above.
  const close = () => window.history.back();
  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={alt} onClick={close}>
      <button type="button" className="lightbox-close" onClick={close} aria-label="Close"><X size={20} /></button>
      <img src={src} alt={alt} onClick={(e) => e.stopPropagation()} />
    </div>,
    document.body,
  );
}
