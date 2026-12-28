"use client";

const DEFAULT_PHRASES = [
  "Instant delivery on most orders",
  "MTN, Telecel & AT non-expiry bundles",
  "Pay easily with MoMo or Paystack",
  "Live RD tracking with every purchase",
  "Automated top-ups 24/7",
];

function MarqueeItems({
  phrases,
  hidden = false,
}: {
  phrases: string[];
  hidden?: boolean;
}) {
  return (
    <div
      aria-hidden={hidden}
      className="flex shrink-0 items-center gap-4 pr-4"
    >
      {phrases.map((phrase, idx) => (
        <span key={`${phrase}-${idx}`} className="inline-flex items-center gap-4">
          <span className="font-sans text-xs font-medium tracking-wide text-[#2E1A22] whitespace-nowrap">
            {phrase}
          </span>
          <span aria-hidden="true" className="text-xs font-semibold text-[#D64572]">
            &bull;
          </span>
        </span>
      ))}
    </div>
  );
}

export function AnnouncementMarquee({
  text,
  enabled = true,
}: {
  text?: string;
  enabled?: boolean;
}) {
  if (!enabled) return null;

  const phrases = text
    ? text
        .split("•")
        .map((s) => s.trim())
        .filter(Boolean)
    : DEFAULT_PHRASES;

  const activePhrases = phrases.length > 0 ? phrases : DEFAULT_PHRASES;

  return (
    <div
      role="region"
      aria-label="Service highlights"
      className="rose-marquee-wrapper relative flex h-8 w-full items-center overflow-hidden border-b border-[#F5DFA8] bg-gradient-to-r from-[#FFF6D1] via-[#FFECA8] to-[#FFF6D1] text-[#2E1A22]"
    >
      <div className="rose-marquee-track">
        <MarqueeItems phrases={activePhrases} />
        <MarqueeItems phrases={activePhrases} hidden />
      </div>
    </div>
  );
}