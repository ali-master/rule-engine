# Advanced Rule DevTools

Start in a development build. Open the dock with Alt+R and search by title with Mod+K. Use trusted definitions and synthetic inputs. Experiments run locally unless a transport or assistant is configured. A finite sample describes only tested cases. Run commands from packages/devtools.

### 1. Decision cinema

Debugger → **Decision cinema**. Select a recorded run and press Play. Step back, jump to a node or choose a speed. The illuminated path follows recorded completion order, including group results. Playback is illustrative and does not repeat application calls. Empty traces have no frames.

Verify with `bun run test:unit test/next01.test.tsx`.
