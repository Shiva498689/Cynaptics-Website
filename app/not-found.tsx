import Link from "next/link";

export default function NotFound() {
  return (
    <div className="shell py-32">
      <h1 className="text-display">We could not find that page</h1>
      <p className="mt-6 text-lead text-muted">The address may have changed, or the page may not be published yet.</p>
      <Link href="/#home" className="button mt-10">Go to the home page</Link>
    </div>
  );
}
