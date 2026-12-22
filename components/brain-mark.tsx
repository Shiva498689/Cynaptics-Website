/** The club's official logo mark, a vector copy of the artwork on its public profiles,
 *  set in the site's three colours. */
export function BrainMark({ className, name }: { className?: string; name?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo.svg" width={1642} height={1300} alt="" data-el={name} className={className} />;
}

/** The lockup in the title bar: mark, club name, and the institute under it. */
export function Logo() {
  return (
    <span className="flex items-center gap-3">
      <BrainMark className="h-11 w-auto shrink-0" />
      <span className="grid gap-1.5">
        <span className="display text-xl leading-none">Cynaptics Club</span>
        <span className="label pl-px leading-none">IIT Indore</span>
      </span>
    </span>
  );
}
