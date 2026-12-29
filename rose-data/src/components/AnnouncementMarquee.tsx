"use client";

const DEFAULT_PHRASES = [
  "Instant delivery on most orders",
  "MTN, Telecel & AT 90-day bundles",
  "Pay easily with Paystack",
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
          <span className="font-sans text-xs font-medium tracking-wide text-[#2E1A22] dark:text-[#FDF2F6] whitespace-nowrap">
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
        .split(/[•|\n]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    : DEFAULT_PHRASES;

  const basePhrases = phrases.length > 0 ? phrases : DEFAULT_PHRASES;
  const repeatCount = Math.max(1, Math.ceil(6 / basePhrases.length));
  const activePhrases = Array.from({ length: repeatCount }, () => basePhrases).flat();

  return (
    <div
      role="region"
      aria-label="Service highlights"
      className="rose-marquee-wrapper relative flex h-8 w-full items-center overflow-hidden border-b border-[#F5DFA8] bg-gradient-to-r from-[#FFF6D1] via-[#FFECA8] to-[#FFF6D1] text-[#2E1A22] dark:border-[#78350F] dark:from-[#332710] dark:via-[#2A200D] dark:to-[#332710] dark:text-[#FDF2F6]"
    >
      <div className="rose-marquee-track">
        <MarqueeItems phrases={activePhrases} />
        <MarqueeItems phrases={activePhrases} hidden />
      </div>
    </div>
  );
}