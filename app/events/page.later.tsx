import type { Metadata } from "next";
import Image from "next/image";
import { PageIntro } from "@/components/ui";
import { getEvents } from "@/db/queries";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Events", description: "Workshops, talks and Neural Nexus, the Cynaptics Club's flagship event." };
export const revalidate = 60;

export default async function Events() {
  const events = await getEvents();
  return (
    <>
      <PageIntro title="Events"><p>Our workshops are open to everyone at IIT Indore. Neural Nexus is the big one: talks, hands-on sessions and challenges.</p></PageIntro>
      <div className="shell"><Image src="/photos/cv-nlp-workshop.jpg" alt="A member speaks from the lectern at a Cynaptics workshop on computer vision and NLP." width={1280} height={960} loading="eager" fetchPriority="high" sizes="(min-width: 1344px) 1232px, 100vw" className="aspect-video w-full object-cover object-[50%_62%]" /></div>
      <section className="shell band">
        <h2 className="text-title">Past events</h2>
        <ul className="mt-10 border-t border-line">
          {events.map((e) => (
            <li key={e.slug} className="grid gap-x-16 gap-y-3 border-b border-line py-8 md:grid-cols-[1fr_1.6fr]">
              <p className="text-muted"><time dateTime={e.heldOn}>{formatDate(e.heldOn)}</time>{e.venue && <span className="block">{e.venue}</span>}</p>
              <div className="max-w-[62ch]">
                <h3 className="text-heading">{e.title}</h3>
                <p className="mt-3">{e.summary}</p>
                {e.people.length > 0 && <p className="mt-3 text-muted">With {new Intl.ListFormat("en-GB").format(e.people)}</p>}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
