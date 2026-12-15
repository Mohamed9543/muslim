# AI Skills Used for the Redesign

| Skill | Install | Location | Used for |
|---|---|---|---|
| UI UX Pro Max 2.15.0 | `npm i -g ui-ux-pro-max-cli@2.15.0` then `uipro init --ai claude` | global CLI; `noor/.claude/skills/ui-ux-pro-max` (+ brand, design, design-system, ui-styling, slides, banner-design) | Pre-delivery checklist: contrast, 48dp targets, tabular numbers, reduced motion, nav labels |
| Impeccable 4.13.7 | Claude Code plugin; `npx impeccable install` skipped as a duplicate | `~/.claude/plugins/cache/impeccable/…` | Interview, direction seed ("Tunis tiles"), Android playbook, craft floor (no side stripes, eyebrows or emoji icons; one motion moment) |
| Vercel web-design-guidelines, react-native-skills, react-best-practices, composition-patterns | `npx skills add vercel-labs/agent-skills …`; already installed, so the install was skipped | `~/.claude/skills/` | React Native list and render practices, accessibility review |
| React Native best practices (Callstack) | `npx skills add` | `noor/.claude/skills/react-native-best-practices` | Animated and LayoutAnimation usage, Android specifics |
| Superpowers | Claude Code plugin | plugin cache | Verification before completion, systematic debugging (the reader crash) |
| Anthropic example-skills (frontend-design, webapp-testing) | Claude Code plugin | plugin cache | Design direction, browser testing |
| dataviz | built in | — | Juz-tile progress encoding: one sequential hue plus a text label, never colour alone |

None of the requested skills failed to install. The two duplicates were skipped instead of reinstalled.
