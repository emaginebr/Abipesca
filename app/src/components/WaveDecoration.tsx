interface WaveDecorationProps {
  position?: 'top' | 'bottom';
  height?: number;
  opacity?: number;
  /** Lighter strokes for dark (green) backgrounds */
  dark?: boolean;
  className?: string;
}

/** Wave lines of the brand (prototype `WaveDecoration`). Purely decorative. */
export const WaveDecoration = ({
  position = 'top',
  height = 60,
  opacity = 0.7,
  dark = false,
  className = '',
}: WaveDecorationProps) => {
  const c1 = dark ? '#66CDAA' : '#009E7F';
  const c2 = dark ? '#33B196' : '#66CDAA';
  const c3 = '#FFC72C';
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="100%"
      height={height}
      viewBox="0 0 400 80"
      preserveAspectRatio="none"
      className={`pointer-events-none block ${className}`}
      style={{ transform: position === 'bottom' ? 'scaleY(-1)' : undefined, opacity }}
    >
      <path d="M0,40 C60,10 120,70 200,40 S340,10 400,35" stroke={c1} strokeWidth="1.5" fill="none" opacity="0.6" />
      <path d="M0,52 C80,22 160,82 240,52 S360,30 400,50" stroke={c2} strokeWidth="1.2" fill="none" opacity="0.7" />
      <path d="M0,64 C70,40 150,90 230,62 S350,46 400,64" stroke={c3} strokeWidth="1.4" fill="none" opacity="0.55" />
      <path d="M0,74 C90,56 170,92 260,72 S370,62 400,76" stroke={c2} strokeWidth="1" fill="none" opacity="0.4" />
    </svg>
  );
};

export default WaveDecoration;
