import { useEffect, useRef, useState, useCallback } from 'react';

interface TutorialOverlayProps {
  highlightSelector?: string;
  highlightPadding?: number;
  highlightRadius?: number;
  children: React.ReactNode;
  onHighlightClick?: () => void;
}

export default function TutorialOverlay({
  highlightSelector,
  highlightPadding = 8,
  highlightRadius = 12,
  children,
  onHighlightClick,
}: TutorialOverlayProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const [highlightRect, setHighlightRect] = useState<DOMRect | null>(null);
  const [pulsePhase, setPulsePhase] = useState(0);

  const updateHighlight = useCallback(() => {
    if (!highlightSelector) {
      setHighlightRect(null);
      return;
    }
    const el = document.querySelector(highlightSelector);
    if (el) {
      setHighlightRect(el.getBoundingClientRect());
    } else {
      setHighlightRect(null);
    }
  }, [highlightSelector]);

  useEffect(() => {
    updateHighlight();

    const observer = new ResizeObserver(() => {
      updateHighlight();
    });

    observer.observe(document.body);
    window.addEventListener('scroll', updateHighlight);
    window.addEventListener('resize', updateHighlight);

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', updateHighlight);
      window.removeEventListener('resize', updateHighlight);
    };
  }, [highlightSelector, updateHighlight]);

  useEffect(() => {
    if (!highlightRect) return;
    const interval = setInterval(() => {
      setPulsePhase((p) => (p + 0.05) % (Math.PI * 2));
    }, 30);
    return () => clearInterval(interval);
  }, [highlightRect]);

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (highlightRect && onHighlightClick) {
      const { clientX, clientY } = e;
      const isInsideHighlight =
        clientX >= highlightRect.left - highlightPadding &&
        clientX <= highlightRect.right + highlightPadding &&
        clientY >= highlightRect.top - highlightPadding &&
        clientY <= highlightRect.bottom + highlightPadding;
      if (isInsideHighlight) {
        onHighlightClick();
      }
    }
  };

  const pulseGlow = Math.sin(pulsePhase) * 0.3 + 0.7;

  if (!highlightSelector || !highlightRect) {
    return (
      <div
        ref={overlayRef}
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
        onClick={handleOverlayClick}
      >
        <div className="relative z-10 h-full">{children}</div>
      </div>
    );
  }

  const pad = highlightPadding;
  const x = highlightRect.left - pad;
  const y = highlightRect.top - pad;
  const w = highlightRect.width + pad * 2;
  const h = highlightRect.height + pad * 2;

  const clipPath = `polygon(
    0 0, 100% 0, 100% 100%, 0 100%,
    0 0,
    ${x}px ${y}px,
    ${x}px ${y + h}px,
    ${x + w}px ${y + h}px,
    ${x + w}px ${y}px,
    ${x}px ${y}px
  )`;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 pointer-events-none"
      onClick={handleOverlayClick}
    >
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-[2px] transition-all duration-300 pointer-events-auto"
        style={{ clipPath }}
      />

      <div
        className="absolute pointer-events-none transition-all duration-300 ease-out"
        style={{
          left: x,
          top: y,
          width: w,
          height: h,
          borderRadius: highlightRadius,
          boxShadow: `
            0 0 0 2px rgba(212, 168, 75, ${0.4 + pulseGlow * 0.3}),
            0 0 24px rgba(212, 168, 75, ${0.2 + pulseGlow * 0.2}),
            inset 0 0 16px rgba(212, 168, 75, ${0.1 + pulseGlow * 0.1})
          `,
        }}
      >
        <svg
          className="absolute inset-0 w-full h-full"
          viewBox={`0 0 ${w} ${h}`}
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="corner-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#d4a84b" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#f5d033" stopOpacity="1" />
              <stop offset="100%" stopColor="#d4a84b" stopOpacity="0.8" />
            </linearGradient>
          </defs>
          <rect
            x="0"
            y="0"
            width={w}
            height={h}
            rx={highlightRadius}
            ry={highlightRadius}
            fill="none"
            stroke="url(#corner-gradient)"
            strokeWidth="2"
            strokeDasharray="8 4"
            style={{
              strokeDashoffset: pulsePhase * 10,
            }}
          />
        </svg>

        <div
          className="absolute -top-1.5 -left-1.5 w-5 h-5 border-t-2 border-l-2 rounded-tl-lg"
          style={{ borderColor: '#f5d033' }}
        />
        <div
          className="absolute -top-1.5 -right-1.5 w-5 h-5 border-t-2 border-r-2 rounded-tr-lg"
          style={{ borderColor: '#f5d033' }}
        />
        <div
          className="absolute -bottom-1.5 -left-1.5 w-5 h-5 border-b-2 border-l-2 rounded-bl-lg"
          style={{ borderColor: '#f5d033' }}
        />
        <div
          className="absolute -bottom-1.5 -right-1.5 w-5 h-5 border-b-2 border-r-2 rounded-br-lg"
          style={{ borderColor: '#f5d033' }}
        />
      </div>

      <div className="relative z-10 pointer-events-auto">{children}</div>
    </div>
  );
}
