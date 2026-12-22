import type { Metadata } from "next";
import Image from "next/image";
import { Core, MemberCard } from "@/components/core";
import { getMembers } from "@/db/queries";

export const metadata: Metadata = { title: "About", description: "The people of the Cynaptics Club, the AI and machine learning club of IIT Indore." };
export const revalidate = 60;

export default async function About() {
  const [core, members] = await Promise.all([getMembers("core"), getMembers("member")]);
  return (
    <>
      <section className="about shell grid gap-x-14 gap-y-8 pt-6 pb-16 lg:grid-cols-[1fr_1.55fr] lg:pt-12 lg:pb-20 xl:gap-x-16">
        <div>
          <h1 className="display text-display">About us</h1>
          <p className="mt-5 max-w-[60ch] text-lead">
            Cynaptics is the AI and machine learning club of IIT Indore, run by undergraduates. We teach each other, read papers, build things people can use and compete at Inter IIT Tech Meet and in hackathons. Anyone curious enough to put in the work is welcome.
          </p>
        </div>
        <Image src="/photos/cynaptics-club-members.jpg" alt="Members of the Cynaptics Club together in a garden in the evening." width={1280} height={960} unoptimized loading="eager" fetchPriority="high" className="about-photo" />
      </section>
      <div className="edged">
        <Core members={core} />
      </div>
      {members.length > 0 && (
        <div className="edged">
          <section className="shell band" aria-labelledby="members-title">
            <h2 id="members-title" className="border-b border-line pb-7 text-center display text-display">
              Members
            </h2>
            <ul className="mt-12 grid grid-cols-2 gap-3 sm:gap-7 md:grid-cols-3 lg:grid-cols-4">
              {members.map((m) => (
                <li key={m.slug} className="flex flex-col overflow-hidden rounded-xl border border-line bg-paper">
                  <MemberCard member={m} />
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </>
  );
}
