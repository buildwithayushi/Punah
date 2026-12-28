const PULSE_ITEMS = [
  { value: "16+", label: "IIT (BHU) Hostels", sub: "Limbdi • DG • Rajputana • GSMC" },
  { value: "1 Feed", label: "All Years Unified", sub: "1st Year to Ph.D Scholars" },
  { value: "24h / 48h", label: "Fair Hold Window", sub: "24h pending, 48h accepted" },
  { value: "₹0", label: "Zero Platform Cut", sub: "Direct inspection & payment" },
];

export function ArchitecturalPulseStrip() {
  return (
    <section className="border-b border-sandstone-light bg-ivory-pure">
      <div className="mx-auto grid max-w-[1440px] grid-cols-2 divide-y divide-x divide-sandstone-light/85 sm:grid-cols-4 sm:divide-y-0">
        {PULSE_ITEMS.map((stat) => (
          <div key={stat.label} className="px-5 py-9 text-center sm:px-6">
            <div className="font-editorial text-4xl sm:text-5xl font-medium tracking-[-0.02em] text-maroon-deep">
              {stat.value}
            </div>
            <div className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-brass-dark">
              {stat.label}
            </div>
            <div className="mt-1 text-[11px] text-charcoal-muted">{stat.sub}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
