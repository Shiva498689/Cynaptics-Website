import Image from "next/image";
import type { Member } from "@/db/queries";
import { Icon } from "./icons";
import { Rangoli } from "./rangoli";

/** A photo with the name, role and profile links under it, inside one card. */
export function MemberCard({ member: m }: { member: Member }) {
  return (
    <>
      <div className="relative aspect-square bg-panel">
        {m.photo ? (
          <Image src={m.photo} alt="" fill quality={90} sizes="(min-width: 1024px) 20rem, 48vw" className="object-cover" />
        ) : (
          // Holds the place until a photo is added.
          <svg viewBox="0 0 80 80" className="absolute inset-0 size-full text-ink" fill="currentColor" aria-hidden="true">
            <circle cx="40" cy="31" r="13" />
            <path d="M13 80c0-19 12-31 27-31s27 12 27 31z" />
          </svg>
        )}
      </div>
      <div className="flex flex-1 justify-between gap-x-2 gap-y-3 p-3 max-sm:flex-col sm:items-end sm:p-5">
        <div>
          <h3 className="text-[clamp(0.9375rem,0.7rem+1vw,1.3125rem)] leading-tight font-bold tracking-tight">{m.name ?? "Name coming soon"}</h3>
          <p className="mt-1 leading-tight text-muted max-sm:text-sm">{m.role}</p>
        </div>
        {(m.linkedin || m.github) && (
          <p className="-m-1.5 flex">
            {(["linkedin", "github"] as const).map((brand) => {
              const href = m[brand];
              return (
                href && (
                  <a key={brand} href={href} className="p-1.5 transition-colors hover:text-blue" aria-label={`${m.name} on ${brand === "github" ? "GitHub" : "LinkedIn"}`}>
                    <Icon brand={brand} className="size-5 sm:size-5.5" />
                  </a>
                )
              );
            })}
          </p>
        )}
      </div>
    </>
  );
}

/** The five of the core team. `art` puts a rangoli on both edges, which only the home page does. */
export function Core({ members, art }: { members: Member[]; art?: boolean }) {
  if (members.length === 0) return null;
  return (
    <section id="core" className="grid-lines relative bg-blue" aria-labelledby="core-title">
      {art && <Rangoli />}
      <div className="shell band">
        <h2 id="core-title" className="border-b border-ink/25 pb-7 text-center display text-display">
          Meet the Cynaptics core
        </h2>
        <ul className="mx-auto mt-12 grid max-w-5xl grid-cols-6 gap-3 sm:gap-7">
          {members.map((m, i) => (
            // Head and Co-Head side by side, the other three in a row below.
            <li key={m.slug} className={`flex flex-col overflow-hidden rounded-xl bg-paper ${i < 2 ? `col-span-3 sm:col-span-2 ${i ? "" : "sm:col-start-2"}` : "col-span-2"}`}>
              <MemberCard member={m} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
