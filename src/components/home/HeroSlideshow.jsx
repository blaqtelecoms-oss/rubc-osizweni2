import { useEffect, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Image } from "@/components/ui/image";

const DEFAULT_IMAGE =
  "https://media.base44.com/images/public/6af457b18b97f5ec0e39c834/2336897f5_generated_image.png";

const SLIDE_MS = 8000;

/**
 * The home hero: an espresso panel that cycles through the church's slides
 * (verse of the day, gatherings, theme of the year and of the month).
 * The office edits the words in the admin portal; the panel pauses on hover,
 * on focus and for anyone who prefers reduced motion.
 */
export default function HeroSlideshow({ slides }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  useEffect(() => {
    if (index > count - 1) setIndex(0);
  }, [count, index]);

  useEffect(() => {
    if (paused || count < 2) return undefined;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), SLIDE_MS);
    return () => clearInterval(timer);
  }, [paused, count]);

  if (!count) return null;

  const active = slides[Math.min(index, count - 1)];
  const go = (step) => setIndex((i) => (i + step + count) % count);

  return (
    <section
      className="espresso-card mt-1"
      aria-roledescription="carousel"
      aria-label="Church highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div key={active.id} className="hero-fade relative">
        <Image
          src={active.image_url || DEFAULT_IMAGE}
          alt=""
          fittingType="fill"
          className="absolute inset-0 h-full w-full opacity-[0.2]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(118deg,rgba(16,13,10,0.97),rgba(18,15,11,0.78)_52%,rgba(24,19,13,0.42))]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[7px] rounded-[13px] border border-[#ff6600]/15"
        />

        <div className="relative flex min-h-[286px] flex-col px-6 pb-5 pt-6 sm:px-7 sm:pb-6">
          <div className="flex items-start justify-between gap-4">
            <span className="inline-flex items-center gap-2.5 text-[9px] font-semibold uppercase tracking-[0.3em] text-[#ff8a3d]">
              <span className="h-px w-6 bg-[#ff6600]/70" aria-hidden="true" />
              {active.eyebrow}
            </span>
            <span className="font-serifd text-[10px] tracking-[0.26em] text-white/40">
              {String(index + 1).padStart(2, "0")}
              <span className="text-white/25"> / </span>
              {String(count).padStart(2, "0")}
            </span>
          </div>

          <h2 className="mt-5 max-w-[30ch] font-serifd text-[22px] font-light leading-[1.32] tracking-[-0.022em] text-[#f7f2e6] sm:text-[25px]">
            {active.title}
          </h2>

          {active.body ? (
            <p className="mt-3 max-w-[52ch] text-[12px] leading-[1.7] text-[#cfc7b8]">
              {active.body}
            </p>
          ) : null}

          {active.lines && active.lines.length ? (
            <ul className="mt-4 max-w-[54ch] space-y-2">
              {active.lines.map((line, i) => (
                <li
                  key={line.id}
                  className={`flex items-baseline gap-3 ${i ? "border-t border-white/10 pt-2" : ""}`}
                >
                  <span className="w-[76px] flex-none text-[9px] font-semibold uppercase tracking-[0.16em] text-[#ff8a3d]">
                    {line.label}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[12.5px] text-[#f2ecdf]">
                    {line.primary}
                  </span>
                  {line.secondary ? (
                    <span className="flex-none text-[10.5px] text-white/50">{line.secondary}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}

          <div className="mt-auto flex items-end justify-between gap-3 pt-6">
            <span className="min-w-0 flex-1 text-[9.5px] font-semibold uppercase leading-relaxed tracking-[0.22em] text-[#b9b0a1]">
              {active.meta}
            </span>
            <div className="flex flex-none items-center gap-2">
              {count > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => go(-1)}
                    aria-label="Previous slide"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-[#e8d5ac] transition-colors hover:border-[#ff6600]/60 hover:bg-[#ff6600]/15"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => go(1)}
                    aria-label="Next slide"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-[#e8d5ac] transition-colors hover:border-[#ff6600]/60 hover:bg-[#ff6600]/15"
                  >
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </>
              ) : null}
              {active.cta ? (
                <button
                  type="button"
                  onClick={active.cta.onClick}
                  aria-label={active.cta.ariaLabel || active.cta.label}
                  className="flex h-9 items-center gap-2 rounded-full border border-[#ff6600]/45 px-4 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[#e8d5ac] transition-colors hover:bg-[#ff6600]/15"
                >
                  {active.cta.label}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {count > 1 ? (
        <div className="relative flex items-center justify-center gap-1.5 pb-4">
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show ${slide.eyebrow}`}
              aria-current={i === index ? "true" : undefined}
              className="h-[5px] rounded-full transition-all duration-300"
              style={{
                width: i === index ? 24 : 9,
                background: i === index ? "#ff6600" : "rgba(255,255,255,0.26)",
              }}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
