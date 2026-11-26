import CubeIcon from "./CubeIcon";

/** Centred gate card for pages that need a wallet or a role. */
export default function AccessCard({ eyebrow, title, children, action }) {
  return (
    <section className="shell grid min-h-[62vh] place-items-center py-20">
      <div className="card-chamfer card-chamfer-lg anim-fade-up relative w-full max-w-lg overflow-hidden px-7 py-10 text-center sm:px-12 sm:py-14">
        <div
          className="pointer-events-none absolute -top-24 left-1/2 size-64 -translate-x-1/2 rounded-full bg-lime/10 blur-3xl"
          aria-hidden
        />
        <CubeIcon outline className="relative mx-auto size-14 text-lime" />
        <p className="eyebrow relative mt-6">{eyebrow}</p>
        <h1 className="display relative mt-4 text-[24px] leading-tight sm:text-[28px]">{title}</h1>
        <div className="relative mt-4 text-[16px] leading-relaxed text-fg-2">{children}</div>
        {action && <div className="relative mt-8 flex justify-center">{action}</div>}
      </div>
    </section>
  );
}
