export type CategoryRef = { id: string; name: string; slug: string };

export type ProjectSummary = {
  id: string;
  slug: string;
  title: string;
  description: string;
  thumbnail_path: string | null;
  tools: string[];
  project_date: string;
  is_featured: boolean;
  view_count: number;
  category: { name: string; slug: string } | null;
};

export type ProjectImage = {
  id: string;
  storage_path: string;
  alt_text: string | null;
  caption: string | null;
};

export type ProjectFull = ProjectSummary & {
  business_problem: string | null;
  objectives: string | null;
  dataset_description: string | null;
  analysis_process: string | null;
  key_findings: string | null;
  recommendations: string | null;
  github_url: string | null;
  images: ProjectImage[];
};