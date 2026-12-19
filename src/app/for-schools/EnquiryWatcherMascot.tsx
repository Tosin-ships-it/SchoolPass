'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

type MascotReaction = 'idle' | 'error' | 'resolved';

interface EnquiryWatcherContextValue {
  reportFormIssue: (hasIssue: boolean) => void;
}

const EnquiryWatcherContext = createContext<EnquiryWatcherContextValue>({
  reportFormIssue: () => {},
});

export function useEnquiryWatcherReaction() {
  return useContext(EnquiryWatcherContext);
}

interface EnquiryWatcherMascotProps {
  children: React.ReactNode;
}

export function EnquiryWatcherMascot({ children }: EnquiryWatcherMascotProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [look, setLook] = useState({ x: 0, y: 0, tilt: 0 });
  const [reaction, setReaction] = useState<MascotReaction>('idle');
  const hadIssueRef = useRef(false);
  const resolveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reportFormIssue = useCallback((hasIssue: boolean) => {
    if (hasIssue) {
      if (resolveTimerRef.current) {
        clearTimeout(resolveTimerRef.current);
        resolveTimerRef.current = null;
      }
      hadIssueRef.current = true;
      setReaction('error');
      return;
    }

    if (hadIssueRef.current) {
      hadIssueRef.current = false;
      setReaction('resolved');
      if (resolveTimerRef.current) {
        clearTimeout(resolveTimerRef.current);
      }
      resolveTimerRef.current = setTimeout(() => {
        setReaction('idle');
        resolveTimerRef.current = null;
      }, 2400);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (resolveTimerRef.current) {
        clearTimeout(resolveTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) return;

    const handleMouseMove = (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const headCenterX = rect.left + rect.width / 2;
      const headCenterY = rect.top + 48;

      const dx = e.clientX - headCenterX;
      const dy = e.clientY - headCenterY;
      const angle = Math.atan2(dy, dx);
      const distance = Math.min(Math.hypot(dx, dy) / 36, 1) * 4.5;
      const tilt = Math.max(-5, Math.min(5, dx / 90));

      setLook({
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
        tilt,
      });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: '100%',
        paddingTop: '94px',
      }}
    >
      <style>{`
        @keyframes sp-human-blink {
          0%, 92%, 100% {
            transform: scaleY(1);
          }
          96% {
            transform: scaleY(0.08);
          }
        }
        .sp-human-eye-lid {
          transform-box: fill-box;
          transform-origin: center;
          animation: sp-human-blink 4.6s ease-in-out infinite;
        }
        @keyframes sp-bubble-pop {
          0% {
            opacity: 0;
            transform: translateY(6px) scale(0.92);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .sp-mascot-bubble {
          animation: sp-bubble-pop 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .sp-human-eye-lid,
          .sp-mascot-bubble {
            animation: none !important;
          }
        }
      `}</style>

      {/* Character standing BEHIND the form card */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '0px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '220px',
          height: '120px',
          zIndex: 0,
          pointerEvents: 'none',
        }}
      >
        <svg viewBox="0 0 220 120" width="220" height="120" fill="none">
          {/* Shoulders & teal collared staff shirt */}
          <path
            d="M36 120c4-28 28-44 74-44s70 16 74 44H36z"
            fill="#087e8b"
          />
          <path
            d="M84 79l26 16 26-16"
            fill="#005b66"
          />
          <path
            d="M90 77l20 14 20-14"
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.85"
          />

          {/* Neck */}
          <rect x="97" y="64" width="26" height="22" rx="10" fill="#8d5524" />
          <path d="M97 72c6 4 20 4 26 0" fill="#6f3f18" opacity="0.35" />

          {/* Head + Face (subtly tilts toward cursor) */}
          <g
            transform={`rotate(${look.tilt.toFixed(2)} 110 52)`}
            style={{ transition: 'transform 0.12s ease-out' }}
          >
            {/* Ears */}
            <ellipse cx="72" cy="48" rx="6" ry="8.5" fill="#7c481d" />
            <ellipse cx="148" cy="48" rx="6" ry="8.5" fill="#7c481d" />

            {/* Hair */}
            <path
              d="M72 42c0-22 16-34 38-34s38 12 38 34c-4-10-16-15-38-15s-34 5-38 15z"
              fill="#1e293b"
            />
            <ellipse cx="110" cy="19" rx="34" ry="13" fill="#1e293b" />

            {/* Head */}
            <rect x="74" y="18" width="72" height="58" rx="30" fill="#8d5524" />

            {/* Hairline / fade */}
            <path
              d="M74 37c2-14 16-22 36-22s34 8 36 22c-6-8-18-11-36-11s-30 3-36 11z"
              fill="#1e293b"
            />

            {/* Expressive eyebrows */}
            <path
              d="M84 37c3-2.5 9-2.5 13 0"
              stroke="#1e293b"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M123 37c4-2.5 10-2.5 13 0"
              stroke="#1e293b"
              strokeWidth="2.4"
              strokeLinecap="round"
            />

            {/* Eyes (whites + iris + pupil + catchlight) */}
            <g className="sp-human-eye-lid">
              <ellipse cx="91" cy="46" rx="9" ry="7.5" fill="#ffffff" />
              <ellipse cx="129" cy="46" rx="9" ry="7.5" fill="#ffffff" />

              <g transform={`translate(${look.x.toFixed(2)}, ${look.y.toFixed(2)})`}>
                <circle cx="91" cy="46" r="4.8" fill="#3b2314" />
                <circle cx="91" cy="46" r="2.6" fill="#0f172a" />
                <circle cx="89.5" cy="44.2" r="1.3" fill="#ffffff" />

                <circle cx="129" cy="46" r="4.8" fill="#3b2314" />
                <circle cx="129" cy="46" r="2.6" fill="#0f172a" />
                <circle cx="127.5" cy="44.2" r="1.3" fill="#ffffff" />
              </g>
            </g>

            {/* Nose */}
            <path
              d="M110 46v8c0 1.8-2 2.8-3.5 2.4"
              stroke="#6f3f18"
              strokeWidth="2"
              strokeLinecap="round"
            />

            {/* Reactive mouth expression */}
            <path
              d={
                reaction === 'error'
                  ? 'M101 64c4-3 14-3 18 0'
                  : reaction === 'resolved'
                    ? 'M99 61c4.5 5 17.5 5 22 0'
                    : 'M100 62c3.5 3.5 16.5 3.5 20 0'
              }
              stroke="#4a2810"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </div>

      {/* Pop-up chat reaction bubble next to the character's head */}
      {reaction !== 'idle' && (
        <div
          key={reaction}
          role="status"
          aria-live="polite"
          className="sp-mascot-bubble"
          style={{
            position: 'absolute',
            top: '16px',
            left: 'min(calc(50% + 56px), calc(100% - 210px))',
            zIndex: 3,
            pointerEvents: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '8px 12px',
            borderRadius: '14px',
            borderBottomLeftRadius: '4px',
            fontSize: '12.5px',
            fontWeight: 600,
            lineHeight: 1.3,
            whiteSpace: 'nowrap',
            backgroundColor: reaction === 'error' ? '#fff5f5' : '#f0fdf9',
            border:
              reaction === 'error'
                ? '1.5px solid #f5c2c0'
                : '1.5px solid #99e6d8',
            color: reaction === 'error' ? '#b42318' : '#0f766e',
            boxShadow: '0 8px 20px rgba(15, 23, 42, 0.1)',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: '7px',
              height: '7px',
              borderRadius: '999px',
              flexShrink: 0,
              backgroundColor: reaction === 'error' ? '#d92d20' : '#0d9488',
            }}
          />
          <span>
            {reaction === 'error'
              ? "Hmm, that doesn't look quite right"
              : 'Great, looks good!'}
          </span>
        </div>
      )}

      {/* Form Card (sits in front of torso, behind gripping fingers) */}
      <EnquiryWatcherContext.Provider value={{ reportFormIssue }}>
        <div style={{ position: 'relative', zIndex: 1 }}>{children}</div>
      </EnquiryWatcherContext.Provider>

      {/* Hands gripping the TOP edge of the form card */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '83px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '240px',
          height: '28px',
          zIndex: 2,
          pointerEvents: 'none',
          display: 'flex',
          justifyContent: 'space-between',
          padding: '0 8px',
          boxSizing: 'border-box',
        }}
      >
        {/* Left hand */}
        <svg viewBox="0 0 46 28" width="46" height="28" fill="none">
          <rect x="4" y="6" width="10" height="16" rx="5" fill="#8d5524" stroke="#6f3f18" strokeWidth="1.2" />
          <rect x="13" y="4" width="10" height="18" rx="5" fill="#8d5524" stroke="#6f3f18" strokeWidth="1.2" />
          <rect x="22" y="5" width="10" height="17" rx="5" fill="#8d5524" stroke="#6f3f18" strokeWidth="1.2" />
          <rect x="31" y="8" width="9" height="14" rx="4.5" fill="#8d5524" stroke="#6f3f18" strokeWidth="1.2" />
        </svg>

        {/* Right hand */}
        <svg viewBox="0 0 46 28" width="46" height="28" fill="none">
          <rect x="6" y="8" width="9" height="14" rx="4.5" fill="#8d5524" stroke="#6f3f18" strokeWidth="1.2" />
          <rect x="14" y="5" width="10" height="17" rx="5" fill="#8d5524" stroke="#6f3f18" strokeWidth="1.2" />
          <rect x="23" y="4" width="10" height="18" rx="5" fill="#8d5524" stroke="#6f3f18" strokeWidth="1.2" />
          <rect x="32" y="6" width="10" height="16" rx="5" fill="#8d5524" stroke="#6f3f18" strokeWidth="1.2" />
        </svg>
      </div>
    </div>
  );
}
