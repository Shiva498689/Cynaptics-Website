import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/ui";
import { getPosts } from "@/db/queries";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Blogs", description: "Writing by members of the Cynaptics Club." };
export const revalidate = 60;

export default async function Blogs() {
  const posts = await getPosts();
  return (
    <>
      <PageIntro title="Blogs"><p>Members write about what they built, what they read and what went wrong along the way.</p></PageIntro>
      <section className="shell pb-28">
        {posts.length === 0 ? <p className="border-t border-line pt-8 text-lead text-muted">No posts yet. The first one will appear here once it is published.</p> : (
          <ul className="border-t border-line">
            {posts.map((p) => (
              <li key={p.slug} className="grid gap-x-16 gap-y-3 border-b border-line py-10 md:grid-cols-[1fr_1.6fr]">
                <p className="text-muted">
                  {p.publishedAt && <time dateTime={p.publishedAt.toISOString()}>{formatDate(p.publishedAt)}</time>}
                  {p.publisher && <span className="block">Published by {p.publisher}</span>}
                </p>
                <div>
                  <h2 className="text-title">
                    {p.externalUrl ? <a href={p.externalUrl} className="hover:text-deep">{p.title}</a> : <Link href={`/blogs/${p.slug}`} className="hover:text-deep">{p.title}</Link>}
                  </h2>
                  <p className="mt-4 max-w-[60ch] text-lead text-muted">{p.excerpt}</p>
                  {p.authors.length > 0 && <p className="mt-4 max-w-[60ch]">By {p.authors.join(", ")}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
