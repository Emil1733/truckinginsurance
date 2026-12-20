/**
 * Typographic brand lockup for Truck Coverage Experts: the W1 route from the
 * logo round. Nothing drawn, pure Oswald, so there is nothing to look cheap.
 * "Truck Coverage" is a quiet letterspaced top line; "Experts" runs white and
 * ends in the orange lane-reflector period.
 */

export function BrandLockup() {
  return (
    <span className="leading-none">
      <span className="block text-[0.62rem] font-semibold uppercase tracking-[0.3em] text-slate-400 sm:text-[0.66rem]">
        Truck Coverage
      </span>
      <span className="mt-1.5 block font-display text-xl font-bold uppercase leading-none tracking-[0.05em] text-white sm:text-[1.35rem]">
        Experts
        <span className="text-safety-orange">.</span>
      </span>
    </span>
  );
}
