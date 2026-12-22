import Link from "next/link";
import { NAV, SOCIAL } from "@/lib/site";
import { Icon } from "./icons";
import { PixelName } from "./pixels";

const heading = "label mb-2.5 text-muted";
const list = "flex flex-wrap gap-x-5 sm:grid sm:grid-cols-2";
const item = "block py-1 underline-offset-4 hover:underline";

/** Contact details close every page, in half a screen. Phones leave out the page links,
 *  which their menu already has. */
export function SiteFooter() {
  return (
    <footer id="contact" className="flex flex-col justify-between border-t border-line bg-paper text-base lg:min-h-[50svh]" aria-labelledby="contact-title">
      <div className="shell grid grid-cols-2 gap-x-8 gap-y-6 pt-9 lg:pt-12 lg:grid-cols-[1.45fr_1.15fr_1.15fr_1fr] lg:gap-x-12">
        <div className="max-lg:col-span-2">
          <h2 id="contact-title" className="display text-title whitespace-nowrap">
            Contact us
          </h2>
          <p className="mt-2 max-w-[36ch] leading-normal text-muted">A project, an event, or thinking about joining? Write to us.</p>
          <a href="https://www.linkedin.com/company/cynaptics-club-iit-indore" className="button mt-4 min-h-11! gap-2.5 whitespace-nowrap max-xl:px-4!">
            <Icon brand="linkedin" className="size-4.5" />
            Message us on LinkedIn
          </a>
        </div>
        <section aria-label="Address" className="max-lg:col-span-2">
          <h3 className={heading}>Address</h3>
          <address className="leading-relaxed not-italic">
            Indian Institute of Technology Indore
            <br />
            Khandwa Road, Simrol
            <br />
            Indore 453552, Madhya Pradesh
          </address>
        </section>
        <nav aria-label="Footer" className="max-sm:hidden">
          <h3 className={heading}>Explore</h3>
          <ul className={`${list} whitespace-nowrap`}>
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className={item}>
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <section aria-label="Social links" className="max-sm:col-span-2">
          <h3 className={heading}>Follow</h3>
          <ul className="flex flex-wrap gap-x-5 lg:block">
            {SOCIAL.map((s) => (
              <li key={s.href}>
                <a href={s.href} className={`${item} flex! items-center gap-2`}>
                  <Icon brand={s.icon} className="size-4.5" />
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div className="shell flex flex-wrap items-end justify-between gap-x-10 gap-y-3 pt-7 pb-6 lg:pb-8">
        <Link href="/#home" className="wordmark" aria-label="Cynaptics Club, home">
          <PixelName />
        </Link>
        <p className="text-sm text-muted">© {new Date().getFullYear()} Cynaptics Club, IIT Indore</p>
      </div>
    </footer>
  );
}
