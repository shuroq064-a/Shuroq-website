import { withBasePath } from "@/lib/base-path";

import Link from "next/link";

import SiteNav from "@/components/nav/site-nav";
import { AnimatedFooter } from "@/components/unlumen-ui/animated-footer";
import {
  SiteFooter,
  type SiteFooterColumn,
  type SiteFooterLink,
} from "@/components/arc/blocks/site-footer/site-footer";

import { ShuroqxSpecialists } from "./shuroqx-specialists";
import styles from "./product-page.module.css";

const footerColumns: SiteFooterColumn[] = [
  {
    title: "Marketplace",
    links: [
      { label: "Shuroqx", href: "/shuroqx" },
      { label: "Nizam", href: "/nizam" },
      { label: "Rise", href: "/rise" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Blogs", href: "/blogs" },
      { label: "Events", href: "/events" },
      { label: "Skill Rubrics", href: "/skill-rubrics" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", href: "/about" },
      { label: "The Shuroq Way", href: "/shuroq-way" },
      { label: "Contact Us", href: "/contact" },
    ],
  },
];

const footerLegal: SiteFooterLink[] = [
  { label: "Privacy", href: "/privacy/" },
  { label: "Terms", href: "/terms/" },
];

const steps = [
  {
    title: "Describe the job",
    text: "Type it the way you would explain it to a neighbour: what is wrong, where, and how urgent it is.",
  },
  {
    title: "Get matched",
    text: "Shuroqx reads the intent, then ranks verified specialists by trade, rating, distance and availability.",
  },
  {
    title: "See the price",
    text: "The visit charge and a predicted job duration are shown before you confirm anything.",
  },
  {
    title: "Book and track",
    text: "Pick a slot, then follow the specialist's live location and the status of the work.",
  },
  {
    title: "Rate and rebook",
    text: "Pay through the platform, leave a review, and keep the same specialist for next time.",
  },
];

const benefits = [
  {
    title: "Matched on intent",
    text: "A plain description is enough. The matcher weighs trade, distance, rating and availability — not keywords.",
  },
  {
    title: "Prices before you commit",
    text: "Visit charges and an expected duration are visible before a booking is placed.",
  },
  {
    title: "Verified specialists only",
    text: "Identity, trade credentials and a sample of past work are checked before anyone is listed.",
  },
  {
    title: "Live tracking on the day",
    text: "See where the specialist is and which stage the job has reached, without calling anyone.",
  },
  {
    title: "Both sides of the market",
    text: "Customers book; specialists manage availability, quotes and payouts in the same product.",
  },
];

export default function ShuroqxPage() {
  return (
    <main className={`${styles.page} ${styles.pageShuroqx} arc-industry-tokens arc-service-tokens`}>
      <SiteNav />

      <section className={styles.hero} aria-labelledby="shuroqx-title">
        <div className="container">
          <div className={styles.heroInner}>
            <p className={styles.eyebrow}>Shuroqx</p>
            <h1 id="shuroqx-title">The AI marketplace for real-world work</h1>
            <p className={styles.heroLead}>
              Describe the problem in your own words. Shuroqx matches you with a
              verified specialist nearby, prices the visit upfront, and tracks
              the job to completion.
            </p>
            <div className={styles.matchBar}>
              <div className={styles.matchField}>
                <span>What you need</span>
                <strong>Fix a leaking kitchen tap</strong>
              </div>
              <div className={styles.matchField}>
                <span>Where</span>
                <strong>Near you, today</strong>
              </div>
              <div className={styles.matchField}>
                <span>Visit charge</span>
                <strong>Quoted before booking</strong>
              </div>
              <button type="button" className={styles.matchButton}>
                Find a specialist
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.flow} aria-labelledby="shuroqx-flow">
        <div className="container">
          <header className={styles.lead}>
            <h2 id="shuroqx-flow">How it works</h2>
            <p>Five steps from a sentence about the problem to a tracked visit.</p>
          </header>
          <ol className={styles.steps}>
            {steps.map((step) => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={styles.experts} aria-labelledby="shuroqx-specialists">
        <div className="container">
          <div className={styles.expertsHead}>
            <header className={styles.lead}>
              <h2 id="shuroqx-specialists">Specialists you can book this week</h2>
              <p>
                Filter by trade, sort by rating or visit charge, and see who is
                free before you commit.
              </p>
            </header>
            <p className={styles.expertsNote}>
              Every listing passed the same checks: identity, trade credentials,
              and a sample of delivered work.
            </p>
          </div>
          <div className={styles.expertTable}>
            <ShuroqxSpecialists />
          </div>
        </div>
      </section>

      <section className={styles.benefits} aria-labelledby="shuroqx-benefits">
        <div className="container">
          <header className={styles.lead}>
            <h2 id="shuroqx-benefits">Why book through Shuroqx</h2>
            <p>
              A marketplace that prices the visit, verifies the specialist and
              tracks the job — instead of a list of phone numbers.
            </p>
          </header>
          <div className={styles.benefitStrip}>
            {benefits.map((benefit) => (
              <article className={styles.benefit} key={benefit.title}>
                <h3>{benefit.title}</h3>
                <p>{benefit.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.cta} aria-labelledby="shuroqx-cta">
        <div className="container">
          <div className={styles.ctaInner}>
            <div>
              <h2 id="shuroqx-cta">Book a verified specialist in minutes.</h2>
              <p>
                Describe the job once. Shuroqx handles the match, the price and
                the tracking from there.
              </p>
            </div>
            <div className={styles.ctaActions}>
              <Link href="/contact" className="btn btn-pill btn-black">
                Talk to our team
              </Link>
              <Link href="/contact" className="btn btn-pill btn-glass-light">
                Offer your services
              </Link>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter
        className="site-footer-inverted service-page-footer"
        brand={{ name: "Shuroq", href: "/", mark: null }}
        tagline="Technology Services & Digital Engineering Company. Focused on dependable digital systems."
        columns={footerColumns}
        legal={footerLegal}
        socials={[]}
        newsletter={null}
        status={null}
        year={2026}
      />

      <section className={styles.animatedFooter} aria-label="Shuroq closing hands animation">
        <AnimatedFooter
          headingLines={["Shuroq"]}
          leftImage={withBasePath("/animated-footer/hand-left.jpg")}
          rightImage={withBasePath("/animated-footer/hand-right.jpg")}
          background="#000"
          textColor="#fff"
          handWidth="clamp(200px, 25vw, 360px)"
          headingBottomPadding="clamp(56px, 8vh, 80px)"
          columns={80}
          cellSize={20}
          fontSize={18}
          parallaxStrength={18}
          hoverRadius={8}
        />
      </section>
    </main>
  );
}
