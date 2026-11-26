export default function PageHeader({ eyebrow, title, lede, aside }) {
  return (
    <header className="anim-fade-up flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-3xl">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display display-lg mt-5">{title}</h1>
        {lede && <p className="lede mt-5 max-w-2xl">{lede}</p>}
      </div>
      {aside}
    </header>
  );
}
