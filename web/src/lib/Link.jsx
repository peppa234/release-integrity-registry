import { href, navigate } from "./router";

/** <a> that navigates inside the app without reloading the page. */
export function Link({ to, onClick, ...rest }) {
  const external = to.startsWith("http");
  function handle(e) {
    onClick?.(e);
    if (
      external ||
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    )
      return;
    e.preventDefault();
    navigate(to);
  }
  return (
    <a
      href={href(to)}
      onClick={handle}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      {...rest}
    />
  );
}
