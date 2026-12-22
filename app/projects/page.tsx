import type { Metadata } from "next";
import { ProjectList } from "@/components/project-list";
import { PageIntro } from "@/components/ui";
import { getProjects } from "@/db/queries";

export const metadata: Metadata = { title: "Projects", description: "Inter IIT entries, products and personal projects by Cynaptics members." };
export const revalidate = 60;

export default async function Projects() {
  return (
    <>
      <PageIntro title="Projects"><p>What our members have built, newest first: entries for Inter IIT Tech Meet, and tools and experiments of their own.</p></PageIntro>
      <ProjectList projects={await getProjects()} />
    </>
  );
}
