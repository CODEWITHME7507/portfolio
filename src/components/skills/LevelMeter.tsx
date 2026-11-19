import { SKILL_LEVELS, type SkillLevel } from "@/lib/validations/skill";

// A four-step meter. It is decoration only: the level is always also written
// out as text next to it, so nothing depends on seeing the bars.
export default function LevelMeter({ level }: { level: SkillLevel }) {
  const filled = SKILL_LEVELS.indexOf(level) + 1;

  return (
    <span aria-hidden="true" className="inline-flex items-center gap-1">
      {SKILL_LEVELS.map((step, index) => (
        <span
          key={step}
          className={`h-1.5 w-5 rounded-full ${
            index < filled ? "bg-accent" : "bg-surface-2"
          }`}
        />
      ))}
    </span>
  );
}