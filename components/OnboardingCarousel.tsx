"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, Camera, ChevronRight, MapPin, ShieldCheck } from "@/components/icons";
import type { IconProps } from "@/components/icons";
import LanguageToggle from "@/components/LanguageToggle";
import { useUiLanguage, type DictKey } from "@/lib/i18n";

/* Full-screen first-visit quick tour. Interaction logic (snap-scroll track,
   stop-based navigation, pointer swipe, arrow-key support) follows the
   uploaded reference carousel; visuals use Kinetic Trace tokens only. */

const STORAGE_KEY = "kt-tour-seen";
const TOUR_EVENT = "kt-tour-changed";

const slides: {
  labelKey: DictKey;
  titleKey: DictKey;
  bodyKey: DictKey;
  panel: string;
  icon: (props: IconProps) => React.ReactElement;
  numeral: string;
}[] = [
  {
    labelKey: "tour_label_report",
    titleKey: "tour_title_report",
    bodyKey: "tour_body_report",
    panel: "tour-slide-report",
    icon: Camera,
    numeral: "01",
  },
  {
    labelKey: "tour_label_verify",
    titleKey: "tour_title_verify",
    bodyKey: "tour_body_verify",
    panel: "tour-slide-verify",
    icon: ShieldCheck,
    numeral: "02",
  },
  {
    labelKey: "tour_label_track",
    titleKey: "tour_title_track",
    bodyKey: "tour_body_track",
    panel: "tour-slide-track",
    icon: MapPin,
    numeral: "03",
  },
];

/* localStorage-backed store, read through useSyncExternalStore so the tour
   renders without hydration mismatches: the server snapshot reports the tour
   as seen, and first-time visitors get it immediately after hydration. */
function subscribeTour(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(TOUR_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(TOUR_EVENT, onChange);
  };
}

function readTourSeen() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return true; /* private mode: never block the app behind an unsaveable flag */
  }
}

function markTourSeen() {
  try {
    window.localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(TOUR_EVENT));
}

export default function OnboardingCarousel() {
  const router = useRouter();
  const { t } = useUiLanguage();
  const seen = useSyncExternalStore(subscribeTour, readTourSeen, () => true);
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ x: number; y: number; id: number } | null>(null);
  const scrollFrame = useRef(0);

  const close = useCallback(() => markTourSeen(), []);

  /* Lock page scroll and allow Escape to dismiss while open. */
  useEffect(() => {
    if (seen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") markTourSeen();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [seen]);

  function move(direction: -1 | 1 | "start" | "end") {
    const list = track.current;
    if (!list) return;
    const max = list.scrollWidth - list.clientWidth;
    const first = list.firstElementChild?.getBoundingClientRect();
    if (!first) return;
    const offsets = Array.from(list.children, (card) => {
      const offset = card.getBoundingClientRect().left - first.left;
      return Math.min(offset, max);
    });
    const stops = [...new Set([0, ...offsets, max])];
    const current = list.scrollLeft;
    const left =
      direction === "start"
        ? 0
        : direction === "end"
          ? max
          : direction === 1
            ? (stops.find((stop) => stop > current + 2) ?? max)
            : ([...stops].reverse().find((stop) => stop < current - 2) ?? 0);
    list.scrollTo({
      left,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  function handleKeys(event: React.KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    switch (event.key) {
      case "ArrowLeft":
        event.preventDefault();
        move(-1);
        break;
      case "ArrowRight":
        event.preventDefault();
        move(1);
        break;
      case "Home":
        event.preventDefault();
        move("start");
        break;
      case "End":
        event.preventDefault();
        move("end");
        break;
    }
  }

  function startSwipe(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function endSwipe(event: React.PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    if (!start || start.id !== event.pointerId) return;
    gesture.current = null;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (Math.abs(x) >= 36 && Math.abs(x) > Math.abs(y)) move(x < 0 ? 1 : -1);
  }

  /* Keep the dot indicator in sync while the track scrolls. */
  function handleScroll() {
    if (scrollFrame.current) return;
    scrollFrame.current = window.requestAnimationFrame(() => {
      scrollFrame.current = 0;
      const list = track.current;
      const first = list?.firstElementChild?.getBoundingClientRect();
      if (!list || !first) return;
      const current = list.scrollLeft;
      let best = 0;
      let bestDistance = Number.POSITIVE_INFINITY;
      Array.from(list.children).forEach((card, i) => {
        const distance = Math.abs(card.getBoundingClientRect().left - first.left - current);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = i;
        }
      });
      setIndex(best);
    });
  }

  function jumpTo(i: number) {
    const list = track.current;
    const first = list?.firstElementChild?.getBoundingClientRect();
    if (!list || !first) return;
    list.scrollTo({
      left: list.children[i].getBoundingClientRect().left - first.left,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  function getStarted() {
    markTourSeen();
    router.push("/reports");
  }

  if (seen) return null;

  return (
    <div className="tour-overlay" role="dialog" aria-modal="true" aria-label={t("tour_aria")}>
      <div className="tour-top">
        <Image
          src="/logo-white.png"
          alt=""
          width={1024}
          height={427}
          className="h-7 w-auto object-contain"
        />
        <LanguageToggle />
      </div>

      <section aria-roledescription="carousel" className="tour-stage">
        <div
          ref={track}
          role="group"
          aria-label="Tour cards"
          tabIndex={0}
          onScroll={handleScroll}
          onPointerDown={startSwipe}
          onPointerUp={endSwipe}
          onLostPointerCapture={() => {
            gesture.current = null;
          }}
          onKeyDown={handleKeys}
          className="tour-track"
        >
          {slides.map((slide, i) => {
            const Icon = slide.icon;
            return (
              <article
                key={slide.labelKey}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} / ${slides.length}`}
                className={`tour-slide ${slide.panel}`}
              >
                <div className="tour-scrim" aria-hidden="true" />
                <span className="tour-numeral" aria-hidden="true">
                  {slide.numeral}
                </span>
                <div className="tour-glass" aria-hidden="true">
                  <Icon size={64} strokeWidth={1.5} />
                </div>
                <div className="tour-copy">
                  <p className="tour-label">{t(slide.labelKey)}</p>
                  <h2 className="tour-hero">{t(slide.titleKey)}</h2>
                  <p className="tour-body">{t(slide.bodyKey)}</p>
                </div>
              </article>
            );
          })}
        </div>

        <div className="tour-controls">
          <div className="tour-dots-row">
            <button
              type="button"
              className="tour-arrow"
              onClick={() => move(-1)}
              disabled={index === 0}
              aria-label={t("tour_prev")}
            >
              <ArrowLeft size={16} />
            </button>
            <div className="tour-dots" role="tablist" aria-label="Tour progress">
              {slides.map((slide, i) => (
                <button
                  key={slide.labelKey}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`${i + 1} / ${slides.length}`}
                  className={`tour-dot ${i === index ? "tour-dot-active" : ""}`}
                  onClick={() => jumpTo(i)}
                />
              ))}
            </div>
            <button
              type="button"
              className="tour-arrow"
              onClick={() => move(1)}
              disabled={index === slides.length - 1}
              aria-label={t("tour_next")}
            >
              <ChevronRight size={16} />
            </button>
          </div>
          <div className="tour-actions">
            <button type="button" className="tour-skip-btn" onClick={close}>
              {t("tour_skip")}
            </button>
            <button type="button" className="tour-cta" onClick={getStarted}>
              {t("tour_get_started")}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
