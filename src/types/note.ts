export const NOTE_FILE_TYPES = {
  pdf: "PDF",
  docx: "Word",
  xlsx: "Excel",
  csv: "CSV",
  sql: "SQL",
  ipynb: "Notebook",
} as const;

export type NoteFileType = keyof typeof NOTE_FILE_TYPES;

export type NoteSummary = {
  id: string;
  title: string;
  description: string;
  subject: string | null;
  file_name: string;
  file_type: NoteFileType;
  file_size_bytes: number | null;
  download_count: number;
  created_at: string;
  category: { name: string; slug: string } | null;
};