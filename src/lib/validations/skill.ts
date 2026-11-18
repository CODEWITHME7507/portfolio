// Shared by the skills screen (browser) and the save actions (server).

// Honest labels instead of made-up percentages.
export const SKILL_LEVELS = [
  "Learning",
  "Beginner",
  "Intermediate",
  "Advanced",
] as const;

export type SkillLevel = (typeof SKILL_LEVELS)[number];

export const SUGGESTED_SKILL_CATEGORIES = [
  "Excel",
  "SQL",
  "Power BI",
  "Python",
  "Statistics",
  "Data Analytics",
  "Data Visualization",
  "Communication",
] as const;

export const MAX_SKILLS = 200;
export const MAX_SKILL_CATEGORY_LENGTH = 60;
export const MAX_SKILL_NAME_LENGTH = 80;
export const MAX_SKILL_DESCRIPTION_LENGTH = 300;

export type SkillInput = {
  category: string;
  name: string;
  proficiency: string;
  description: string;
  isPublished: boolean;
};

export type SkillFieldErrors = Partial<
  Record<"category" | "name" | "proficiency" | "description", string>
>;

export type SkillSaveResult =
  | { ok: true }
  | { ok: false; error?: string; fieldErrors?: SkillFieldErrors };

export function isSkillLevel(value: string): value is SkillLevel {
  return (SKILL_LEVELS as readonly string[]).includes(value);
}

export type CleanedSkill =
  | {
      ok: true;
      data: {
        category: string;
        name: string;
        proficiency: SkillLevel;
        description: string | null;
        is_published: boolean;
      };
    }
  | { ok: false; fieldErrors: SkillFieldErrors };

// Trims and collapses repeated spaces. Anything that is not text becomes "".
function squash(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

export function cleanSkill(input: SkillInput): CleanedSkill {
  const category = squash(input?.category);
  const name = squash(input?.name);
  const proficiency = squash(input?.proficiency);
  const description =
    typeof input?.description === "string" ? input.description.trim() : "";

  const fieldErrors: SkillFieldErrors = {};

  if (!category) fieldErrors.category = "Enter a category.";
  else if (category.length > MAX_SKILL_CATEGORY_LENGTH) {
    fieldErrors.category = `Keep the category under ${MAX_SKILL_CATEGORY_LENGTH} characters.`;
  }

  if (!name) fieldErrors.name = "Enter a skill name.";
  else if (name.length > MAX_SKILL_NAME_LENGTH) {
    fieldErrors.name = `Keep the name under ${MAX_SKILL_NAME_LENGTH} characters.`;
  }

  if (!isSkillLevel(proficiency)) {
    fieldErrors.proficiency = "Choose a level.";
  }

  if (description.length > MAX_SKILL_DESCRIPTION_LENGTH) {
    fieldErrors.description = `Keep the description under ${MAX_SKILL_DESCRIPTION_LENGTH} characters.`;
  }

  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };

  return {
    ok: true,
    data: {
      category,
      name,
      proficiency: proficiency as SkillLevel,
      description: description === "" ? null : description,
      is_published: input?.isPublished === true,
    },
  };
}