const stack = ["Solidity", "Hardhat", "OpenZeppelin", "ethers.js", "MetaMask"];

export default function TrustStrip() {
  return (
    <section aria-label="Built with" className="border-b border-line">
      <div className="shell flex flex-col gap-5 py-8 md:flex-row md:items-center md:gap-10">
        <p className="label shrink-0 !text-fg-2">Built with</p>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:flex md:flex-1 md:flex-wrap md:justify-between">
          {stack.map((s) => (
            <li
              key={s}
              className="card-chamfer flex h-14 items-center justify-center px-6 text-[16px] font-medium tracking-[0.02em] text-fg-2 [--cut:10px] [--fill:transparent] [--sheen:transparent] max-sm:last:col-span-2 md:min-w-[150px] md:flex-1"
            >
              {s}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
