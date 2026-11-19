import type { Metadata } from "next";
import LevelMeter from "@/components/skills/LevelMeter";
import SkillGroups from "@/components/skills/SkillGroups";
import type { SkillLevel } from "@/lib/validations/skill";

export const metadata: Metadata = {
  title: "Skills",
  description:
    "Technical skills in Excel, SQL, Power BI, Python, statistics, data analytics and data visualization, with honest skill levels.",
};

const LEGEND: { level: SkillLevel; meaning: string }[] = [
  { level: "Learning", meaning: "Still studying it" },
  { level: "Beginner", meaning: "Comfortable with the basics" },
  { level: "Intermediate", meaning: "Use it regularly in projects" },
  { level: "Advanced", meaning: "Confident with complex work" },
];

export default function SkillsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Skills</h1>
      <p className="mt-3 max-w-2xl text-muted">
        The tools and methods I work with. Each skill has an honest level, not a
        made-up score.
      </p>

      <ul
        aria-label="What the levels mean"
        className="mt-6 grid gap-3 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-2 lg:grid-cols-4"
      >
        {LEGEND.map((item) => (
          <li key={item.level}>
            <p className="flex items-center gap-3 text-sm font-semibold">
              <LevelMeter level={item.level} />
              {item.level}
            </p>
            <p className="mt-1 text-xs text-muted">{item.meaning}</p>
          </li>
        ))}
      </ul>

      <div className="mt-8">
        <SkillGroups />
      </div>
    </div>
  );
}