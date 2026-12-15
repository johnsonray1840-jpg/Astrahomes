'use client';

import { useRef, useState } from 'react';
import { Expand, Play, X } from 'lucide-react';
import type { PropertyMedia } from '@/types/domain';

export function PropertyMediaGallery({
  title,
  media,
  videoTourUrl,
}: {
  title: string;
  media: PropertyMedia[];
  videoTourUrl: string | null;
}) {
  const images = media.filter((m) => m.media_type === 'image');
  const uploadedVideos = media.filter((m) => m.media_type === 'video');
  const [activeIndex, setActiveIndex] = useState(0);
  const lightboxRef = useRef<HTMLDialogElement>(null);

  const activeImage = images[activeIndex] ?? images[0];

  return (
    <div className="space-y-4">
      <div className="relative aspect-[16/10] bg-charcoal overflow-hidden border border-stone">
        {activeImage ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeImage.public_url}
              alt={activeImage.alt_text || title}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => lightboxRef.current?.showModal()}
              aria-label="View full-size photograph"
              className="absolute right-4 bottom-4 inline-flex items-center gap-2 min-h-[44px] px-4 py-2 bg-charcoal/85 backdrop-blur-sm text-offwhite border border-white/30 text-xs tracking-[0.14em] uppercase hover:bg-champagne hover:text-charcoal transition-colors cursor-pointer"
            >
              <Expand className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Enlarge</span>
            </button>
            {activeImage.caption && (
              <div className="absolute left-4 bottom-4 max-w-[65%] px-3 py-1.5 bg-charcoal/80 text-offwhite text-xs">
                {activeImage.caption}
              </div>
            )}
          </>
        ) : (
          <div className="w-full h-full grid place-items-center text-offwhite/60 font-editorial text-4xl">
            ASTRA HOMES
          </div>
        )}
      </div>

      {images.length > 1 && (
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
          {images.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Select photograph ${idx + 1} of ${images.length}`}
              aria-pressed={idx === activeIndex}
              className={`relative aspect-[4/3] overflow-hidden border-2 transition-all cursor-pointer ${
                idx === activeIndex
                  ? 'border-champagne opacity-100'
                  : 'border-transparent opacity-65 hover:opacity-100'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.public_url}
                alt={img.alt_text || `${title} view ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {(uploadedVideos.length > 0 || videoTourUrl) && (
        <div className="mt-6 bg-charcoal text-offwhite p-6 border border-stone">
          <div className="flex items-center gap-2 eyebrow-label text-champagne mb-3">
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Private Architectural Video Tour</span>
          </div>
          {uploadedVideos.map((vid) => (
            <video
              key={vid.id}
              controls
              preload="metadata"
              className="w-full aspect-video bg-obsidian"
            >
              <source src={vid.public_url} type={vid.mime_type} />
              Your browser does not support embedded HTML5 video playback.
            </video>
          ))}
          {videoTourUrl && uploadedVideos.length === 0 && (
            <a
              href={videoTourUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 min-h-[48px] px-5 py-2.5 border border-champagne text-offwhite text-xs font-semibold tracking-[0.15em] uppercase hover:bg-champagne hover:text-charcoal transition-colors"
            >
              <span>Open Hosted Video Walkthrough</span>
            </a>
          )}
        </div>
      )}

      {/* Native <dialog> Lightbox */}
      <dialog
        ref={lightboxRef}
        aria-labelledby="gallery-lightbox-title"
        onClick={(e) => {
          if (e.target === lightboxRef.current) {
            lightboxRef.current.close();
          }
        }}
        className="w-[min(1200px,95dvw)] max-h-[92dvh] bg-obsidian text-offwhite border border-white/20 p-4 sm:p-6 m-auto"
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/15">
          <h1 id="gallery-lightbox-title" className="font-editorial text-xl sm:text-2xl truncate">
            {title} — Photograph {activeIndex + 1} of {images.length}
          </h1>
          <button
            type="button"
            onClick={() => lightboxRef.current?.close()}
            aria-label="Close enlarged photograph"
            autoFocus
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] border border-white/25 text-offwhite hover:border-champagne cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        {activeImage && (
          <div className="mt-4 flex flex-col items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeImage.public_url}
              alt={activeImage.alt_text || title}
              className="max-h-[74dvh] w-auto object-contain"
            />
            {activeImage.caption && (
              <p className="mt-3 text-xs text-offwhite/75">{activeImage.caption}</p>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
