const SATELLITES = [
  [100, 35],
  [156.29, 132.5],
  [43.71, 132.5],
] as const;

/** Friend Focus glyph from public/icon.svg without its background disc; drawn in currentColor. */
export default function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox='20 12 160 160' className={className} aria-hidden='true' focusable='false'>
      {SATELLITES.map(([x, y]) => (
        <line
          key={`line-${x}`}
          x1='100'
          y1='100'
          x2={x}
          y2={y}
          stroke='currentColor'
          strokeWidth='10'
          strokeLinecap='round'
        />
      ))}
      <circle cx='100' cy='100' r='32' fill='currentColor' />
      {SATELLITES.map(([x, y]) => (
        <circle key={`dot-${x}`} cx={x} cy={y} r='20' fill='currentColor' />
      ))}
    </svg>
  );
}
