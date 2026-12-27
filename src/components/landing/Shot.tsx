'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { X, ZoomIn } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDialogFocus } from '@/components/dashboard/shared/useDialogFocus';

interface ShotProps {
  /** File in public/images/landing, without extension. */
  name: string;
  alt: string;
  width: number;
  height: number;
  sizes: string;
  preload?: boolean;
  className?: string;
}

/**
 * An app screenshot that opens full size when pressed. All of them were taken
 * on staging (synthetic records, parish renamed "Giáo xứ Mẫu"): never replace
 * one with a capture of production.
 */
export function Shot({ name, alt, width, height, sizes, preload, className }: ShotProps) {
  const [open, setOpen] = useState(false);
  const dialogRef = useDialogFocus(open, () => setOpen(false));
  const src = `/images/landing/${name}.webp`;

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Phóng to hình: ${alt}`}
        className={cn(
          'group relative block w-full cursor-zoom-in overflow-hidden rounded-md border border-outline-variant bg-surface text-left shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
          className,
        )}
      >
        <Image src={src} alt={alt} width={width} height={height} sizes={sizes} preload={preload} className="h-auto w-full" />
        <span
          aria-hidden="true"
          className="absolute bottom-1.5 right-1.5 flex h-7 w-7 sm:bottom-2 sm:right-2 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-outline-variant bg-surface text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-white"
        >
          <ZoomIn className="h-4 w-4" />
        </span>
      </button>

      {open && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          tabIndex={-1}
          className="fixed inset-0 z-[100] flex flex-col bg-black/85"
          onClick={() => setOpen(false)}
        >
          <div className="flex shrink-0 items-center justify-between gap-4 px-4 py-3 text-white">
            <p className="text-sm">{alt}</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng hình"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          {/* Scrolls: on a phone the picture stays wide enough to read. */}
          <div className="min-h-0 flex-1 overflow-auto px-4 pb-4">
            <Image
              src={src}
              alt={alt}
              width={width}
              height={height}
              sizes={width > 800 ? '(max-width: 900px) 900px, 1400px' : '600px'}
              onClick={(e) => e.stopPropagation()}
              className={cn('mx-auto h-auto rounded-md', width > 800 ? 'w-full min-w-[900px] max-w-[1400px]' : 'w-full max-w-[420px]')}
            />
          </div>
        </div>
      )}
    </>
  );
}
