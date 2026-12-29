import BrandLogo from './BrandLogo';

const SPINES = [
  { title: 'Clean Code', color: 'bg-terracotta', width: 'w-12', height: 'h-48' },
  { title: 'Algorithms', color: 'bg-[#D9A05B]', width: 'w-14', height: 'h-56' },
  { title: 'Literature', color: 'bg-pine-light', width: 'w-11', height: 'h-44' },
  { title: 'Design', color: 'bg-[#7A8F82]', width: 'w-12', height: 'h-52' },
  { title: 'Physics', color: 'bg-[#B97A56]', width: 'w-10', height: 'h-40' },
];

export default function BrandPanel({ heading, subtitle }) {
  return (
    <div className="relative hidden overflow-hidden bg-pine p-10 text-ivory lg:flex lg:flex-col lg:justify-between">
      {/* Subtle layered botanical shapes */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-pine-light/40" />
      <div className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-terracotta/20" />

      <div className="relative z-10">
        <BrandLogo inverted size="lg" />
      </div>

      <div className="relative z-10 my-auto py-8">
        <span className="inline-block rounded-full border border-ivory/20 bg-ivory/10 px-3.5 py-1 text-xs font-medium tracking-wide text-ivory/90">
          Community Book Exchange
        </span>
        <h1 className="mt-5 font-display text-4xl font-semibold leading-tight tracking-tight text-ivory">
          {heading}
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-ivory/75">
          {subtitle}
        </p>

        {/* Minimalist editorial bookshelf illustration */}
        <div className="mt-10 flex items-end gap-2.5 border-b-2 border-ivory/25 pb-2">
          {SPINES.map((book) => (
            <div
              key={book.title}
              className={`${book.color} ${book.width} ${book.height} relative flex items-center justify-center rounded-t-md shadow-md transition-transform duration-300 hover:-translate-y-1.5`}
            >
              <span className="absolute inset-x-1.5 top-3 h-0.5 rounded-full bg-ivory/35" />
              <span className="-rotate-90 whitespace-nowrap text-[11px] font-semibold tracking-widest text-ivory/90 uppercase">
                {book.title}
              </span>
              <span className="absolute inset-x-1.5 bottom-3 h-0.5 rounded-full bg-ivory/35" />
            </div>
          ))}
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between text-xs text-ivory/65">
        <span>Buy · Sell · Swap · Connect</span>
        <span>Built for readers & students</span>
      </div>
    </div>
  );
}
