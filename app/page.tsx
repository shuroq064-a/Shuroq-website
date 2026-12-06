import { withBasePath } from "@/lib/base-path";

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import SiteNav from "@/components/nav/site-nav";
import { ShuroqAssistant } from "@/components/home/shuroq-assistant";
import { ScrollStack, ScrollStackItem } from "@/components/home/scroll-stack";
import { FeaturedSpotlight } from "@/components/home/featured-spotlight";
import { BrandIcon } from "@/components/brand/brand";
import {
  SiteFooter,
  type SiteFooterColumn,
  type SiteFooterLink,
} from "@/components/arc/blocks/site-footer/site-footer";
import styles from "./home-page.module.css";

export const metadata: Metadata = {
  title: "Shuroq — Engineering for what’s next",
  description:
    "Shuroq helps teams build cloud-native products, modern platforms and resilient software with product engineering, DevSecOps, SRE and automation.",
};

type Card = {
  image: string;
  href: string;
  alt: string;
  tag: string;
  title: string;
  description: string;
};

/* The featured block mirrors the OpenAI home: one large story on the left and a
   rail of two smaller stories on the right. */
const featuredCards: Card[] = [
  {
    image: withBasePath("/images/home/product-engineering.webp"),
    href: "/product-engineering/",
    alt: "Product engineering: one senior team takes an idea all the way to a shipped product.",
    tag: "Service",
    title: "One team, idea to launch",
    description:
      "Product thinking, platform work and delivery handled by the same senior engineers.",
  },
  {
    image: withBasePath("/images/home/cicd-pipelines.webp"),
    href: "/ci-cd-dev/",
    alt: "CI/CD and developer experience: build, test and release stages running continuously.",
    tag: "Delivery",
    title: "Releases without the drama",
    description: "Pipelines reshaped so shipping stays fast, repeatable and low risk.",
  },
  {
    image: withBasePath("/images/home/devsecops.webp"),
    href: "/devsec-ops/",
    alt: "DevSecOps: application security monitored and enforced inside the delivery pipeline.",
    tag: "Security",
    title: "Security inside the pipeline",
    description: "Controls built into build, test and release rather than added at the end.",
  },
];

const serviceCards: Card[] = [
  {
    image: withBasePath("/images/home/site-reliability-engineering.webp"),
    href: "/sre-consultancy/",
    alt: "Site reliability engineering: a control room running live service health and scaling dashboards.",
    tag: "Service",
    title: "Services that hold under load",
    description:
      "The runbooks, tooling and on-call discipline that keep critical systems healthy.",
  },
  {
    image: withBasePath("/images/home/data-and-analytics.webp"),
    href: "/data-analytics/",
    alt: "Data and analytics: live dashboards turning operational data into decisions.",
    tag: "Data",
    title: "Decisions, not dashboards",
    description: "Live data shaped into something your teams can act on this quarter.",
  },
  {
    image: withBasePath("/images/home/intelligent-automation.webp"),
    href: "/automate/",
    alt: "Intelligent automation: a robotic production line working through a repeatable workflow.",
    tag: "Automation",
    title: "Take the repetitive work away",
    description: "Manual steps turned into reliable, monitored runbooks that keep running.",
  },
];

const practiceCards: Card[] = [
  {
    image: withBasePath("/images/home/platform-engineering.webp"),
    href: "/platformengineering/",
    alt: "Platform engineering: a team diagramming the internal platform their engineers will build on.",
    tag: "Practice",
    title: "Platforms your engineers own",
    description: "An internal platform teams can build and ship on without waiting on a ticket.",
  },
  {
    image: withBasePath("/images/home/observability.webp"),
    href: "/observability-consult/",
    alt: "Observability: request traces and service health read from a wall of live monitors.",
    tag: "Practice",
    title: "See it before customers do",
    description: "One place for service health, slow requests and the signals worth acting on.",
  },
  {
    image: withBasePath("/images/home/secure-software-delivery.webp"),
    href: "/devsec-ops/",
    alt: "Secure software delivery: build, scan and deploy stages verified before a release ships.",
    tag: "Practice",
    title: "Releases that survive scrutiny",
    description: "Signed, scanned and audited delivery that stands up to a hard review.",
  },
];

const engagementCards: Card[] = [
  {
    image: withBasePath("/images/home/project-based-delivery.webp"),
    href: "/about/",
    alt: "Project-based delivery: a scoped team planning a defined piece of work with the client.",
    tag: "Engagement",
    title: "Defined scope, clear outcomes",
    description: "A scoped team, agreed milestones and a clean hand-off at the end.",
  },
  {
    image: withBasePath("/images/home/managed-services.webp"),
    href: "/about/",
    alt: "Managed services: an operations team monitoring and tuning cloud infrastructure around the clock.",
    tag: "Engagement",
    title: "Run by us, improved continuously",
    description: "We operate, monitor and tune your platform every day of the year.",
  },
  {
    image: withBasePath("/images/home/dedicated-engineering-teams.webp"),
    href: "/about/",
    alt: "Dedicated engineering teams: engineers working together around a shared laptop.",
    tag: "Engagement",
    title: "Engineering that scales with you",
    description: "Skilled engineers embedded in your roadmap and the way your team works.",
  },
];

function CardTile({
  card,
  sizes,
  className,
  layout,
}: {
  card: Card;
  sizes: string;
  className?: string;
  layout?: "row";
}) {
  return (
    <Link
      className={`${styles.card} ${layout === "row" ? styles.cardRow : ""} ${className ?? ""}`}
      href={card.href}
    >
      <div className={styles.cardMedia}>
        <Image src={card.image} alt={card.alt} fill sizes={sizes} />
      </div>
      <div className={styles.cardBody}>
        <span className={styles.cardTag}>{card.tag}</span>
        <h3 className={styles.cardTitle}>{card.title}</h3>
        <p className={styles.cardDescription}>{card.description}</p>
      </div>
    </Link>
  );
}

function SectionHeading({ title, titleId, href, action }: { title: string; titleId: string; href: string; action: string }) {
  return (
    <div className={styles.sectionHeading}>
      <h2 id={titleId}>{title}</h2>
      <Link href={href}>
        {action} <span aria-hidden="true">↗</span>
      </Link>
    </div>
  );
}

/* The closing footer is the shared one, so the home page carries the same
   columns, legal links and socials as every other page on the site. */
const footerColumns: SiteFooterColumn[] = [
  {
    title: "Services",
    links: [
      { label: "Automation", href: "/automate" },
      { label: "Data & Analytics", href: "/data-analytics/" },
      { label: "Product Engineering", href: "/product-engineering/" },
      { label: "DevSecOps", href: "/devsec-ops/" },
      { label: "CI/CD & Dev Experience", href: "/ci-cd-dev/" },
      { label: "SRE Consultancy", href: "/sre-consultancy/" },
    ],
  },
  {
    title: "Solutions",
    links: [
      { label: "Cloud Native", href: "/cloud-native/" },
      { label: "Platform Engineering", href: "/platformengineering/" },
      { label: "Kubernetes Services", href: "/kubernetes-services" },
      { label: "Observability", href: "/observability-consult/" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", href: "/about/" },
      { label: "Careers", href: "/careers/" },
      { label: "The Shuroq Way", href: "/shuroq-way/" },
      { label: "Blogs", href: "/blogs" },
      { label: "Events", href: "/events" },
      { label: "Skill Rubrics", href: "/skill-rubrics" },
      { label: "Contact Us", href: "/contact/" },
    ],
  },
];

const footerLegal: SiteFooterLink[] = [
  { label: "Privacy", href: "/privacy/" },
  { label: "Terms", href: "/terms/" },
];

const footerSocials: SiteFooterLink[] = [
  { label: "Instagram", href: "https://instagram.com/shuroq_tech", external: true },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/shuroq/posts/?feedView=all",
    external: true,
  },
];

/** Shuroq company logo beside the footer wordmark. */
const footerBrandMark = (
  <span className={styles.footerMark}>
    <BrandIcon source="jpg" />
  </span>
);

/** The oversized Shuroq wordmark the home page closes on. */
const footerWordmark = <span className={styles.footerWordmark}>Shuroq</span>;

export default function Home() {
  return (
    <main className={styles.page}>
      <SiteNav />

      <section className={styles.hero} aria-labelledby="home-title">
        <h1 id="home-title">Engineering for what’s next.</h1>
        <p className={styles.heroLead}>
          Tell us what you are building and we will point you at the right service, the right
          approach and the right people.
        </p>
        <div className={styles.assistantWrap}>
          <ShuroqAssistant />
        </div>
      </section>

      <section className={styles.featureSection} aria-labelledby="featured-title">
        <div className={styles.container}>
          {/* The featured panel carries one continuous spotlight across the
              tiles, so the three stories read as a single lit surface rather
              than as three separate boxes. */}
          <FeaturedSpotlight
            className={`${styles.panel} ${styles.featurePanel}`}
            lightClassName={styles.featureSpotlight}
          >
            <SectionHeading
              title="Where Shuroq shows up"
              titleId="featured-title"
              href="/services/"
              action="All services"
            />
            <div className={styles.featureGrid}>
              <div className={styles.featureTile} data-spotlight-tile="">
                <CardTile
                  card={featuredCards[0]}
                  sizes="(max-width: 900px) 100vw, 67vw"
                  className={styles.featureLarge}
                />
              </div>
              <div className={styles.featureRail}>
                {featuredCards.slice(1).map((card) => (
                  <div key={card.image} className={styles.featureTile} data-spotlight-tile="">
                    <CardTile card={card} sizes="(max-width: 900px) 100vw, 31vw" />
                  </div>
                ))}
              </div>
            </div>
          </FeaturedSpotlight>
        </div>
      </section>

      <section className={styles.gridSection} aria-labelledby="service-title">
        <div className={styles.container}>
          <div className={styles.panel}>
            <SectionHeading title="Services" titleId="service-title" href="/services/" action="View all services" />
            {/* The services pin and stack as the page scrolls, so the row becomes
                one long editorial column instead of three cards side by side. */}
            <ScrollStack
              className={styles.stack}
              useWindowScroll
              stackPosition={112}
              itemDistance={72}
              itemStackDistance={26}
              baseScale={0.94}
              dimAmount={0.2}
              holdDistance={220}
            >
              {serviceCards.map((card) => (
                <ScrollStackItem key={card.image}>
                  <CardTile card={card} layout="row" sizes="(max-width: 900px) 100vw, 48vw" />
                </ScrollStackItem>
              ))}
            </ScrollStack>
          </div>
        </div>
      </section>

      <section className={styles.gridSection} aria-labelledby="practice-title">
        <div className={styles.container}>
          <div className={styles.panel}>
            <SectionHeading title="How we work" titleId="practice-title" href="/shuroq-way/" action="The Shuroq Way" />
            <div className={styles.cardGrid}>
              {practiceCards.map((card) => (
                <CardTile key={card.image} card={card} sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw" />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className={styles.gridSection} aria-labelledby="engagement-title">
        <div className={styles.container}>
          <div className={styles.panel}>
            <SectionHeading title="Ways to work with Shuroq" titleId="engagement-title" href="/about/" action="Meet Shuroq" />
            <div className={styles.cardGrid}>
              {engagementCards.map((card) => (
                <CardTile key={card.image} card={card} sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw" />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className={styles.chatSection} aria-labelledby="chat-title">
        <div className={styles.container}>
          <div className={styles.panel}>
            <div className={styles.chatGrid}>
              <div className={styles.chatCopy}>
                <h2 id="chat-title">Ask Shuroq what to build next.</h2>
                <p className={styles.chatLead}>
                  Describe the problem you are trying to solve and the assistant will point you at
                  the right service, the right engagement model and the right next step.
                </p>
              </div>
              <div className={styles.chatComposer}>
                <ShuroqAssistant compact />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.ctaSection}>
        <div className={styles.container}>
          <div className={styles.ctaCard}>
            <h2>Get started with Shuroq</h2>
            <p>Tell us what is slowing you down. We will tell you what we would do about it.</p>
            <Link href="/contact/">Talk with our team <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
      </section>

      <SiteFooter
        className="site-footer-inverted"
        brand={{ name: "Shuroq", href: "/", mark: footerBrandMark, wordmark: footerWordmark }}
        tagline="Technology services and digital engineering for what’s next."
        columns={footerColumns}
        legal={footerLegal}
        socials={footerSocials}
        newsletter={null}
        status={null}
        year={2026}
      />
    </main>
  );
}
