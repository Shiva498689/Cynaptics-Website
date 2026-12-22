import type { Metadata } from "next";
import { ProjectList } from "@/components/project-list";
import { PageIntro } from "@/components/ui";
import { getProjects } from "@/db/queries";

export const metadata: Metadata = { title: "Projects", description: "Industry, competition and club projects by Cynaptics members." };
export const revalidate = 60;

export default async function Projects() {
  return (
    <>
      <PageIntro title="Projects"><p>From competition entries to tools in daily use. Most of the code is public, so you can read how each one works.</p></PageIntro>
      <section className="shell pb-28"><ProjectList projects={await getProjects()} /></section>
    </>
  );
}
