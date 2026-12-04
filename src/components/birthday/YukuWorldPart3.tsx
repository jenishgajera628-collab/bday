import { ArrowLeft, ArrowRight, Flower2, Heart, RotateCcw, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { RoseGarden3D } from "@/components/birthday/RoseGarden3D";
import { Button } from "@/components/ui/button";
import {
  centerHeartPortrait,
  heartCollagePhotos,
  tenThingsToAdore,
  type HeartPhoto,
} from "@/lib/birthday-content";

interface YukuWorldPart3Props {
  onReplayFilm: () => void;
}

export function YukuWorldPart3({ onReplayFilm }: YukuWorldPart3Props) {
  const galleryPhotos = useMemo(() => [centerHeartPortrait, ...heartCollagePhotos], []);

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [revealedHearts, setRevealedHearts] = useState<number[]>([1]);

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedIndex(null);
      else if (e.key === "ArrowRight")
        setSelectedIndex((c) => (c === null ? null : (c + 1) % galleryPhotos.length));
      else if (e.key === "ArrowLeft")
        setSelectedIndex((c) =>
          c === null ? null : (c - 1 + galleryPhotos.length) % galleryPhotos.length,
        );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedIndex, galleryPhotos.length]);

  const toggleHeartReveal = (id: number) => {
    setRevealedHearts((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const activePhoto: HeartPhoto | null =
    selectedIndex === null ? null : (galleryPhotos[selectedIndex] ?? null);

  return (
    <div className="yuku-world-wrap">
      {/* =================================================================
          PART 3 · SECTION 1 — HER BEAUTIFUL GALLERY
         ================================================================= */}
      <section
        className="part3-gallery-section page-section"
        id="her-gallery"
        aria-labelledby="part3-gallery-title"
      >
        {/* Subtle floating hearts behind her Polaroid gallery */}
        <div className="part3-floating-hearts" aria-hidden="true">
          <span className="p3-fh p3-fh--1">♡</span>
          <span className="p3-fh p3-fh--2">♥</span>
          <span className="p3-fh p3-fh--3">♡</span>
          <span className="p3-fh p3-fh--4">♥</span>
          <span className="p3-fh p3-fh--5">♡</span>
        </div>

        <div className="section-topline">
          <span>Section 01 / Yuku&apos;s Beautiful World</span>
          <span>
            captured with love <Heart size={12} fill="currentColor" />
          </span>
        </div>

        <div className="section-heading">
          <span className="eyebrow">
            <span className="eyebrow__line" />
            Part Three · Section One
          </span>
          <h2 id="part3-gallery-title">Her Beautiful Gallery</h2>
          <p>
            Every photograph holds a little piece of your warmth, your laughter, and the magic you
            bring into every moment.
          </p>
        </div>

        <div className="part3-polaroid-grid">
          {galleryPhotos.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              className={`part3-polaroid${index === 0 ? " part3-polaroid--featured" : ""}`}
              style={{
                ["--card-tilt" as string]: `${photo.tilt}deg`,
              }}
              onClick={() => setSelectedIndex(index)}
              aria-label={`Open full view of ${photo.title}`}
            >
              <div className="part3-polaroid__photo-wrap">
                <img
                  src={photo.src}
                  alt={`${photo.title} — Yuku`}
                  loading={index < 8 ? "eager" : "lazy"}
                  style={{ objectPosition: photo.focalPoint }}
                />
                <span className="part3-polaroid__glow" aria-hidden="true" />
              </div>
              <span className="part3-polaroid__title">{photo.title}</span>
              <span className="part3-polaroid__caption">
                <span>{photo.caption}</span>
                <Heart size={12} fill="currentColor" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* =================================================================
          PART 3 · SECTION 2 — 10 THINGS I ADORE ABOUT YOU
         ================================================================= */}
      <section
        className="part3-hearts-section page-section"
        id="adore-hearts"
        aria-labelledby="part3-hearts-title"
      >
        <div className="section-topline">
          <span>Section 02 / 10 Floating Hearts</span>
          <span>
            tap each heart <Heart size={12} fill="currentColor" />
          </span>
        </div>

        <div className="section-heading">
          <span className="eyebrow">
            <span className="eyebrow__line" />
            Part Three · Section Two
          </span>
          <h2 id="part3-hearts-title">10 Things I Adore About You</h2>
          <p>
            Click any floating heart below to open a sweet little compliment made just for you,
            Yuku.
          </p>
        </div>

        <div className="floating-adore-grid">
          {tenThingsToAdore.map((item, idx) => {
            const isOpen = revealedHearts.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                className={`adore-heart-card${isOpen ? " is-revealed" : ""}`}
                style={{
                  ["--float-delay" as string]: `${(idx % 5) * 0.45}s`,
                }}
                aria-pressed={isOpen}
                onClick={() => toggleHeartReveal(item.id)}
              >
                <span className="adore-heart-card__header">
                  <span className="adore-heart-card__num">{String(item.id).padStart(2, "0")}</span>
                  <span className="adore-heart-card__heart-badge" aria-hidden="true">
                    <Heart size={18} fill={isOpen ? "currentColor" : "none"} />
                  </span>
                </span>

                <span className="adore-heart-card__title">{item.title}</span>

                {isOpen ? (
                  <span className="adore-heart-card__compliment">{item.compliment}</span>
                ) : (
                  <span className="adore-heart-card__prompt">
                    <Sparkles size={13} /> Tap heart to reveal
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* =================================================================
          PART 3 · SECTION 3 — A GARDEN FULL OF COMPLIMENTS (3D ROSE GARDEN)
         ================================================================= */}
      <section
        className="part3-garden-section page-section"
        id="rose-garden"
        aria-labelledby="part3-garden-title"
      >
        <div className="section-topline">
          <span>Section 03 / Interactive 3D Rose Garden</span>
          <span>
            blooming for yuku <Flower2 size={13} />
          </span>
        </div>

        <div className="section-heading">
          <span className="eyebrow">
            <span className="eyebrow__line" />
            Part Three · Section Three
          </span>
          <h2 id="part3-garden-title">A Garden Full of Compliments</h2>
          <p>
            Every softly swaying 3D rose in this twilight garden holds something true about you.
            Click any bloom to read yours.
          </p>
        </div>

        <RoseGarden3D />
      </section>

      {/* Clean Minimal End Footer (Strictly Stops at Part 3 Section 3) */}
      <footer className="site-footer part3-end-footer">
        <span className="part3-end-footer__brand">
          <Heart size={14} fill="currentColor" /> Made for Yuku
        </span>
        <button type="button" className="part3-replay-btn" onClick={onReplayFilm}>
          <RotateCcw size={14} /> Replay Opening Film ↑
        </button>
      </footer>

      {/* Fullscreen Photo Viewer for Section 1 Gallery */}
      {activePhoto ? (
        <div
          className="heart-gallery"
          role="dialog"
          aria-modal="true"
          aria-label={`Photo viewer: ${activePhoto.title}`}
          onClick={() => setSelectedIndex(null)}
        >
          <div className="heart-gallery__topbar" onClick={(e) => e.stopPropagation()}>
            <span className="heart-gallery__brand">
              <Sparkles size={14} />
              Her Beautiful Gallery
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="heart-gallery__close"
              aria-label="Close photo"
              onClick={() => setSelectedIndex(null)}
            >
              <X size={20} />
            </Button>
          </div>

          <div className="heart-gallery__stage" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="ghost"
              size="icon"
              className="heart-gallery__nav heart-gallery__nav--prev"
              aria-label="Previous photograph"
              onClick={() =>
                setSelectedIndex((c) =>
                  c === null ? null : (c - 1 + galleryPhotos.length) % galleryPhotos.length,
                )
              }
            >
              <ArrowLeft size={20} />
            </Button>

            <figure key={activePhoto.id} className="heart-gallery__figure">
              <div
                className={`heart-gallery__frame${selectedIndex === 0 ? " heart-gallery__frame--gold" : ""}`}
              >
                <img
                  src={activePhoto.src}
                  alt={`${activePhoto.title} — Yuku`}
                  className="heart-gallery__img"
                />
              </div>
              <figcaption className="heart-gallery__meta">
                <h3>{activePhoto.title}</h3>
                <p>{activePhoto.caption}</p>
              </figcaption>
            </figure>

            <Button
              variant="ghost"
              size="icon"
              className="heart-gallery__nav heart-gallery__nav--next"
              aria-label="Next photograph"
              onClick={() =>
                setSelectedIndex((c) => (c === null ? null : (c + 1) % galleryPhotos.length))
              }
            >
              <ArrowRight size={20} />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
