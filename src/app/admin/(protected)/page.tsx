import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Admin overview",
  robots: { index: false, follow: false },
};

type CountResult = { count: number | null; error: unknown };

// null means the count could not be loaded (never shown as a fake 0).
function valueOf(result: CountResult): number | null {
  return result.error ? null : result.count;
}

function show(value: number | null): string {
  return value === null ? "—" : String(value);
}

function StatCard({
  title,
  value,
  detail,
}: {
  title: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <p className="text-sm text-muted">{title}</p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
      <p className="mt-1 text-sm text-muted">{detail}</p>
    </div>
  );
}

export default async function AdminOverviewPage() {
  const { supabase } = await requireAdmin();

  const head = { count: "exact", head: true } as const;

  const [
    projectsAll,
    projectsPublished,
    videosAll,
    videosPublished,
    notesAll,
    notesPublished,
    messagesAll,
    messagesNew,
  ] = await Promise.all([
    supabase.from("projects").select("id", head),
    supabase.from("projects").select("id", head).eq("is_published", true),
    supabase.from("videos").select("id", head),
    supabase.from("videos").select("id", head).eq("is_published", true),
    supabase.from("notes").select("id", head),
    supabase.from("notes").select("id", head).eq("is_published", true),
    supabase.from("contact_messages").select("id", head),
    supabase.from("contact_messages").select("id", head).eq("status", "new"),
  ]);

  const counts = {
    projects: valueOf(projectsAll),
    projectsPublished: valueOf(projectsPublished),
    videos: valueOf(videosAll),
    videosPublished: valueOf(videosPublished),
    notes: valueOf(notesAll),
    notesPublished: valueOf(notesPublished),
    messages: valueOf(messagesAll),
    messagesNew: valueOf(messagesNew),
  };

  function publishDetail(total: number | null, published: number | null) {
    if (total === null || published === null) return "Could not load";
    return `${published} published · ${total - published} draft`;
  }

  const anyFailed = Object.values(counts).some((value) => value === null);

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Overview</h1>
      <p className="mt-2 text-muted">
        A summary of everything on your website.
      </p>

      {anyFailed && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-border bg-surface-2 p-3 text-sm"
        >
          Some numbers could not be loaded. They show as “—”.
        </p>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Projects"
          value={show(counts.projects)}
          detail={publishDetail(counts.projects, counts.projectsPublished)}
        />
        <StatCard
          title="Videos"
          value={show(counts.videos)}
          detail={publishDetail(counts.videos, counts.videosPublished)}
        />
        <StatCard
          title="Notes"
          value={show(counts.notes)}
          detail={publishDetail(counts.notes, counts.notesPublished)}
        />
        <StatCard
          title="Messages"
          value={show(counts.messages)}
          detail={
            counts.messagesNew === null
              ? "Could not load"
              : `${counts.messagesNew} new`
          }
        />
      </div>

      <p className="mt-8 text-sm text-muted">
        Management sections appear in the sidebar as they are built.
      </p>
    </div>
  );
}