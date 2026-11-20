import { Plus, Trash2 } from "lucide-react";
import type { ReactNode } from "react";

import type { Beat, BeatKind, Character, FilmRequest, Scene, Screenplay } from "@/lib/film";
import { cn } from "@/lib/utils";

type Props = {
  screenplay: Screenplay;
  input: FilmRequest;
  editing: boolean;
  onChange: (next: Screenplay) => void;
};

function Editable({
  value,
  editing,
  onChange,
  className,
  placeholder,
  label,
  multiline = true,
}: {
  value: string;
  editing: boolean;
  onChange: (v: string) => void;
  className?: string;
  placeholder?: string;
  label: string;
  multiline?: boolean;
}) {
  if (!editing) {
    return <div className={cn("whitespace-pre-line", className)}>{value || placeholder}</div>;
  }
  return (
    <textarea
      aria-label={label}
      value={value}
      placeholder={placeholder}
      rows={1}
      onChange={(e) => onChange(multiline ? e.target.value : e.target.value.replace(/\n/g, " "))}
      className={cn("paper-field block", className)}
    />
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="mb-3 mt-10 border-b border-paper-line pb-1 font-script text-sm font-bold uppercase tracking-[0.2em] text-paper-muted">
      {children}
    </h3>
  );
}

function IconAction({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="inline-flex size-7 shrink-0 items-center justify-center rounded text-paper-muted transition-colors hover:bg-paper-line/60 hover:text-destructive [&_svg]:size-4"
    >
      {children}
    </button>
  );
}

function AddButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded border border-dashed border-paper-muted/60 px-3 py-1.5 font-sans text-xs font-semibold uppercase tracking-wider text-paper-muted transition-colors hover:border-primary hover:text-paper-foreground [&_svg]:size-3.5"
    >
      <Plus /> {children}
    </button>
  );
}

const KIND_LABEL: Record<BeatKind, string> = { action: "Action", dialogue: "Dialogue", camera: "Camera" };

function BeatView({ beat }: { beat: Beat }) {
  if (beat.kind === "dialogue") {
    return (
      <div className="mx-auto max-w-md">
        <p className="text-center uppercase">{beat.character}</p>
        {beat.parenthetical?.trim() && (
          <p className="text-center italic text-paper-muted">
            ({beat.parenthetical.trim().replace(/^\(|\)$/g, "")})
          </p>
        )}
        <p className="whitespace-pre-line text-center sm:text-left">{beat.text}</p>
      </div>
    );
  }
  if (beat.kind === "camera") {
    return <p className="font-bold uppercase tracking-wide text-paper-muted">{beat.text}</p>;
  }
  return <p className="whitespace-pre-line">{beat.text}</p>;
}

function BeatEditor({
  beat,
  label,
  onChange,
  onRemove,
}: {
  beat: Beat;
  label: string;
  onChange: (patch: Partial<Beat>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="rounded border border-paper-line/80 p-2">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <select
          aria-label={`${label} type`}
          value={beat.kind}
          onChange={(e) => onChange({ kind: e.target.value as BeatKind })}
          className="paper-field w-auto font-sans text-xs font-semibold uppercase tracking-wider"
        >
          {(Object.keys(KIND_LABEL) as BeatKind[]).map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k]}
            </option>
          ))}
        </select>
        <IconAction label={`Remove ${label}`} onClick={onRemove}>
          <Trash2 />
        </IconAction>
      </div>
      {beat.kind === "dialogue" && (
        <div className="mb-1.5 grid gap-1.5 sm:grid-cols-2">
          <Editable
            label={`${label} character`}
            value={beat.character ?? ""}
            editing
            multiline={false}
            onChange={(v) => onChange({ character: v })}
            className="uppercase"
            placeholder="CHARACTER"
          />
          <Editable
            label={`${label} direction`}
            value={beat.parenthetical ?? ""}
            editing
            multiline={false}
            onChange={(v) => onChange({ parenthetical: v.trim() ? v : null })}
            className="italic"
            placeholder="(acting cue — optional)"
          />
        </div>
      )}
      <Editable
        label={`${label} text`}
        value={beat.text}
        editing
        onChange={(v) => onChange({ text: v })}
        className={cn(beat.kind === "camera" && "font-bold uppercase")}
        placeholder={beat.kind === "dialogue" ? "Dialogue" : beat.kind === "camera" ? "CLOSE-UP ON…" : "What happens"}
      />
    </div>
  );
}

export function ScreenplayDocument({ screenplay: sp, input, editing, onChange }: Props) {
  const set = <K extends keyof Screenplay>(key: K, value: Screenplay[K]) => onChange({ ...sp, [key]: value });

  const setCharacter = (i: number, patch: Partial<Character>) =>
    set("characters", sp.characters.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  const setScene = (i: number, patch: Partial<Scene>) =>
    set("scenes", sp.scenes.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  const setBeat = (si: number, bi: number, patch: Partial<Beat>) =>
    setScene(si, { beats: (sp.scenes[si]?.beats ?? []).map((b, j) => (j === bi ? { ...b, ...patch } : b)) });

  const addBeat = (si: number, kind: BeatKind) =>
    setScene(si, {
      beats: [
        ...(sp.scenes[si]?.beats ?? []),
        { kind, character: kind === "dialogue" ? (sp.characters[0]?.name ?? "") : null, parenthetical: null, text: "" },
      ],
    });

  return (
    <article className="paper-page mx-auto w-full max-w-[52rem] rounded-sm px-6 py-12 font-script text-[15px] leading-relaxed sm:px-14 sm:py-16 md:text-base">
      <header className="text-center">
        <Editable
          label="Film title"
          value={sp.title}
          editing={editing}
          multiline={false}
          onChange={(v) => set("title", v)}
          className="font-script text-3xl font-bold uppercase leading-tight tracking-wide sm:text-4xl"
          placeholder="Untitled film"
        />
        <p className="mt-5 font-sans text-xs font-semibold uppercase tracking-[0.25em] text-paper-muted">
          {input.genre} · {input.mood} · {input.duration} min · {input.language}
        </p>
      </header>

      <SectionTitle>Logline</SectionTitle>
      <Editable
        label="Logline"
        value={sp.logline}
        editing={editing}
        onChange={(v) => set("logline", v)}
        className="italic"
        placeholder="One-sentence logline"
      />

      <SectionTitle>Synopsis</SectionTitle>
      <Editable label="Synopsis" value={sp.synopsis} editing={editing} onChange={(v) => set("synopsis", v)} />

      <SectionTitle>Characters</SectionTitle>
      <ul className="space-y-4">
        {sp.characters.map((c, i) => (
          <li key={i} className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <div className={cn("flex flex-wrap items-baseline gap-x-2", editing && "flex-col gap-1.5 sm:flex-row")}>
                <Editable
                  label={`Character ${i + 1} name`}
                  value={c.name}
                  editing={editing}
                  multiline={false}
                  onChange={(v) => setCharacter(i, { name: v })}
                  className={cn("font-bold uppercase", editing && "sm:max-w-[14rem]")}
                  placeholder="Name"
                />
                {!editing && <span className="text-paper-muted">—</span>}
                <Editable
                  label={`Character ${i + 1} role`}
                  value={c.role}
                  editing={editing}
                  multiline={false}
                  onChange={(v) => setCharacter(i, { role: v })}
                  className={cn("italic text-paper-muted", !editing && "inline")}
                  placeholder="Role"
                />
              </div>
              <Editable
                label={`Character ${i + 1} description`}
                value={c.description}
                editing={editing}
                onChange={(v) => setCharacter(i, { description: v })}
                className="mt-1 pl-0 sm:pl-5"
                placeholder="Description"
              />
            </div>
            {editing && (
              <IconAction
                label={`Remove ${c.name || "character"}`}
                onClick={() => set("characters", sp.characters.filter((_, j) => j !== i))}
              >
                <Trash2 />
              </IconAction>
            )}
          </li>
        ))}
      </ul>
      {editing && (
        <div className="mt-3">
          <AddButton onClick={() => set("characters", [...sp.characters, { name: "", role: "", description: "" }])}>
            Add character
          </AddButton>
        </div>
      )}

      <p className="mt-12 font-bold">FADE IN:</p>

      {sp.scenes.map((scene, si) => (
        <section key={si} className="mt-8" aria-label={`Scene ${si + 1}`}>
          <div className="flex items-start gap-2">
            <span className="pt-0.5 font-bold">{si + 1}.</span>
            {editing ? (
              <div className="grid flex-1 gap-1.5 sm:grid-cols-[1fr_12rem]">
                <Editable
                  label={`Scene ${si + 1} location`}
                  value={scene.location}
                  editing
                  multiline={false}
                  onChange={(v) => setScene(si, { location: v })}
                  className="font-bold uppercase"
                  placeholder="INT. LOCATION"
                />
                <Editable
                  label={`Scene ${si + 1} time`}
                  value={scene.time}
                  editing
                  multiline={false}
                  onChange={(v) => setScene(si, { time: v })}
                  className="font-bold uppercase"
                  placeholder="DAY"
                />
              </div>
            ) : (
              <p className="flex-1 font-bold uppercase">
                {scene.location}
                {scene.time.trim() && ` - ${scene.time}`}
              </p>
            )}
            {editing && (
              <IconAction label={`Remove scene ${si + 1}`} onClick={() => set("scenes", sp.scenes.filter((_, j) => j !== si))}>
                <Trash2 />
              </IconAction>
            )}
          </div>
          <Editable
            label={`Scene ${si + 1} visual description`}
            value={scene.visual}
            editing={editing}
            onChange={(v) => setScene(si, { visual: v })}
            className="mt-3"
            placeholder="What the audience sees and hears"
          />

          <div className="mt-4 space-y-4">
            {scene.beats.map((beat, bi) =>
              editing ? (
                <BeatEditor
                  key={bi}
                  beat={beat}
                  label={`scene ${si + 1} beat ${bi + 1}`}
                  onChange={(patch) => setBeat(si, bi, patch)}
                  onRemove={() => setScene(si, { beats: scene.beats.filter((_, j) => j !== bi) })}
                />
              ) : (
                <BeatView key={bi} beat={beat} />
              ),
            )}
          </div>
          {editing && (
            <div className="mt-3 flex flex-wrap gap-2">
              <AddButton onClick={() => addBeat(si, "action")}>Action</AddButton>
              <AddButton onClick={() => addBeat(si, "dialogue")}>Dialogue</AddButton>
              <AddButton onClick={() => addBeat(si, "camera")}>Camera</AddButton>
            </div>
          )}
          <Editable
            label={`Scene ${si + 1} transition`}
            value={scene.transition}
            editing={editing}
            multiline={false}
            onChange={(v) => setScene(si, { transition: v })}
            className={cn("mt-4 text-right font-bold uppercase", editing && "ml-auto max-w-[14rem]")}
            placeholder="CUT TO:"
          />
        </section>
      ))}
      {editing && (
        <div className="mt-6">
          <AddButton
            onClick={() =>
              set("scenes", [...sp.scenes, { location: "", time: "", visual: "", beats: [], transition: "CUT TO:" }])
            }
          >
            Add scene
          </AddButton>
        </div>
      )}

      <SectionTitle>Ending</SectionTitle>
      <Editable label="Ending" value={sp.ending} editing={editing} onChange={(v) => set("ending", v)} />
      <p className="mt-10 text-center font-bold tracking-[0.3em]">THE END</p>
    </article>
  );
}
