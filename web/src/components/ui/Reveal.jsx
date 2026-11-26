import { useReveal } from "../../lib/hooks";

/** Fades a section up as it scrolls into view (off for reduced motion). */
export default function Reveal({ as: Tag = "div", className = "", children, delay = 0, ...rest }) {
  const ref = useReveal();
  return (
    <Tag
      ref={ref}
      className={`reveal ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      {...rest}
    >
      {children}
    </Tag>
  );
}
