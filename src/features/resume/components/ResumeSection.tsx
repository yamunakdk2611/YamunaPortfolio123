import Reveal from '@/components/ui/Reveal';
import SectionHead from '@/components/ui/SectionHead';
import { section } from '@/features/site/config';
import type { TimelineEntry } from '@/features/portfolio/types';

function Timeline({ entries, label }: { entries: TimelineEntry[]; label: string }) {
  if (!entries.length) {
    return (
      <p className="my-[22px] text-[color:var(--muted)]">
        There is no {label.toLowerCase()} to display yet.
      </p>
    );
  }
  return (
    <ol className="m-0 list-none border-l border-[color:var(--line-strong)] py-0 pr-0 pl-6 [&>li]:relative [&>li]:py-[18px] [&>li]:before:absolute [&>li]:before:top-7 [&>li]:before:-left-[29px] [&>li]:before:size-[9px] [&>li]:before:rounded-full [&>li]:before:bg-gradient-to-br [&>li]:before:from-[color:var(--g1)] [&>li]:before:to-[color:var(--g2)] [&_.when]:text-[0.86rem] [&_.when]:text-[color:var(--muted)] [&_h4]:my-1 [&_h4]:font-[family-name:var(--display)] [&_h4]:text-[1.15rem] [&_h4]:leading-[1.25] [&_h4]:font-bold [&_.org]:text-[color:var(--g2)] [&_.org]:text-[0.95rem] [&_.org]:font-medium [&_p]:mt-2 [&_p]:text-[0.96rem] [&_p]:text-[color:var(--muted)]">
      {entries.map((entry) => (
        <li key={entry.id}>
          <div className="when">{entry.when}</div>
          <h4>{entry.title}</h4>
          <div className="org">{entry.org}</div>
          <p>{entry.note}</p>
        </li>
      ))}
    </ol>
  );
}

export default function ResumeSection({
  experience,
  education,
}: {
  experience: TimelineEntry[];
  education: TimelineEntry[];
}) {
  const sec = section('resume');
  return (
    <section className="pt-[clamp(3.5rem,7vw,6rem)]" id={sec.id}>
      <SectionHead sec={sec} />
      <Reveal className="grid grid-cols-1 gap-[18px] lg:grid-cols-2">
        <div className="rounded-[28px] border border-[color:var(--line)] bg-[color:var(--card)] p-[clamp(1.4rem,3vw,2.2rem)]">
          <h3 className="mb-1.5 font-[family-name:var(--display)] text-2xl font-bold">
            Experience
          </h3>
          <Timeline entries={experience} label="Experience" />
        </div>
        <div className="rounded-[28px] border border-[color:var(--line)] bg-[color:var(--card)] p-[clamp(1.4rem,3vw,2.2rem)]">
          <h3 className="mb-1.5 font-[family-name:var(--display)] text-2xl font-bold">
            Education
          </h3>
          <Timeline entries={education} label="Education" />
        </div>
      </Reveal>
    </section>
  );
}
