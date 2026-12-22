import type { Metadata } from "next";
import Link from "next/link";
import { LinkRow, PageIntro } from "@/components/ui";
import { getInductions } from "@/db/queries";
import { phaseOf } from "@/db/rounds";
import { SOCIAL } from "@/lib/site";

export const metadata: Metadata = { title: "Inductions", description: "How to join the Cynaptics Club at IIT Indore." };
export const revalidate = 60;

export default async function Induction() {
  const cycles = await getInductions();
  const open = cycles.find((c) => phaseOf(c) === "open");
  // Drafts stay with the admins; rounds from before this site have their tasks listed instead.
  const past = cycles.filter((c) => c !== open && (phaseOf(c) === "closed" || c.tasks.length > 0));
  const instagram = SOCIAL.find((s) => s.label === "Instagram")!;
  return (
    <>
      <PageIntro title="Inductions"><p>You join by working on a problem. We look at how you think and what you learned, more than what you already knew.</p></PageIntro>
      <section className="shell pb-24">
        <div className="bg-blue px-6 py-10 text-ink sm:px-10 sm:py-14">
          <h2 className="text-title">{open ? `${open.title} is open` : "Applications are closed right now"}</h2>
          <p className="mt-4 max-w-[56ch] text-lead">{open ? open.summary : "Dates and tasks for the next round will be posted on this page. We also announce them on Instagram."}</p>
          <p className="mt-7">
            <Link href={open ? `/induction/${open.slug}` : "/login"} className="button">{open ? "Sign in and open the challenge" : "Sign in with your institute account"}</Link>
          </p>
          <p className="mt-6 flex flex-wrap gap-x-7 gap-y-2 font-semibold underline underline-offset-4">
            {open ? open.links.map((l) => <a key={l.href} href={l.href}>{l.label}</a>) : <><a href={instagram.href}>Follow us on Instagram</a><Link href="/roadmaps">Prepare with the roadmap</Link></>}
          </p>
        </div>
      </section>
      {past.length > 0 && (
        <section className="shell pb-28">
          <h2 className="text-title">What past rounds asked for</h2>
          {past.map((c) => (
            <div key={c.slug} className="mt-10 grid gap-x-16 gap-y-6 border-t border-line pt-8 md:grid-cols-[1fr_1.6fr]">
              <div><h3 className="text-heading">{c.title}</h3><p className="mt-3 max-w-[44ch] text-muted">{c.summary}</p></div>
              <div>
                <dl className="grid gap-6">{c.tasks.map((t) => <div key={t.title}><dt className="text-xl font-medium">{t.title}</dt><dd className="mt-1 max-w-[60ch] text-muted">{t.detail}</dd></div>)}</dl>
                <div className="mt-5"><LinkRow links={c.links} /></div>
              </div>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
