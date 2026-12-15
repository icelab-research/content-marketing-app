import { useState, type ReactNode } from "react";
import { PEOPLE, searchCode, showOwnerCode, templateCode, uploadCode, type Person } from "../lib/tutorial";
import { CopyButton } from "./CopyButton";
import { Thumb } from "./SendCard";
import { cardStyles, quietButtonStyles } from "./styles";

/** starts on whoever is signed in. */
export function Tutorial({ signedInAs, pictures }: { signedInAs?: string; pictures: Record<string, string> }) {
  const [person, setPerson] = useState(PEOPLE.find(({ id }) => id === signedInAs) ?? PEOPLE[0]);
  if (!person) return null;

  return (
    <section className="px-gutter" aria-labelledby="tutorial-title">
      <h2 id="tutorial-title" className="max-w-[22ch]">
        Example: Build a content marketing app with us step by step
      </h2>
      <p className="mt-4 text-muted">How this app keeps each user's videos apart, from upload to search.</p>

      <fieldset className="mb-8 mt-8 flex flex-wrap items-center gap-2">
        <legend className="mb-3 font-semibold">Who's asking?</legend>
        {PEOPLE.map((item) => (
          <label
            key={item.id}
            className="flex min-h-11 cursor-pointer items-center rounded-full border-2 border-ink bg-surface px-5 font-semibold transition-colors duration-150 hover:bg-canvas-deep has-checked:bg-mint has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-violet"
          >
            <input
              type="radio"
              name="person"
              value={item.id}
              checked={item.id === person.id}
              onChange={() => setPerson(item)}
              className="sr-only"
            />
            {item.name}
          </label>
        ))}
      </fieldset>

      <ol className="grid grid-cols-1 gap-5">
        <Step n={1} title="Give every user a folder" code={uploadCode(person)} person={person}>
          <p>Save each video under its owner's folder in your own bucket. That's the only thing your app has to get right.</p>
          <p>The videos stay in your bucket. Ice Lab reads them and keeps no copy.</p>
        </Step>

        <Step n={2} title="Turn folders into tags" code={templateCode(person)} person={person}>
          <p>
            If your account has path templates, turn on <b>auto sync</b> in the Console and use the template shown here.
            Ice Lab finds new videos and tags each one with the folder it's in.
          </p>
          <p>
            Without path templates, call <b>ingest</b> with the tag and metadata shown here. Wait for indexing to finish
            before you search.
          </p>
        </Step>

        <Step n={3} title="Search only their videos" code={searchCode(person)} person={person}>
          <p>The ownership tag narrows the search to {person.name}'s videos. The next step checks who owns each match.</p>
          <ul className="grid grid-cols-1 gap-3 pt-2 text-ink">
            {PEOPLE.map((item) => {
              const visible = item.id === person.id;
              return (
                <li key={item.id} className="flex items-center gap-4">
                  <span className={`transition-opacity duration-150 ${visible ? "" : "opacity-30"}`}>
                    <Thumb src={pictures[item.id] ?? ""} />
                  </span>
                  <span className={visible ? "font-semibold" : "text-muted"}>
                    {item.name}'s video
                    <span className="block text-[16px] font-normal">
                      {visible ? `${person.name} can find it` : `Hidden from ${person.name}`}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </Step>

        <Step n={4} title="Show whose video it is" code={showOwnerCode(person)} person={person}>
          <p>Look up each result to get back the folder and file name Ice Lab saved in step 2.</p>
          <p>This app checks the owner before showing a result, cutting a clip, or writing a caption.</p>
        </Step>
      </ol>
    </section>
  );
}

type StepProps = { n: number; title: string; code: string; person: Person; children: ReactNode };

function Step({ n, title, code, person, children }: StepProps) {
  return (
    <li className={`${cardStyles} grid grid-cols-1 gap-6 p-[clamp(20px,3vw,32px)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-10`}>
      <div>
        <h3 className="mb-4 flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-ink bg-blush text-[18px]">
            {n}
          </span>
          {title}
        </h3>
        <div className="grid gap-3 text-muted [&_b]:text-ink">{children}</div>
      </div>
      <div className="flex flex-col items-start gap-3">
        <pre
          tabIndex={0}
          aria-label={`Code for step ${n}`}
          className="w-full overflow-x-auto rounded-field bg-ink p-4 font-mono text-[14px] leading-[1.6] text-on-violet sm:p-5"
        >
          <code>{markPerson(code, person)}</code>
        </pre>
        <CopyButton text={code} label={`Copy step ${n}`} className={quietButtonStyles} />
      </div>
    </li>
  );
}

/** colors every quoted string about this user, so you can see what changes between users. */
function markPerson(code: string, { id, name, filename }: Person) {
  const words = [id, name, filename].join("|");
  return code.split(new RegExp(`("[^"\\n]*(?:${words})[^"\\n]*")`)).map((part, i) =>
    i % 2 ? (
      <span key={i} className="text-mint">
        {part}
      </span>
    ) : (
      part
    ),
  );
}
