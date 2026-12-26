"use client";
import { useEffect } from "react";
import { createDevtools } from "./mount";
import type { DevtoolsConfig } from "./mount";
const defaults: DevtoolsConfig = {};
export function RuleDevtools({
  config = defaults,
}: { config?: DevtoolsConfig } = {}) {
  useEffect(() => {
    const tools = createDevtools(config);
    return () => {
      queueMicrotask(tools.destroy);
    };
  }, [config]);
  return null;
}
