import { getPublicSkillGroups } from "@/lib/data/skills";
import LevelMeter from "./LevelMeter";

export default async function SkillGroups() {
  const groups = await getPublicSkillGroups();

  if (groups.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center">
        <p className="font-medium">Skills will appear here soon.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {groups.map((group, index) => (
        <section
          key={group.category}
          aria-labelledby={`skill-group-${index}`}
          className="rounded-2xl border border-border bg-surface p-6"
        >
          <h2 id={`skill-group-${index}`} className="text-xl font-semibold">
            {group.category}
          </h2>

          <ul className="mt-5 space-y-5">
            {group.skills.map((skill) => (
              <li key={skill.id}>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <p className="font-medium">{skill.name}</p>
                  <p className="flex items-center gap-3 text-sm text-muted">
                    <LevelMeter level={skill.proficiency} />
                    <span>{skill.proficiency}</span>
                  </p>
                </div>
                {skill.description && (
                  <p className="mt-1 text-sm text-muted">{skill.description}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}