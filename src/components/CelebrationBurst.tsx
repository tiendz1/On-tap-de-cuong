interface CelebrationBurstProps {
  triggerKey: number;
}

const PARTICLES = [
  { tx: '-54px', ty: '-48px', rot: '-42deg', color: '#0d7a65', size: 7 },
  { tx: '-24px', ty: '-66px', rot: '25deg', color: '#e07a22', size: 6 },
  { tx: '18px', ty: '-68px', rot: '-30deg', color: '#2fd1b0', size: 7 },
  { tx: '52px', ty: '-50px', rot: '50deg', color: '#f59e42', size: 6 },
  { tx: '-64px', ty: '-12px', rot: '-65deg', color: '#2fd1b0', size: 5 },
  { tx: '64px', ty: '-14px', rot: '60deg', color: '#0d7a65', size: 5 },
  { tx: '-38px', ty: '-30px', rot: '18deg', color: '#f59e42', size: 5 },
  { tx: '38px', ty: '-28px', rot: '-22deg', color: '#15804d', size: 6 },
];

export function CelebrationBurst({ triggerKey }: CelebrationBurstProps) {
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
          className="confetti-dot absolute left-0 top-0 rounded-sm"
          style={
            {
              width: `${p.size}px`,
              height: `${p.size}px`,
              backgroundColor: p.color,
              '--tx': p.tx,
              '--ty': p.ty,
              '--rot': p.rot,
            } as React.CSSProperties
          }
        />
      ))}
    </span>
  );
}
