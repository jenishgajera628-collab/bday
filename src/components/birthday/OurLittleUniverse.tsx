import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

import { RomanticStoryExperience } from "@/components/birthday/RomanticStoryExperience";
import {
  ENABLE_COUNTDOWN_LOCK,
  getBirthdayUnlockTimestamp,
  getCountdownParts,
} from "@/lib/birthday-content";

const decorativeHearts = ["heart-float--one", "heart-float--two", "heart-float--three"];

export function OurLittleUniverse() {
  const [now, setNow] = useState<number | null>(null);
  const [unlockTimestamp, setUnlockTimestamp] = useState<number | null>(null);

  useEffect(() => {
    if (!ENABLE_COUNTDOWN_LOCK) return;
    const target = getBirthdayUnlockTimestamp();
    setUnlockTimestamp(target);
    setNow(Date.now());

    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= target) {
        window.clearInterval(timer);
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, []);

  if (!ENABLE_COUNTDOWN_LOCK) {
    return (
      <main className="universe-shell">
        <RomanticStoryExperience />
      </main>
    );
  }

  if (now === null || unlockTimestamp === null) {
    return (
      <main className="universe-shell">
        <div className="ambient-stars" aria-hidden="true" />
        <section className="countdown-screen" aria-label="Birthday countdown">
          <div className="opening-screen__stars" aria-hidden="true">
            {Array.from({ length: 18 }, (_, index) => (
              <i key={index} className={`opening-star opening-star--${(index % 6) + 1}`} />
            ))}
          </div>
          <div className="countdown-content">
            <span className="opening-kicker">
              <Sparkles size={14} /> a little surprise is waiting
            </span>
            <h1 className="countdown-title">
              Counting Down to
              <br />
              <em>Your Special Day</em>
            </h1>
            <p className="countdown-subtitle">
              This birthday surprise opens at 12:00 AM on January 6, 2027.
            </p>
            <div className="countdown-grid" aria-live="polite">
              {["Days", "Hours", "Minutes", "Seconds"].map((label) => (
                <div className="countdown-unit" key={label}>
                  <span className="countdown-unit__value">--</span>
                  <span className="countdown-unit__label">{label}</span>
                </div>
              ))}
            </div>
          </div>
          <span className="opening-signature">waiting for midnight, 6 january 2027 ♡</span>
        </section>
      </main>
    );
  }

  const countdown = getCountdownParts(unlockTimestamp, now);
  if (countdown.totalMs > 0) {
    const units = [
      { label: "Days", value: String(countdown.days).padStart(2, "0") },
      { label: "Hours", value: String(countdown.hours).padStart(2, "0") },
      { label: "Minutes", value: String(countdown.minutes).padStart(2, "0") },
      { label: "Seconds", value: String(countdown.seconds).padStart(2, "0") },
    ];

    return (
      <main className="universe-shell">
        <div className="ambient-stars" aria-hidden="true" />
        <div className="floating-hearts" aria-hidden="true">
          {decorativeHearts.map((className) => (
            <span key={className} className={className}>
              ♡
            </span>
          ))}
        </div>
        <section className="countdown-screen" aria-label="Birthday countdown">
          <div className="opening-screen__stars" aria-hidden="true">
            {Array.from({ length: 18 }, (_, index) => (
              <i key={index} className={`opening-star opening-star--${(index % 6) + 1}`} />
            ))}
          </div>
          <div className="countdown-content">
            <span className="opening-kicker">
              <Sparkles size={14} /> a little surprise is waiting
            </span>
            <h1 className="countdown-title">
              Counting Down to
              <br />
              <em>Your Special Day</em>
            </h1>
            <p className="countdown-subtitle">
              This birthday surprise opens right when the clock strikes midnight on January 6, 2027.
            </p>
            <div
              className="countdown-grid"
              role="timer"
              aria-live="polite"
              aria-label="Time remaining until January 6, 2027"
            >
              {units.map((unit) => (
                <div className="countdown-unit" key={unit.label}>
                  <span className="countdown-unit__value">{unit.value}</span>
                  <span className="countdown-unit__label">{unit.label}</span>
                </div>
              ))}
            </div>
          </div>
          <span className="opening-signature">made with love, just for Yuku ♡</span>
        </section>
      </main>
    );
  }

  return (
    <main className="universe-shell">
      <RomanticStoryExperience />
    </main>
  );
}
