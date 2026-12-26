import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import api from '../../services/api';

/**
 * Fetches protected bug screenshot attachments using Axios (sending JWT Bearer token)
 * and renders them via an object URL that is revoked on unmount.
 */
export default function AuthImage({ bugId, filename, alt, className = '' }) {
  const [src, setSrc] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl = null;

    api
      .get(`/bugs/${bugId}/attachments/${encodeURIComponent(filename)}`, {
        responseType: 'blob',
      })
      .then((res) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(res.data);
        setSrc(objectUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [bugId, filename]);

  if (failed) {
    return (
      <div className="flex h-40 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-xs text-slate-500 dark:border-slate-700 dark:bg-navy-950">
        <ImageOff className="mr-1.5 h-4 w-4" />
        Preview unavailable
      </div>
    );
  }

  if (!src) {
    return (
      <div className="h-40 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
    );
  }

  return (
    <a href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl">
      <img
        src={src}
        alt={alt}
        className={`h-44 w-full object-cover transition hover:scale-[1.02] ${className}`}
      />
    </a>
  );
}
