interface CelebrationBurstProps {
  triggerKey: number;
  label?: string;
}

const PARTICLES = [
  { tx: '-64px', ty: '-52px', rot: '-48deg', color: 'var(--ok)', w: 7, h: 7, round: true },
  { tx: '-34px', ty: '-72px', rot: '28deg', color: 'var(--accent)', w: 8, h: 4, round: false },
  { tx: '-6px', ty: '-78px', rot: '-18deg', color: 'var(--warm)', w: 6, h: 6, round: true },
  { tx: '24px', ty: '-74px', rot: '40deg', color: 'var(--ok)', w: 8, h: 4, round: false },
  { tx: '58px', ty: '-56px', rot: '62deg', color: 'var(--accent)', w: 7, h: 7, round: true },
  { tx: '-76px', ty: '-16px', rot: '-72deg', color: 'var(--warm)', w: 7, h: 4, round: false },
  { tx: '76px', ty: '-18px', rot: '68deg', color: 'var(--ok)', w: 7, h: 4, round: false },
  { tx: '-56px', ty: '22px', rot: '-35deg', color: 'var(--accent)', w: 5, h: 5, round: true },
  { tx: '56px', ty: '20px', rot: '35deg', color: 'var(--warm)', w: 5, h: 5, round: true },
  { tx: '-22px', ty: '-44px', rot: '52deg', color: 'var(--ok)', w: 5, h: 5, round: false },
  { tx: '22px', ty: '-42px', rot: '-52deg', color: 'var(--accent)', w: 5, h: 5, round: false },
  { tx: '0px', ty: '-52px', rot: '45deg', color: 'var(--warm)', w: 6, h: 6, round: false },
];

export function CelebrationBurst({ triggerKey, label }: CelebrationBurstProps) {
  if (triggerKey <= 0) return null;

  return (
    <span
      key={triggerKey}
      className="pointer-events-none relative inline-block h-0 w-0 align-middle"
      aria-hidden="true"
    >
      {PARTICLES.map((p, idx) => (
        <span
          key={idx}
          className="confetti-dot absolute left-0 top-0"
          style={
            {
              width: `${p.w}px`,
              height: `${p.h}px`,
              borderRadius: p.round ? '9999px' : '2px',
              backgroundColor: p.color,
              '--tx': p.tx,
              '--ty': p.ty,
              '--rot': p.rot,
            } as React.CSSProperties
          }
        />
      ))}

      {label && (
        <span
          className="animate-float-score absolute left-0 top-0 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-extrabold tracking-tight tabular-nums shadow-sm"
          style={{
            backgroundColor: 'var(--ok)',
            color: '#ffffff',
          }}
        >
          {label}
        </span>
      )}
    </span>
  );
}
