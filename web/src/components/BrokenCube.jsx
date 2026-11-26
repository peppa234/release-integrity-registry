/** A shattered glass cube for the 404 page. */
export default function BrokenCube({ className = "" }) {
  return (
    <svg
      viewBox="0 0 240 240"
      fill="none"
      className={className}
      role="img"
      aria-label="A broken glass cube"
    >
      <defs>
        <linearGradient id="bc-face-l" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#D4FF00" stopOpacity="0.22" />
          <stop offset="1" stopColor="#D4FF00" stopOpacity="0.03" />
        </linearGradient>
        <linearGradient id="bc-face-r" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.02" />
        </linearGradient>
        <filter id="bc-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {/* left shard */}
      <g transform="translate(-10 6) rotate(-6 80 140)">
        <path d="M110 40 40 80v80l70 40 14-48-20-30 18-34L110 40Z" fill="url(#bc-face-l)" />
        <path
          d="M110 40 40 80v80l70 40"
          stroke="#D4FF00"
          strokeWidth="1.5"
          filter="url(#bc-glow)"
        />
        <path d="M40 80l70 40" stroke="#D4FF00" strokeOpacity="0.5" strokeWidth="1.2" />
        <path
          d="M110 40l12 38-18 34 20 30-14 48"
          stroke="#F5F7FA"
          strokeOpacity="0.5"
          strokeWidth="1"
        />
      </g>
      {/* right shard */}
      <g transform="translate(18 -4) rotate(7 170 120)">
        <path d="M130 40l70 40v80l-70 40 10-50-20-30 18-34-8-46Z" fill="url(#bc-face-r)" />
        <path
          d="M130 40l70 40v80l-70 40"
          stroke="#D4FF00"
          strokeWidth="1.5"
          filter="url(#bc-glow)"
        />
        <path d="M200 80l-70 40" stroke="#D4FF00" strokeOpacity="0.5" strokeWidth="1.2" />
        <path
          d="M130 40l8 46-18 34 20 30-10 50"
          stroke="#F5F7FA"
          strokeOpacity="0.5"
          strokeWidth="1"
        />
      </g>
      {/* debris */}
      <path d="M118 214l10-6 6 10-12 4-4-8Z" fill="#D4FF00" fillOpacity="0.5" />
      <path d="M96 222l6-2 2 6-6 1-2-5Z" fill="#F5F7FA" fillOpacity="0.4" />
      <path d="M146 226l7-3 3 6-7 2-3-5Z" fill="#D4FF00" fillOpacity="0.35" />
    </svg>
  );
}
