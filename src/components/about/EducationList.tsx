import type { PublicEducation } from "@/lib/data/education";
import { formatMonthYear } from "@/lib/format-month";

function period(entry: PublicEducation): string | null {
  if (entry.start_date && entry.end_date) {
    return `${formatMonthYear(entry.start_date)} – ${formatMonthYear(entry.end_date)}`;
  }
  if (entry.start_date) return `${formatMonthYear(entry.start_date)} – Present`;
  if (entry.end_date) return formatMonthYear(entry.end_date);
  return null;
}

export default function EducationList({
  entries,
}: {
  entries: PublicEducation[];
}) {
  if (entries.length === 0) return null;

  return (
    <section className="mt-10" aria-labelledby="education-heading">
      <h2 id="education-heading" className="text-xl font-semibold">
        Education
      </h2>
      <ul className="mt-4 space-y-4">
        {entries.map((entry) => {
          const dates = period(entry);
          return (
            <li
              key={entry.id}
              className="rounded-xl border border-border bg-surface p-5"
            >
              <p className="font-medium">
                {entry.degree}
                {entry.field_of_study ? `, ${entry.field_of_study}` : ""}
              </p>
              <p className="mt-1 text-sm text-accent">{entry.institution}</p>
              {dates && <p className="mt-1 text-xs text-muted">{dates}</p>}
              {entry.description && (
                <p className="mt-3 whitespace-pre-line text-sm text-muted">
                  {entry.description}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}