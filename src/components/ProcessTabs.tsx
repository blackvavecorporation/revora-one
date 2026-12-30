"use client";

import { useState } from "react";
import { processSteps, siteConfig } from "@/data/site";

const tabs = [
  { key: "buying", tabLabel: "Buying a Car", steps: processSteps.buying.steps },
  { key: "selling", tabLabel: "Selling Your Car", steps: processSteps.selling.steps },
] as const;

type TabKey = (typeof tabs)[number]["key"];

export function ProcessTabs() {
  const [active, setActive] = useState<TabKey>("buying");
  const current = tabs.find((tab) => tab.key === active) ?? tabs[0];

  return (
    <div className="process">
      <div className="process__tabs" role="tablist" aria-label={`How ${siteConfig.name} works`}>
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            id={`process-tab-${tab.key}`}
            aria-selected={active === tab.key}
            aria-controls={`process-panel-${tab.key}`}
            className="process__tab"
            onClick={() => setActive(tab.key)}
          >
            {tab.tabLabel}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`process-panel-${current.key}`}
        aria-labelledby={`process-tab-${current.key}`}
        className="process__grid"
      >
        {current.steps.map((step, index) => (
          <div className="step" key={step.title}>
            <span className="step__num">{String(index + 1).padStart(2, "0")}</span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
