export default function BrandLogo({ inverted = false, size = 'md' }) {
  const textSize = size === 'lg' ? 'text-2xl' : 'text-xl';
  const iconSize = size === 'lg' ? 'h-8 w-8' : 'h-7 w-7';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`flex ${iconSize} items-center justify-center rounded-lg ${
          inverted ? 'bg-ivory/15 text-ivory ring-1 ring-ivory/25' : 'bg-pine text-ivory'
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          <path d="M9 7h7" />
          <path d="M9 11h5" />
        </svg>
      </span>
      <span
        className={`font-display ${textSize} font-semibold tracking-tight ${
          inverted ? 'text-ivory' : 'text-espresso'
        }`}
      >
        Book<span className={inverted ? 'text-terracotta-soft' : 'text-terracotta'}>Bonds</span>
      </span>
    </span>
  );
}
