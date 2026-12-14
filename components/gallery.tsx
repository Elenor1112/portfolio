'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Shot } from '@/lib/catalog';
import { ArrowLeftIcon, ArrowRightIcon, CloseIcon } from './icons';

/*
 * The tool page's cover and screenshot grid, sharing one full-screen viewer.
 * Arrow keys and swipes move through the shots; Esc or the close button
 * returns focus to the thumbnail that opened it.
 */
export function Gallery({ title, shots }: { title: string; shots: Shot[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [index, setIndex] = useState(0);
  const touch = useRef<number | null>(null);

  const show = (i: number, from: HTMLElement) => {
    opener.current = from;
    setIndex(i);
    dialog.current?.showModal();
  };
  const step = useCallback((d: number) => setIndex((i) => (i + d + shots.length) % shots.length), [shots.length]);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    const onClose = () => opener.current?.focus();
    el.addEventListener('keydown', onKey);
    el.addEventListener('close', onClose);
    return () => {
      el.removeEventListener('keydown', onKey);
      el.removeEventListener('close', onClose);
    };
  }, [step]);

  const cover = shots[0];
  const shot = shots[index];

  return (
    <>
      <figure className="cover" data-kind={cover.kind}>
        <button type="button" onClick={(e) => show(0, e.currentTarget)} aria-label={`View screenshots of ${title}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cover.src} alt={cover.alt} width={cover.w} height={cover.h} fetchPriority="high" />
        </button>
      </figure>

      {shots.length > 1 && (
        <section className="shots" aria-labelledby="shots-title">
          <div className="shots__head">
            <h2 id="shots-title">Screenshots</h2>
            <p>{shots.length} screens</p>
          </div>
          <ul className="shots__grid">
            {shots.map((s, i) => (
              <li key={s.src}>
                <button type="button" onClick={(e) => show(i, e.currentTarget)} aria-label={`View screenshot: ${s.alt}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.srcSmall} alt="" width={s.w} height={s.h} loading="lazy" decoding="async" data-kind={s.kind} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <dialog ref={dialog} className="lightbox" aria-label={`${title} screenshots`}>
        <div className="lightbox__bar">
          <span className="lightbox__count" aria-live="polite">{index + 1} of {shots.length}</span>
          <form method="dialog">
            <button className="icon-btn" aria-label="Close"><CloseIcon /></button>
          </form>
        </div>
        <div
          className="lightbox__stage"
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touch.current == null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
            touch.current = null;
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {shot && <img key={shot.src} src={shot.src} alt={shot.alt} width={shot.w} height={shot.h} />}
        </div>
        <p className="lightbox__cap">{shot?.alt}</p>
        {shots.length > 1 && (
          <>
            <button type="button" className="lightbox__nav lightbox__nav--prev" onClick={() => step(-1)} aria-label="Previous screenshot"><ArrowLeftIcon /></button>
            <button type="button" className="lightbox__nav lightbox__nav--next" onClick={() => step(1)} aria-label="Next screenshot"><ArrowRightIcon /></button>
          </>
        )}
      </dialog>
    </>
  );
}
