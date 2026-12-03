import styles from "./platform-service-page.module.css";

export type ServiceWorkflowKind = "golden-path" | "delivery" | "security";

const workflows: Record<
  ServiceWorkflowKind,
  { title: string; stages: { id: string; name: string; description: string }[] }
> = {
  "golden-path": {
    title: "A service, ready to run",
    stages: [
      { id: "template", name: "Choose a template", description: "A team-owned starting point, ready to adapt." },
      { id: "provision", name: "Provision safely", description: "Identity and guardrails are included from the start." },
      { id: "verify", name: "Build and verify", description: "Tests and policy checks run together." },
      { id: "operate", name: "Operate with context", description: "Health signals are present from day one." },
    ],
  },
  delivery: {
    title: "A change, all the way through",
    stages: [
      { id: "commit", name: "Commit", description: "Fast feedback starts with the change." },
      { id: "verify", name: "Verify", description: "Tests and quality checks run in parallel." },
      { id: "release", name: "Release safely", description: "A measured, reversible rollout limits risk." },
      { id: "production", name: "Reach production", description: "Health checks confirm the change is ready." },
    ],
  },
  security: {
    title: "Security travels with every change",
    stages: [
      { id: "plan", name: "Plan", description: "Controls are matched to real delivery risk." },
      { id: "build", name: "Build", description: "Code, dependencies, and secrets are checked." },
      { id: "release", name: "Release", description: "Policy gates protect every promotion." },
      { id: "monitor", name: "Monitor", description: "Signals and evidence stay current in production." },
    ],
  },
};

export function ServiceWorkflowFigure({
  kind,
  description,
  appearance = "light",
}: {
  kind: ServiceWorkflowKind;
  description: string;
  appearance?: "light" | "dark";
}) {
  const workflow = workflows[kind];

  return (
    <figure
      className={styles.workflowFigure}
      data-appearance={appearance}
      aria-label={description}
    >
      <header className={styles.workflowFigureHeader}>
        <p>How the work moves</p>
        <h3>{workflow.title}</h3>
      </header>
      <ol className={styles.workflowSteps}>
        {workflow.stages.map((stage, index) => (
          <li className={styles.workflowStep} key={stage.id}>
            <span className={styles.workflowStepNumber} aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className={styles.workflowStepCopy}>
              <h4>{stage.name}</h4>
              <p>{stage.description}</p>
            </div>
          </li>
        ))}
      </ol>
      <figcaption className={styles.workflowFigureFoot}>
        <span className={styles.workflowFootSignal} aria-hidden="true" />
        One connected path. Clear ownership at every stage.
      </figcaption>
    </figure>
  );
}
