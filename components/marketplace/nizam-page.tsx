import { withBasePath } from "@/lib/base-path";

import Link from "next/link";

import SiteNav from "@/components/nav/site-nav";
import { AnimatedFooter } from "@/components/unlumen-ui/animated-footer";
import {
  SiteFooter,
  type SiteFooterColumn,
  type SiteFooterLink,
} from "@/components/arc/blocks/site-footer/site-footer";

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
    title: "Bring the records together",
    text: "People, roles, contracts, documents and assets land in one structure instead of five spreadsheets.",
  },
  {
    title: "Set the rules once",
    text: "Leave policy, shift rules, approval limits and reporting lines are encoded in the system, not in someone's memory.",
  },
  {
    title: "Agents run the routine",
    text: "Routine requests, reminders, roster gaps and recurring reports are handled without a ticket.",
  },
  {
    title: "Approvals stay human",
    text: "Anything with a cost, a contract or an exception stops at a named approver with the context attached.",
  },
  {
    title: "Review the month",
    text: "Attendance, utilisation, pending approvals and exceptions arrive as one summary for the leadership team.",
  },
];

const modules = [
  {
    id: "records",
    label: "Core",
    name: "Employee records",
    text: "One profile per person: role, contract, documents and reporting line.",
  },
  {
    id: "shifts",
    label: "Scheduling",
    name: "Shifts & rosters",
    text: "Cover, availability and shift swaps checked against policy.",
  },
  {
    id: "leave",
    label: "Time",
    name: "Leave & attendance",
    text: "Balances, requests and policy checks handled in the flow.",
  },
  {
    id: "approvals",
    label: "Control",
    name: "Approvals",
    text: "Cost, contract and exception gates with a full audit trail.",
  },
  {
    id: "onboarding",
    label: "Lifecycle",
    name: "Onboarding & assets",
    text: "Joining tasks, equipment and access issued from one checklist.",
  },
  {
    id: "performance",
    label: "Growth",
    name: "Performance",
    text: "Goals, check-ins and review cycles with evidence attached.",
  },
  {
    id: "payroll",
    label: "Pay",
    name: "Payroll inputs",
    text: "Verified hours, adjustments and exceptions ready for payroll.",
  },
  {
    id: "reporting",
    label: "Insight",
    name: "Reporting",
    text: "Attendance, utilisation and open exceptions, summarised weekly.",
  },
];

const benefits = [
  {
    title: "One record, not five files",
    text: "People data stops being reconciled by hand between spreadsheets, inboxes and chat threads.",
  },
  {
    title: "Policy applied consistently",
    text: "Rules are configured once and applied the same way to every request and every team.",
  },
  {
    title: "Agents absorb the routine",
    text: "Reminders, follow-ups, roster gaps and recurring reports run without anyone chasing them.",
  },
  {
    title: "A named human on exceptions",
    text: "Agents prepare the case; a person with the right authority makes the call.",
  },
  {
    title: "An audit trail by default",
    text: "Every approval, change and exception is recorded against the person and the policy.",
  },
];

export default function NizamPage() {
  return (
    <main className={`${styles.page} ${styles.pageNizam} arc-industry-tokens arc-service-tokens`}>
      <SiteNav />

      <section className={styles.hero} aria-labelledby="nizam-title">
        <div className="container">
          <div className={styles.heroInner}>
            <p className={styles.eyebrow}>Nizam</p>
            <h1 id="nizam-title">The AI EMS that runs people operations</h1>
            <p className={styles.heroLead}>
              Nizam keeps employee records, shifts, leave, approvals and
              reporting in one system. Agents handle the routine work; named
              people keep every decision that matters.
            </p>
            <div className={styles.matchBar}>
              <div className={styles.matchField}>
                <span>Scope</span>
                <strong>Records, shifts, approvals</strong>
              </div>
              <div className={styles.matchField}>
                <span>Policy</span>
                <strong>Set once, applied everywhere</strong>
              </div>
              <div className={styles.matchField}>
                <span>Decisions</span>
                <strong>Human approval gates</strong>
              </div>
              <Link href="#nizam-modules" className={styles.matchButton}>
                See the modules
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.flow} aria-labelledby="nizam-flow">
        <div className="container">
          <header className={styles.lead}>
            <h2 id="nizam-flow">How Nizam works</h2>
            <p>
              A people system where the routine is automated and the decisions
              stay with people.
            </p>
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

      <section className={styles.experts} id="nizam-modules" aria-labelledby="nizam-modules-title">
        <div className="container">
          <div className={styles.expertsHead}>
            <header className={styles.lead}>
              <h2 id="nizam-modules-title">What Nizam covers</h2>
              <p>
                Eight modules share one employee record, so a change in one place
                is a change everywhere.
              </p>
            </header>
            <p className={styles.expertsNote}>
              Start with records and leave, then switch modules on as the team
              grows. Nothing needs a second source of truth.
            </p>
          </div>
          <div className={styles.expertTable}>
            <div className={styles.agentGrid}>
              {modules.map((module) => (
                <article className={styles.agentCard} key={module.id}>
                  <span>{module.label}</span>
                  <h3>{module.name}</h3>
                  <p>{module.text}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className={styles.benefits} aria-labelledby="nizam-benefits">
        <div className="container">
          <header className={styles.lead}>
            <h2 id="nizam-benefits">Why teams move to Nizam</h2>
            <p>
              Less administration, fewer missed approvals, and one version of the
              truth about your people.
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

      <section className={styles.cta} aria-labelledby="nizam-cta">
        <div className="container">
          <div className={styles.ctaInner}>
            <div>
              <h2 id="nizam-cta">Put the routine work on rails.</h2>
              <p>
                Bring your people data into one system and let Nizam run the
                follow-ups, reminders and reports.
              </p>
            </div>
            <div className={styles.ctaActions}>
              <Link href="/contact" className="btn btn-pill btn-black">
                Talk to our team
              </Link>
              <Link href="/contact" className="btn btn-pill btn-glass-light">
                Book a walkthrough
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
