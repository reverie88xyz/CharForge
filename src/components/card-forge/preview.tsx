import { review } from "@/lib/cards/health";
import { readMeta } from "@/lib/cards/types";
import { useForge } from "@/lib/cards/store";
import { panel } from "@/components/card-forge/ui";

export function Preview() {
  const card = useForge().active;
  const fields = card.fields;
  const issues = review(fields);
  const meta = readMeta(fields);
  const initials = fields.name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "CF";

  return (
    <aside className={`${panel} min-w-0`}>
      <p className="text-xs font-medium tracking-wide text-faint">CARD</p>
      <article className="mt-3 overflow-hidden rounded-lg border border-line bg-bg">
        <div className="relative aspect-[2/3] bg-subtle">
          {card.portrait ? (
            <img src={card.portrait} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center font-display text-6xl">{initials}</div>
          )}
        </div>
        <div className="flex flex-col gap-3 p-4">
          <h2 className="font-display text-3xl leading-tight tracking-tight">{fields.name || "Untitled"}</h2>
          {fields.tags.length ? <p className="text-xs text-muted">{fields.tags.slice(0, 4).join(" · ")}</p> : null}
          {meta.concept ? <p className="text-sm text-muted">{meta.concept}</p> : null}
          <p className="text-sm leading-normal whitespace-pre-wrap">
            {(fields.first_mes || "No opening yet.").slice(0, 420)}
            {fields.first_mes.length > 420 ? "…" : ""}
          </p>
        </div>
      </article>
      <ul className="mt-4 flex flex-col gap-2">
        {issues.map((issue) => (
          <li key={issue.text} className="flex gap-2 text-sm">
            <span
              className={`mt-1.5 size-1.5 shrink-0 rounded-full ${
                issue.level === "bad" ? "bg-danger" : issue.level === "warn" ? "bg-muted" : "bg-ok"
              }`}
            />
            <span className={issue.level === "ok" ? "text-muted" : "text-fg"}>{issue.text}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs leading-normal text-faint">
        PNG export embeds chara and ccv3 text chunks. Drop the file on SillyTavern. JSON is the same V2 card without the portrait.
      </p>
    </aside>
  );
}
