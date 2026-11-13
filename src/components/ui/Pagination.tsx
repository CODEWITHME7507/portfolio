import Link from "next/link";

type Props = {
  page: number;
  totalPages: number;
  basePath: string;
  params: Record<string, string>;
};

function buildHref(basePath: string, params: Record<string, string>, page: number) {
  const search = new URLSearchParams(params);
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `${basePath}?${query}` : basePath;
}

const itemClass =
  "inline-flex h-10 min-w-10 items-center justify-center rounded-full border border-border px-3 text-sm transition";

export default function Pagination({ page, totalPages, basePath, params }: Props) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {page > 1 && (
        <Link href={buildHref(basePath, params, page - 1)} className={`${itemClass} hover:border-accent`}>
          Previous
        </Link>
      )}

      {pages.map((number) => (
        <Link
          key={number}
          href={buildHref(basePath, params, number)}
          aria-current={number === page ? "page" : undefined}
          className={`${itemClass} ${
            number === page
              ? "border-brand bg-brand text-white"
              : "hover:border-accent"
          }`}
        >
          {number}
        </Link>
      ))}

      {page < totalPages && (
        <Link href={buildHref(basePath, params, page + 1)} className={`${itemClass} hover:border-accent`}>
          Next
        </Link>
      )}
    </nav>
  );
}