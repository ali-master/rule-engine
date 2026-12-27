import type { ComponentType } from "react";
import type { StudioProps } from "./ui";
import Why from "./Why";
import Fix from "./Fix";
import Reverse from "./Reverse";
import Watches from "./Watches";
import Snapshots from "./Snapshots";
import Galaxy from "./Galaxy";
import Flow from "./Flow";
import Matrix from "./Matrix";
import Radius from "./Radius";
import Heat from "./Heat";
import Machine from "./Machine";
import Alternatives from "./Alternatives";
import Branches from "./Branches";
import Batch from "./Batch";
import Clock from "./Clock";
import Xray from "./Xray";
import Overrides from "./Overrides";
import Components from "./Components";
import Hidden from "./Hidden";
import Flame from "./Flame";
import Budgets from "./Budgets";
import Memory from "./Memory";
import Optimize from "./Optimize";
import Arena from "./Arena";
import Dead from "./Dead";
import Unreachable from "./Unreachable";
import Duplicates from "./Duplicates";
import Conflicts from "./Conflicts";
import Complexity from "./Complexity";
import Record from "./Record";
import Runner from "./Runner";
import Mutants from "./Mutants";
import Properties from "./Properties";
import Guided from "./Guided";
import History from "./History";
import VisualDiff from "./VisualDiff";
import Semantic from "./Semantic";
import Shadow from "./Shadow";
import Impact from "./Impact";
import Chat from "./Chat";
import Draft from "./Draft";
import Causes from "./Causes";
import Advisor from "./Advisor";
import Review from "./Review";
import Desk from "./Desk";
import Theme from "./Theme";
import Distributed from "./Distributed";
import Network from "./Network";
import Facts from "./Facts";
import Mocks from "./Mocks";
import Environments from "./Environments";
import Share from "./Share";
import Report from "./Report";
import Notes from "./Notes";
import Issue from "./Issue";
import Repro from "./Repro";
import Editor from "./Editor";
import Mapping from "./Mapping";
import Console from "./Console";
import Query from "./Query";
import Shortcuts from "./Shortcuts";
import Drift from "./Drift";
import Privacy from "./Privacy";
import Audit from "./Audit";
import Gates from "./Gates";
import Cinema from "./Cinema";
import Cascade from "./Cascade";
import Stream from "./Stream";
import Breakpoints from "./Breakpoints";
import Lens from "./Lens";
import Hunter from "./Hunter";
import Shrink from "./Shrink";
import Inconsistent from "./Inconsistent";
import Suspicious from "./Suspicious";
import Recommend from "./Recommend";
import Universe from "./Universe";
import Sankey from "./Sankey";
import Sunburst from "./Sunburst";
import Calendar from "./Calendar";
import BoundaryMap from "./BoundaryMap";
import Chaos from "./Chaos";
import Monte from "./Monte";
import Parallel from "./Parallel";
import Traffic from "./Traffic";
import Sensitivity from "./Sensitivity";
import Filmstrip from "./Filmstrip";
import Deterministic from "./Deterministic";
import Forks from "./Forks";
import Cross from "./Cross";
import Collections from "./Collections";
import Overlay from "./Overlay";
import Renders from "./Renders";
import Interactions from "./Interactions";
import StateLinks from "./StateLinks";
import Redundant from "./Redundant";
import Sampling from "./Sampling";
import Leaks from "./Leaks";
import CacheLab from "./CacheLab";
import Costs from "./Costs";
import Reorder from "./Reorder";
import Sensitive from "./Sensitive";
import Permissions from "./Permissions";
import Failure from "./Failure";
import Integrity from "./Integrity";
import Retention from "./Retention";
import Agent from "./Agent";
import Analytics from "./Analytics";
import Gaps from "./Gaps";
import Documentation from "./Documentation";
import FixPreview from "./FixPreview";
import Team from "./Team";
import Threads from "./Threads";
import Present from "./Present";
import Approvals from "./Approvals";
import Market from "./Market";
import Adaptive from "./Adaptive";
import Pip from "./Pip";
import Scrub from "./Scrub";
import Guide from "./Guide";
import ImpactKpi from "./ImpactKpi";
import CostEstimate from "./CostEstimate";
import Cohorts from "./Cohorts";
import Funnel from "./Funnel";
import Forecast from "./Forecast";
import Hub from "./Hub";
import Incident from "./Incident";
import Health from "./Health";
export const catalog: {
  tab: string;
  title: string;
  component: ComponentType<StudioProps>;
}[] = [];
catalog.push({ title: "Why not?", tab: "Rules", component: Why });
catalog.push({ title: "Fix input", tab: "Playground", component: Fix });
catalog.push({
  title: "Reverse debugging",
  tab: "Debugger",
  component: Reverse,
});
catalog.push({
  title: "Conditional watches",
  tab: "Debugger",
  component: Watches,
});
catalog.push({
  title: "Debug snapshots",
  tab: "Debugger",
  component: Snapshots,
});
catalog.push({ title: "Rule galaxy", tab: "Overview", component: Galaxy });
catalog.push({ title: "Live data flow", tab: "Overview", component: Flow });
catalog.push({
  title: "Dependency matrix",
  tab: "Insights",
  component: Matrix,
});
catalog.push({ title: "Blast radius", tab: "Insights", component: Radius });
catalog.push({ title: "Decision heatmap", tab: "Insights", component: Heat });
catalog.push({ title: "Time machine", tab: "Timeline", component: Machine });
catalog.push({
  title: "Alternative timelines",
  tab: "Playground",
  component: Alternatives,
});
catalog.push({
  title: "Scenario branches",
  tab: "Playground",
  component: Branches,
});
catalog.push({
  title: "Batch simulation",
  tab: "Playground",
  component: Batch,
});
catalog.push({ title: "Virtual clock", tab: "Playground", component: Clock });
catalog.push({ title: "Rule X-ray", tab: "Rules", component: Xray });
catalog.push({ title: "Live overrides", tab: "Rules", component: Overrides });
catalog.push({ title: "Component map", tab: "Rules", component: Components });
catalog.push({ title: "Hidden elements", tab: "Rules", component: Hidden });
catalog.push({ title: "Flame explorer", tab: "Performance", component: Flame });
catalog.push({
  title: "Performance budgets",
  tab: "Performance",
  component: Budgets,
});
catalog.push({
  title: "Memory profiler",
  tab: "Performance",
  component: Memory,
});
catalog.push({
  title: "Optimization suggestions",
  tab: "Performance",
  component: Optimize,
});
catalog.push({
  title: "Benchmark arena",
  tab: "Performance",
  component: Arena,
});
catalog.push({ title: "Dead rules", tab: "Insights", component: Dead });
catalog.push({
  title: "Unreachable branches",
  tab: "Insights",
  component: Unreachable,
});
catalog.push({
  title: "Semantic duplicates",
  tab: "Insights",
  component: Duplicates,
});
catalog.push({
  title: "Contradictions",
  tab: "Insights",
  component: Conflicts,
});
catalog.push({
  title: "Complexity score",
  tab: "Insights",
  component: Complexity,
});
catalog.push({ title: "Record as test", tab: "Sessions", component: Record });
catalog.push({
  title: "Visual test runner",
  tab: "Sessions",
  component: Runner,
});
catalog.push({
  title: "Mutation testing",
  tab: "Sessions",
  component: Mutants,
});
catalog.push({
  title: "Property testing",
  tab: "Playground",
  component: Properties,
});
catalog.push({ title: "Guided coverage", tab: "Insights", component: Guided });
catalog.push({ title: "Local history", tab: "Rules", component: History });
catalog.push({
  title: "Visual rule diff",
  tab: "Rules",
  component: VisualDiff,
});
catalog.push({ title: "Semantic diff", tab: "Rules", component: Semantic });
catalog.push({
  title: "Shadow evaluation",
  tab: "Playground",
  component: Shadow,
});
catalog.push({ title: "Version impact", tab: "Insights", component: Impact });
catalog.push({ title: "Context chat", tab: "Assistant", component: Chat });
catalog.push({
  title: "Natural language drafts",
  tab: "Assistant",
  component: Draft,
});
catalog.push({
  title: "Root cause analysis",
  tab: "Assistant",
  component: Causes,
});
catalog.push({
  title: "AI performance advisor",
  tab: "Assistant",
  component: Advisor,
});
catalog.push({ title: "AI rule review", tab: "Assistant", component: Review });
catalog.push({ title: "Split workspace", tab: "Overview", component: Desk });
catalog.push({ title: "Theme studio", tab: "Settings", component: Theme });
catalog.push({
  title: "Distributed traces",
  tab: "Timeline",
  component: Distributed,
});
catalog.push({
  title: "Network requests",
  tab: "Timeline",
  component: Network,
});
catalog.push({ title: "Fact providers", tab: "Performance", component: Facts });
catalog.push({ title: "Fact mocking", tab: "Playground", component: Mocks });
catalog.push({
  title: "Environment comparison",
  tab: "Timeline",
  component: Environments,
});
catalog.push({ title: "Share session", tab: "Sessions", component: Share });
catalog.push({ title: "Offline report", tab: "Sessions", component: Report });
catalog.push({ title: "Trace notes", tab: "Debugger", component: Notes });
catalog.push({ title: "GitHub issue", tab: "Sessions", component: Issue });
catalog.push({
  title: "Reproduction playground",
  tab: "Playground",
  component: Repro,
});
catalog.push({ title: "Open in IDE", tab: "Rules", component: Editor });
catalog.push({ title: "Source mapping", tab: "Rules", component: Mapping });
catalog.push({ title: "Rule console", tab: "Debugger", component: Console });
catalog.push({ title: "Decision query", tab: "Timeline", component: Query });
catalog.push({
  title: "Keyboard shortcuts",
  tab: "Settings",
  component: Shortcuts,
});
catalog.push({ title: "Anomaly detection", tab: "Insights", component: Drift });
catalog.push({
  title: "Privacy inspector",
  tab: "Sessions",
  component: Privacy,
});
catalog.push({ title: "Audit timeline", tab: "Timeline", component: Audit });
catalog.push({ title: "CI quality gates", tab: "Insights", component: Gates });
catalog.push({ title: "Decision cinema", tab: "Debugger", component: Cinema });
catalog.push({
  title: "Execution waterfall",
  tab: "Performance",
  component: Cascade,
});
catalog.push({
  title: "Live decision stream",
  tab: "Timeline",
  component: Stream,
});
catalog.push({
  title: "Visual breakpoints",
  tab: "Debugger",
  component: Breakpoints,
});
catalog.push({ title: "Debug lens", tab: "Debugger", component: Lens });
catalog.push({
  title: "Automatic bug hunter",
  tab: "Insights",
  component: Hunter,
});
catalog.push({
  title: "Minimal reproduction",
  tab: "Debugger",
  component: Shrink,
});
catalog.push({
  title: "Decision inconsistencies",
  tab: "Insights",
  component: Inconsistent,
});
catalog.push({
  title: "Suspicious conditions",
  tab: "Insights",
  component: Suspicious,
});
catalog.push({
  title: "Debug recommendations",
  tab: "Debugger",
  component: Recommend,
});
catalog.push({
  title: "Decision universe",
  tab: "Overview",
  component: Universe,
});
catalog.push({ title: "Sankey decisions", tab: "Insights", component: Sankey });
catalog.push({
  title: "Decision sunburst",
  tab: "Insights",
  component: Sunburst,
});
catalog.push({
  title: "Execution calendar",
  tab: "Timeline",
  component: Calendar,
});
catalog.push({
  title: "Decision boundary map",
  tab: "Insights",
  component: BoundaryMap,
});
catalog.push({
  title: "Chaos engineering",
  tab: "Playground",
  component: Chaos,
});
catalog.push({
  title: "Monte Carlo simulation",
  tab: "Playground",
  component: Monte,
});
catalog.push({
  title: "Parallel universe",
  tab: "Playground",
  component: Parallel,
});
catalog.push({
  title: "Traffic simulator",
  tab: "Performance",
  component: Traffic,
});
catalog.push({
  title: "Sensitivity analysis",
  tab: "Insights",
  component: Sensitivity,
});
catalog.push({
  title: "Session filmstrip",
  tab: "Timeline",
  component: Filmstrip,
});
catalog.push({
  title: "Deterministic replay",
  tab: "Debugger",
  component: Deterministic,
});
catalog.push({
  title: "Timeline branching",
  tab: "Timeline",
  component: Forks,
});
catalog.push({
  title: "Cross-session comparison",
  tab: "Sessions",
  component: Cross,
});
catalog.push({
  title: "Bookmark collections",
  tab: "Sessions",
  component: Collections,
});
catalog.push({
  title: "UI decision overlay",
  tab: "Rules",
  component: Overlay,
});
catalog.push({
  title: "Render correlation",
  tab: "Performance",
  component: Renders,
});
catalog.push({
  title: "Interaction recorder",
  tab: "Timeline",
  component: Interactions,
});
catalog.push({
  title: "State dependencies",
  tab: "Rules",
  component: StateLinks,
});
catalog.push({
  title: "Redundant evaluations",
  tab: "Performance",
  component: Redundant,
});
catalog.push({
  title: "CPU sampling",
  tab: "Performance",
  component: Sampling,
});
catalog.push({
  title: "Memory leak investigation",
  tab: "Performance",
  component: Leaks,
});
catalog.push({
  title: "Cache intelligence",
  tab: "Performance",
  component: CacheLab,
});
catalog.push({ title: "Operator costs", tab: "Performance", component: Costs });
catalog.push({
  title: "Optimization preview",
  tab: "Performance",
  component: Reorder,
});
catalog.push({
  title: "Sensitive data flow",
  tab: "Sessions",
  component: Sensitive,
});
catalog.push({
  title: "Permission matrix",
  tab: "Insights",
  component: Permissions,
});
catalog.push({
  title: "Failure behavior",
  tab: "Insights",
  component: Failure,
});
catalog.push({
  title: "Decision integrity",
  tab: "Insights",
  component: Integrity,
});
catalog.push({
  title: "Data retention",
  tab: "Settings",
  component: Retention,
});
catalog.push({
  title: "AI debugging agent",
  tab: "Assistant",
  component: Agent,
});
catalog.push({
  title: "Natural language analytics",
  tab: "Assistant",
  component: Analytics,
});
catalog.push({ title: "AI test gaps", tab: "Assistant", component: Gaps });
catalog.push({
  title: "Decision documentation",
  tab: "Assistant",
  component: Documentation,
});
catalog.push({
  title: "AI fix preview",
  tab: "Assistant",
  component: FixPreview,
});
catalog.push({ title: "Live collaboration", tab: "Sessions", component: Team });
catalog.push({
  title: "Threaded comments",
  tab: "Sessions",
  component: Threads,
});
catalog.push({
  title: "Presentation mode",
  tab: "Debugger",
  component: Present,
});
catalog.push({
  title: "Review workspace",
  tab: "Sessions",
  component: Approvals,
});
catalog.push({
  title: "Plugin marketplace",
  tab: "Settings",
  component: Market,
});
catalog.push({
  title: "Adaptive workspace",
  tab: "Overview",
  component: Adaptive,
});
catalog.push({ title: "Picture in picture", tab: "Overview", component: Pip });
catalog.push({ title: "Timeline scrubber", tab: "Timeline", component: Scrub });
catalog.push({
  title: "Interactive onboarding",
  tab: "Overview",
  component: Guide,
});
catalog.push({
  title: "Business impact dashboard",
  tab: "Insights",
  component: ImpactKpi,
});
catalog.push({
  title: "Rule cost calculator",
  tab: "Performance",
  component: CostEstimate,
});
catalog.push({ title: "Cohort analysis", tab: "Insights", component: Cohorts });
catalog.push({ title: "Decision funnel", tab: "Insights", component: Funnel });
catalog.push({
  title: "Business forecast",
  tab: "Insights",
  component: Forecast,
});
catalog.push({
  title: "Remote debugging hub",
  tab: "Sessions",
  component: Hub,
});
catalog.push({
  title: "Incident investigation",
  tab: "Sessions",
  component: Incident,
});
catalog.push({
  title: "Decision health center",
  tab: "Overview",
  component: Health,
});
