import { createDevtools } from "../src/mount";
import { receiveRuns, frameChannel } from "../src/bridge";
const tools = createDevtools({
  panel: { mode: "standalone" },
  discovery: { automatic: false },
  recording: { captureInputs: true, captureOutputs: true },
});
const channel = new BroadcastChannel(frameChannel);
const off = receiveRuns(tools, channel, () =>
  tools.notify("Unsupported session"),
);
window.addEventListener(
  "pagehide",
  () => {
    off();
    channel.close();
    tools.destroy();
  },
  { once: true },
);
