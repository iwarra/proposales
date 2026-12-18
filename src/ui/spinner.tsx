/** A small spinning ring. Stays still for people who ask for reduced motion. */
export function Spinner({ size = 16, className = "" }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" width={size} height={size} className={`shrink-0 motion-safe:animate-spin ${className}`}>
      <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2" />
      <path d="M8 1.5a6.5 6.5 0 0 1 6.5 6.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
