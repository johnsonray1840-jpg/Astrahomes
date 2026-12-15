import Link from 'next/link';

export default function NotFound() {
  return (
    <main
      id="main-content"
      className="min-h-dvh bg-obsidian text-offwhite flex flex-col justify-center items-center px-6 py-24 text-center"
    >
      <p className="eyebrow-label text-champagne mb-5">404 · PAGE NOT AVAILABLE</p>
      <h1 className="font-editorial text-5xl sm:text-7xl leading-none mb-6">
        This address could not <em className="italic">be located.</em>
      </h1>
      <p className="text-offwhite/70 max-w-md text-sm leading-relaxed mb-10">
        The property or page you requested may have been withdrawn, privately acquired, or moved.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/properties"
          className="inline-flex items-center justify-center gap-3 min-h-[48px] px-7 py-3.5 bg-offwhite text-charcoal text-xs font-semibold tracking-[0.16em] uppercase hover:bg-champagne hover:text-offwhite transition-colors"
        >
          Explore Collection <span aria-hidden="true">↗</span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-3 min-h-[48px] px-7 py-3.5 border border-offwhite/30 text-offwhite text-xs font-semibold tracking-[0.16em] uppercase hover:border-champagne transition-colors"
        >
          Return Home
        </Link>
      </div>
    </main>
  );
}
