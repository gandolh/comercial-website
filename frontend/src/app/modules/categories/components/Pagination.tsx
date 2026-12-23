interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages: (number | "...")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (currentPage > 3) pages.push("...");
    for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) pages.push(i);
    if (currentPage < totalPages - 2) pages.push("...");
    pages.push(totalPages);
  }

  return (
    <nav aria-label="Paginare" className="mt-10 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="flex h-12 w-12 items-center justify-center rounded-full border border-outline-variant text-on-surface-variant transition-colors hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="Pagina anterioară"
      >
        <span className="material-symbols-outlined" style={{ fontSize: "20px" }} aria-hidden="true">
          chevron_left
        </span>
      </button>

      {/* On a phone the numbers take a row of their own, above the two arrows. */}
      <div className="flex flex-wrap items-center justify-center gap-2 max-md:order-first max-md:basis-full max-md:gap-1">
        {pages.map((p, i) =>
          p === "..." ? (
            <span key={`ellipsis-${i}`} className="px-2 text-on-surface-variant" aria-hidden="true">
              ...
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-label={`Pagina ${p}`}
              aria-current={p === currentPage ? "page" : undefined}
              className={`h-12 w-12 rounded-full font-semibold transition-colors max-md:size-11 ${
                p === currentPage
                  ? "bg-primary-fixed text-on-primary-fixed ring-1 ring-primary ring-inset"
                  : "text-on-surface-variant hover:bg-surface-container"
              }`}
            >
              {p}
            </button>
          ),
        )}
      </div>

      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="flex h-12 w-12 items-center justify-center rounded-full border border-outline-variant text-on-surface-variant transition-colors hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-40"
        aria-label="Pagina următoare"
      >
        <span className="material-symbols-outlined" style={{ fontSize: "20px" }} aria-hidden="true">
          chevron_right
        </span>
      </button>
    </nav>
  );
}
