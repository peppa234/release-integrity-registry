/** Isometric cube mark. Decorative unless a title is given. */
export default function CubeIcon({ className = "size-6", outline = false, title }) {
  const a11y = title ? { role: "img", "aria-label": title } : { "aria-hidden": true };
  if (outline) {
    return (
      <svg viewBox="0 0 48 48" fill="none" className={className} {...a11y}>
        <path
          d="M24 4 42 14v20L24 44 6 34V14L24 4Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M6 14l18 10 18-10M24 24v20"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" className={className} {...a11y}>
      <path d="M16 2.5 28 9.25 16 16 4 9.25 16 2.5Z" fill="#E4FF4D" />
      <path d="M4 9.25 16 16v13.5L4 22.75V9.25Z" fill="#D4FF00" />
      <path d="M28 9.25 16 16v13.5l12-6.75V9.25Z" fill="#9DBD00" />
    </svg>
  );
}
