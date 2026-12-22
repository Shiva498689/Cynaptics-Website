import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { getPost } from "@/db/queries";
import { formatDate } from "@/lib/format";

export const revalidate = 60;
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  return post ? { title: post.title, description: post.excerpt } : {};
}

export default async function BlogPost({ params }: Props) {
  const post = await getPost((await params).slug);
  if (!post) notFound();
  if (post.externalUrl) redirect(post.externalUrl);
  return (
    <article className="shell pt-16 pb-28 md:pt-24">
      <h1 className="max-w-[18ch] text-display">{post.title}</h1>
      <p className="mt-8 text-muted">
        {post.authors.length > 0 && <>By {post.authors.join(", ")}<br /></>}
        {post.publishedAt && <time dateTime={post.publishedAt.toISOString()}>{formatDate(post.publishedAt)}</time>}
      </p>
      {/* react-markdown never renders raw HTML, so member posts cannot inject scripts. */}
      <div className="prose mt-12 text-lg"><Markdown remarkPlugins={[remarkGfm]}>{post.body ?? ""}</Markdown></div>
    </article>
  );
}
