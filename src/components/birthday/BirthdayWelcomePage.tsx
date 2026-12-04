import { Sparkles } from "lucide-react";
import { useState } from "react";

import { welcomePageCopy } from "@/lib/birthday-content";

interface BirthdayWelcomePageProps {
  onStartStory: () => void;
  onHoverInteractive?: () => void;
}

export function BirthdayWelcomePage({
  onStartStory,
  onHoverInteractive,
}: BirthdayWelcomePageProps) {
  const [isLeaving, setIsLeaving] = useState(false);

  const handleBegin = () => {
    if (isLeaving) return;
    setIsLeaving(true);
    window.setTimeout(() => {
      onStartStory();
    }, 420);
  };

  return (
    <section
      className={`welcome-stage welcome-stage--3d${isLeaving ? " welcome-stage--leaving" : ""}`}
      aria-label="Birthday Surprise Start Page for Yuku"
    >
      <div className="welcome-stage__ambient" aria-hidden="true">
        <div className="welcome-stage__glow welcome-stage__glow--lavender" />
        <div className="welcome-stage__glow welcome-stage__glow--pink" />
        <div className="welcome-stage__glow welcome-stage__glow--gold" />
        <div className="welcome-stage__sparkles">
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} className={`welcome-sparkle welcome-sparkle--${(i % 6) + 1}`}>
              {i % 2 === 0 ? "♡" : "✦"}
            </span>
          ))}
        </div>
      </div>

      <div className="welcome-hero-hud">
        <div className="welcome-hero-header">
          <span className="welcome-kicker">
            <Sparkles size={13} />
            Happy Birthday, Yuku
          </span>

          <h1 className="welcome-title-3d">{welcomePageCopy.title}</h1>
          <p className="welcome-subtitle-3d">{welcomePageCopy.subtitle}</p>
        </div>

        <div className="welcome-hero-cta">
          <button
            type="button"
            className="welcome-start-btn"
            onMouseEnter={onHoverInteractive}
            onClick={handleBegin}
          >
            <span>{welcomePageCopy.ctaLabel}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
