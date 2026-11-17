import type { Metadata } from "next";
import CategoriesManager from "@/components/admin/categories/CategoriesManager";
import { requireAdmin } from "@/lib/auth";
import { getAdminCategories } from "@/lib/data/admin-categories";

export const metadata: Metadata = {
  title: "Categories (admin)",
  robots: { index: false, follow: false },
};

export default async function AdminCategoriesPage() {
  const { supabase } = await requireAdmin();

  const [projectCategories, videoCategories, noteCategories] = await Promise.all([
    getAdminCategories(supabase, "project"),
    getAdminCategories(supabase, "video"),
    getAdminCategories(supabase, "note"),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Categories
      </h1>
      <p className="mt-2 text-muted">
        Add, rename, reorder and delete the categories used by projects, videos
        and notes.
      </p>

      <div className="mt-6 space-y-6">
        <CategoriesManager kind="project" categories={projectCategories} />
        <CategoriesManager kind="video" categories={videoCategories} />
        <CategoriesManager kind="note" categories={noteCategories} />
      </div>
    </div>
  );
}