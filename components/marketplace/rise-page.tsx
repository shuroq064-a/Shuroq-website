import { withBasePath } from "@/lib/base-path";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import {
  ChartColumn,
  CodeXml,
  Crown,
  LifeBuoy,
  Megaphone,
  TrendingUp,
  Users,
  Workflow,
} from "lucide-react";

import SiteNav from "@/components/nav/site-nav";
import { Card } from "@/components/arc/card/card";
import { AnimatedFooter } from "@/components/unlumen-ui/animated-footer";
import { FaqSection, type FaqItem } from "@/components/arc/blocks/faq-section/faq-section";
import { StatsBand } from "@/components/arc/blocks/stats-band/stats-band";
import type { Stat } from "@/components/arc/blocks/stats-band/stats-band-data";
import {
  SiteFooter,
  type SiteFooterColumn,
  type SiteFooterLink,
} from "@/components/arc/blocks/site-footer/site-footer";

import styles from "./product-page.module.css";

const footerColumns: SiteFooterColumn[] = [
  {
    title: "Products",
    links: [
      { label: "Shuroqx", href: "/botkube" },
      { label: "Nizam", href: "/kubernetes-services" },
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
    title: "Connect the brand",
    text: "Voice, positioning, assets and approved claims live in one place, and every draft is written against them.",
  },
  {
    title: "Research the market",
    text: "Agents scan competitors, categories and live trends, then return a SWOT and a set of openings.",
  },
  {
    title: "Set the strategy",
    text: "A go-to-market plan with audiences, messages, channels and a publishing cadence you can hold the team to.",
  },
  {
    title: "Generate the work",
    text: "Posts, long-form, ad copy, images and video hooks are drafted per channel, in the brand voice.",
  },
  {
    title: "Review and publish",
    text: "Every draft clears a quality gate and a named human approval before it enters the publishing queue.",
  },
];

const agents = [
  {
    id: "ceo",
    role: "Orchestration",
    name: "CEO Orchestrator",
    text: "Thinks, strategises and delegates: turns a goal into tasks and routes them across the fleet.",
  },
  {
    id: "marketing",
    role: "Growth",
    name: "Marketing & Growth",
    text: "Research, positioning and campaigns — the agent behind the marketing engine.",
  },
  {
    id: "sales",
    role: "Revenue",
    name: "Sales & Revenue",
    text: "Leads, outreach and CRM follow-up drafted, sequenced and tracked.",
  },
  {
    id: "engineering",
    role: "Delivery",
    name: "Engineering & Architecture",
    text: "Specs, build tasks and technical reviews for delivery work.",
  },
  {
    id: "operations",
    role: "Operations",
    name: "Operations & Workflow",
    text: "SOPs, workflows and the cross-team coordination around them.",
  },
  {
    id: "hr",
    role: "People",
    name: "HR & Workforce",
    text: "Hiring, workforce planning and onboarding tasks prepared for review.",
  },
  {
    id: "support",
    role: "Support",
    name: "Support & CX",
    text: "Customer tickets, response drafts and escalations with context attached.",
  },
  {
    id: "analytics",
    role: "Insight",
    name: "Analytics & Insights",
    text: "KPIs, insights and reporting readouts for the week ahead.",
  },
];

/** One glyph per agent, drawn from the icon set the rest of the site uses. */
const agentIcons: Record<string, ReactNode> = {
  ceo: <Crown size={18} strokeWidth={1.5} aria-hidden />,
  marketing: <Megaphone size={18} strokeWidth={1.5} aria-hidden />,
  sales: <TrendingUp size={18} strokeWidth={1.5} aria-hidden />,
  engineering: <CodeXml size={18} strokeWidth={1.5} aria-hidden />,
  operations: <Workflow size={18} strokeWidth={1.5} aria-hidden />,
  hr: <Users size={18} strokeWidth={1.5} aria-hidden />,
  support: <LifeBuoy size={18} strokeWidth={1.5} aria-hidden />,
  analytics: <ChartColumn size={18} strokeWidth={1.5} aria-hidden />,
};

const channels = [
  "LinkedIn",
  "X",
  "Instagram",
  "Facebook",
  "Threads",
  "Blog",
  "Newsletter",
  "Ad copy",
];

/** Numbers behind the claim: the fleet, its channel reach and the approval gate. */
const riseStats: Stat[] = [
  {
    value: 8,
    label: "Specialist agents",
    detail: "One shared task matrix",
    context: "From orchestration through analytics",
    visual: { kind: "distribution", bins: [2, 4, 6, 8, 6, 4, 2, 1], max: 8, marker: 8 },
  },
  {
    value: 8,
    label: "First-class channels",
    detail: "Each with its own format",
    context: "Social, blog, email and ads",
    visual: { kind: "uptime", days: Array.from({ length: 90 }, () => 100) },
  },
  {
    value: 100,
    suffix: "%",
    label: "Drafts gated before publish",
    detail: "Brand, claims and clarity scored",
    context: "A named human approves every draft",
    visual: { kind: "trend", values: [12, 24, 36, 48, 60, 72, 84, 96, 100] },
  },
];

const riseFaq: FaqItem[] = [
  {
    question: "What is Rise?",
    answer: "Rise is Market Mind, an AI marketing operating system. A fleet of specialist agents researches the market, writes the strategy, produces every channel and queues the work for your approval.",
    category: "Product",
  },
  {
    question: "Does Rise publish on its own?",
    answer: "No. Every draft passes a quality gate for brand, claims and clarity, then waits for a named human approval before it enters the publishing queue.",
    category: "Product",
  },
  {
    question: "Which channels does Rise write for?",
    answer: "LinkedIn, X, Instagram, Facebook, Threads, the blog, newsletters and ad copy. Each is a first-class target with its own length, structure and publishing path.",
    category: "Channels",
  },
  {
    question: "Can I use the channels I already own?",
    answer: "Yes. Connect the accounts you already own; Rise writes into their existing formats rather than asking you to move to a new stack.",
    category: "Channels",
  },
  {
    question: "How does the agent fleet coordinate?",
    answer: "You brief the CEO Orchestrator. It splits the goal into tasks, routes them to the eight specialists and brings the output back for sign-off, with one brand context and one approval trail.",
    category: "Working",
  },
  {
    question: "What stops off-brand output?",
    answer: "Voice, positioning, assets and approved claims live in one place. Every draft is written against that brand context and scored before a person is asked to approve it.",
    category: "Working",
  },
];

const benefits = [
  {
    title: "One workspace, one brief",
    text: "Strategy, production, review and publishing all read from the same brief instead of four tools.",
  },
  {
    title: "Brand-locked output",
    text: "Voice, assets and approved claims constrain every draft, so nothing leaves the system off-brand.",
  },
  {
    title: "A review gate, not a hope",
    text: "Drafts are scored for brand, claims and clarity before a person is asked to approve them.",
  },
  {
    title: "Channel-native by default",
    text: "Each channel gets its own length, structure and format rather than a copy-paste of one post.",
  },
  {
    title: "Measured after it ships",
    text: "Queue status, engagement and channel performance sit in one dashboard next to the plan.",
  },
];

export default function RisePage() {
  return (
    <main className={`${styles.page} ${styles.pageRise} arc-industry-tokens arc-service-tokens`}>
      <SiteNav />

      <section className={styles.hero} aria-labelledby="rise-title">
        <div className="container">
          <div className={styles.heroInner}>
            <p className={styles.eyebrow}>Rise · Market Mind</p>
            <h1 id="rise-title">The marketing workspace that runs itself</h1>
            <p className={styles.heroLead}>
              Rise is Market Mind, an AI marketing operating system. A fleet of
              specialist agents researches the market, writes the strategy,
              produces every channel, and queues the work for your approval.
            </p>
            <div className={styles.matchBar}>
              <div className={styles.matchField}>
                <span>Brand</span>
                <strong>Voice, assets, claims</strong>
              </div>
              <div className={styles.matchField}>
                <span>Channels</span>
                <strong>Social, blog, email, ads</strong>
              </div>
              <div className={styles.matchField}>
                <span>Cadence</span>
                <strong>Weekly plan, daily drafts</strong>
              </div>
              <button type="button" className={styles.matchButton}>
                Open the workspace
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.flow} aria-labelledby="rise-flow">
        <div className="container">
          <header className={styles.lead}>
            <h2 id="rise-flow">How Rise works</h2>
            <p>From brand context to a scheduled, approved publishing queue.</p>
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

      <section className={styles.statsWrap} aria-label="Rise by the numbers">
        <div className="container">
          <StatsBand
            layout="divided"
            title="A full marketing team in one workspace"
            description="Eight specialists, eight channels and a review gate on every draft."
            stats={riseStats}
            palette={[
              "var(--chart-tint-1)",
              "var(--chart-tint-2)",
              "var(--chart-tint-3)",
              "var(--chart-tint-4)",
            ]}
          />
        </div>
      </section>

      <section className={styles.experts} id="rise-agents" aria-labelledby="rise-agents-title">
        <div className="container">
          <div className={styles.expertsHead}>
            <header className={styles.lead}>
              <h2 id="rise-agents-title">The agent fleet</h2>
              <p>
                Eight specialist agents share one task matrix, one brand context
                and one approval trail.
              </p>
            </header>
            <p className={styles.expertsNote}>
              You brief the chief of staff. It splits the work, routes it to the
              specialists, and brings the output back for sign-off.
            </p>
          </div>
          <div className={styles.agentGrid}>
            {agents.map((agent, index) => (
              <Card
                key={agent.id}
                className={styles.agentCard}
                title={agent.name}
                description={agent.text}
                media={
                  <span
                    className={styles.agentGlyph}
                    style={
                      {
                        "--glyph-tint": `var(--chart-tint-${(index % 4) + 1})`,
                      } as CSSProperties
                    }
                  >
                    {agentIcons[agent.id]}
                  </span>
                }
                meta={<span className={styles.agentRole}>{agent.role}</span>}
              />
            ))}
          </div>
        </div>
      </section>

      <section className={styles.benefits} aria-labelledby="rise-benefits">
        <div className="container">
          <header className={styles.lead}>
            <h2 id="rise-benefits">Why teams run marketing on Rise</h2>
            <p>
              One workspace for the plan, the production and the evidence that it
              shipped.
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

      <section className={styles.flow} aria-labelledby="rise-channels">
        <div className="container">
          <header className={styles.lead}>
            <h2 id="rise-channels">Channels Rise writes for</h2>
            <p>
              Each channel is a first-class target with its own format, length
              and publishing path. Connect the accounts you already own.
            </p>
          </header>
          <ol className={styles.channelList}>
            {channels.map((channel) => (
              <li key={channel}>{channel}</li>
            ))}
          </ol>
        </div>
      </section>

      <section className={styles.faq} id="rise-faq" aria-labelledby="rise-faq-title">
        <div className="container">
          <FaqSection
            variant="accordion"
            title="Questions about Rise"
            description="What the workspace does, how the fleet works and where the approval gate sits."
            items={riseFaq}
            contact={{
              label: "Ask us directly",
              description: "If your question is not here, we would rather hear it.",
              href: "/contact/",
            }}
            className={styles.faqSection}
          />
        </div>
      </section>

      <section className={styles.cta} aria-labelledby="rise-cta">
        <div className="container">
          <div className={styles.ctaInner}>
            <div>
              <h2 id="rise-cta">Give the engine its first brief.</h2>
              <p>
                Bring your brand, your channels and one goal. Rise will bring the
                plan, the drafts and the queue.
              </p>
            </div>
            <div className={styles.ctaActions}>
              <Link href="/contact" className="btn btn-pill btn-black">
                Talk to our team
              </Link>
              <Link href="#rise-agents" className="btn btn-pill btn-glass-light">
                See the agent fleet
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
