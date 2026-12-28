"use client";

import { useEffect, useRef, useState } from "react";
import {
  Mail,
  MessageCircle,
  Phone,
  Search,
  X,
} from "lucide-react";

interface Position {
  x: number;
  y: number;
}

const STORAGE_KEY = "rose_support_fab_pos";
const BUTTON_SIZE = 44;
const MARGIN = 14;

function clampPosition(x: number, y: number): Position {
  if (typeof window === "undefined") return { x, y };
  const maxX = Math.max(MARGIN, window.innerWidth - BUTTON_SIZE - MARGIN);
  const maxY = Math.max(MARGIN, window.innerHeight - BUTTON_SIZE - MARGIN);
  return {
    x: Math.min(Math.max(MARGIN, x), maxX),
    y: Math.min(Math.max(MARGIN, y), maxY),
  };
}

export function FloatingSupportButton() {
  const [pos, setPos] = useState<Position | null>(null);
  const [open, setOpen] = useState(false);
  const [dragging, setDragging] = useState(false);

  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    const init = () => {
      let initial: Position = {
        x: window.innerWidth - BUTTON_SIZE - MARGIN,
        y: window.innerHeight - BUTTON_SIZE - 84,
      };
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<Position>;
          if (typeof parsed.x === "number" && typeof parsed.y === "number") {
            initial = { x: parsed.x, y: parsed.y };
          }
        }
      } catch {
        // Ignore storage errors
      }
      setPos(clampPosition(initial.x, initial.y));
    };

    init();
    const onResize = () => {
      setPos((prev) => (prev ? clampPosition(prev.x, prev.y) : prev));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  if (!pos) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      originX: pos.x,
      originY: pos.y,
      moved: false,
    };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    const dx = e.clientX - start.pointerX;
    const dy = e.clientY - start.pointerY;
    if (Math.hypot(dx, dy) > 6) {
      start.moved = true;
    }
    setPos(clampPosition(start.originX + dx, start.originY + dy));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (!start) return;
    if (start.moved) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(pos));
      } catch {
        // Ignore storage errors
      }
    } else {
      setOpen((prev) => !prev);
    }
  };

  const openLeft =
    typeof window !== "undefined" ? pos.x > window.innerWidth / 2 : true;
  const openAbove =
    typeof window !== "undefined" ? pos.y > window.innerHeight / 2 : true;

  return (
    <div
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
      }}
      className={`fixed left-0 top-0 z-40 ${
        dragging ? "transition-none" : "transition-transform duration-150"
      }`}
    >
      {/* Floating Support Menu */}
      {open && (
        <div
          role="dialog"
          aria-label="Rose Data Support"
          className={`absolute w-64 rounded-3xl border border-[var(--border-soft)] bg-[var(--surface-card)]/95 p-3.5 shadow-rose-sheet backdrop-blur-md sm:w-72 sm:p-4 ${
            openAbove ? "bottom-14" : "top-14"
          } ${openLeft ? "right-0" : "left-0"}`}
        >
          <div className="flex items-center justify-between border-b border-[var(--border-soft)] pb-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--rose-primary)]">
                Rose Data Support
              </p>
              <p className="text-xs font-medium text-[var(--rose-muted)] tabular-slashed">
                Daily, 07:00 – 23:00 GMT
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close support menu"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--bg-blush)] text-[var(--rose-muted)] focus-visible:outline-2 focus-visible:outline-[var(--rose-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3 space-y-2">
            <a
              href="https://wa.me/233537929263?text=Hello%20Rose%20Data%20Support"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 rounded-2xl bg-rose-cta-gradient px-3.5 py-2.5 text-xs font-semibold text-white shadow-rose-button whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>Chat on WhatsApp</span>
            </a>

            <a
              href="tel:+233537929263"
              className="flex items-center gap-2.5 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-blush)] px-3.5 py-2 text-xs font-semibold text-[var(--plum-text)] hover:bg-[var(--surface-tint)] tabular-slashed whitespace-nowrap"
            >
              <Phone className="h-3.5 w-3.5 shrink-0 text-[var(--rose-primary)]" />
              <span>Call 0537929263</span>
            </a>

            <a
              href="mailto:roseakyaao@gmail.com"
              className="flex items-center gap-2.5 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-blush)] px-3.5 py-2 text-xs font-semibold text-[var(--plum-text)] hover:bg-[var(--surface-tint)] whitespace-nowrap"
            >
              <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--rose-primary)]" />
              <span className="truncate">roseakyaao@gmail.com</span>
            </a>

            <a
              href="#tracker"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-card)] px-3.5 py-2 text-xs font-semibold text-[var(--rose-primary)] hover:bg-[var(--surface-tint)] whitespace-nowrap"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span>Track Live Order</span>
            </a>
          </div>
        </div>
      )}

      {/* Draggable Floating Button */}
      <button
        type="button"
        aria-label="Move or open Rose Data support"
        title="Drag to move • Tap for support"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ touchAction: "none" }}
        className={`flex h-10 w-10 cursor-grab items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rose-primary)] active:cursor-grabbing sm:h-11 sm:w-11 ${
          open
            ? "bg-rose-cta-gradient text-white opacity-100 shadow-rose-button"
            : "opacity-80 drop-shadow-[0_6px_14px_rgba(35,179,58,0.28)] hover:opacity-100"
        } ${
          dragging ? "scale-105 opacity-100" : "hover:scale-105"
        } transition-all duration-150`}
      >
        {open ? (
          <X className="h-4 w-4 sm:h-5 sm:w-5" />
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src="/whatsapp.svg"
            alt=""
            draggable={false}
            className="h-10 w-10 select-none sm:h-11 sm:w-11"
          />
        )}
      </button>
    </div>
  );
}
