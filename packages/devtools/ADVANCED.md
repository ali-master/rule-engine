# Advanced Rule DevTools

Start in a development build. Open the dock with Alt+R and search by title with Mod+K. Use trusted definitions and synthetic inputs. Experiments run locally unless a transport or assistant is configured. A finite sample describes only tested cases. Run commands from packages/devtools.

### 1. Decision cinema

Debugger → **Decision cinema**. Select a recorded run and press Play. Step back, jump to a node or choose a speed. The illuminated path follows recorded completion order, including group results. Playback is illustrative and does not repeat application calls. Empty traces have no frames.

Verify with `bun run test:unit test/next01.test.tsx`.

### 2. Execution waterfall

Performance → **Execution waterfall**. Select the frame and compare the latest 60 runs with same-page tracedFetch requests on a common time axis. Each bar starts at the observed time and shows inclusive elapsed milliseconds. Fact and mutation offsets require the updated core. A tilde marks older subevents with unknown offsets. Requests omit queries and bodies.

Verify with `bun run test:unit test/next02.test.tsx`.
