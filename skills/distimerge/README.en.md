# Distimerge — Four Pillars, interpreted through your own experience

[日本語](README.md) · [Release files and notes](https://github.com/optimerge/optimerge-orchestra/releases/tag/distimerge-v0.3.0)

Distimerge v0.3.0 is a free, MIT-licensed skill for reproducible Four Pillars (BaZi) calculations and personal reflection. It asks for your own date of birth, optional birth time, and birth-place IANA time zone. No name, precise address, new account or extra API key is required by Distimerge. Your AI provider's usage limits and fees still apply.

## Choose your AI

| AI | Download / route | Verification |
| --- | --- | --- |
| Claude Code | [Full ZIP](https://github.com/optimerge/optimerge-orchestra/releases/download/distimerge-v0.3.0/distimerge-v0.3.0.zip) / skill folder | Tested in Claude Code and Node.js |
| Claude chat or desktop | Full ZIP | Official import flow documented; this package not tested in the hosted UI |
| Gemini app (web/Mac) | [Chat ZIP](https://github.com/optimerge/optimerge-orchestra/releases/download/distimerge-v0.3.0/distimerge-chat-v0.3.0.zip) | Packaged using supported file types; in-app import untested |
| ChatGPT | Full ZIP or chat ZIP if skill upload is available | Official eligible workspace flow; actual import untested |
| Codex / Gemini CLI / Muse Code | Full skill directory | Official installation methods; package not tested in each agent |
| Meta Muse / other AIs | Repository link or chart with report prompt | Native ZIP import and execution unverified |
| Any AI, offline fallback | [Offline HTML](https://github.com/optimerge/optimerge-orchestra/releases/download/distimerge-v0.3.0/distimerge-offline.html) | Same engine verified in Node and a browser-like JS environment |

**Prompt:** “Use Distimerge to calculate my Four Pillars chart and give me a question for self-reflection.”

### Gemini

Download the chat ZIP. Open [Gemini](https://gemini.google.com/) on web or Mac, choose Customize → Skills → Create → Upload, review the contents and create the skill. Ask for Distimerge or select it with / (or @ in some interfaces). First check the fictional example below. The chat edition requires that the actual environment can execute the bundled JS; otherwise, use the offline calculator. No storage or avatar management in this edition. [Google's transfer guide](https://support.google.com/gemini/answer/18977944?hl=en).

### ChatGPT

Eligible Business, Enterprise, Healthcare and Edu workspaces may offer Plugins → Skills → Add → Upload from your computer. Review the files and scan result. Select the package supported by your interface; availability and execution features vary. If you have no upload option or JavaScript execution, use the offline calculator and paste the chart you choose to share into ChatGPT (including personal chat or dots). [OpenAI's skill guide](https://help.openai.com/en/articles/20001066-skills-in-chatgpt).

### Claude

Enable code execution/file creation in Settings → Capabilities when needed. Open Plugins → Add → Upload plugin (older interface: Customize → Skills → + → Create skill → Upload a skill), upload the full ZIP and try the fictional example. If Node is unavailable, use the offline calculator instead. [Claude's guide](https://support.claude.com/en/articles/12512180-use-skills-in-claude).

### Claude Code, Codex, Gemini CLI, Muse Code

With Node.js 20+ installed, clone and inspect the public repository.

```bash
git clone https://github.com/optimerge/optimerge-orchestra.git
cd optimerge-orchestra
```

Run only the command for your agent; do not overwrite an existing skill without reviewing it.

```bash
# Claude Code
mkdir -p ~/.claude/skills
test ! -e ~/.claude/skills/distimerge && cp -R skills/distimerge ~/.claude/skills/

# Codex
mkdir -p ~/.agents/skills
test ! -e ~/.agents/skills/distimerge && cp -R skills/distimerge ~/.agents/skills/
```

Gemini CLI: `gemini skills install ./skills/distimerge --scope user` (review the consent prompt; check `/skills list`). Muse Code: `muse skills validate ./skills/distimerge`, then `muse skills install ./skills/distimerge --scope user`. Start a new session and invoke Distimerge.

[Codex skill location](https://developers.openai.com/api/reference/cli/) · [Gemini CLI](https://geminicli.com/docs/cli/skills/) · [Muse Code](https://dev.meta.ai/docs/muse-code/extending).

### Meta Muse and other chat agents

Give Muse this README link and ask:

> Inspect Distimerge's README and SKILL.md. Determine whether you can use it without expanding permissions or requiring an extra API key. Test with fictional input (2001-03-15, birth time unknown, Asia/Tokyo). If the engine cannot run, do not guess the result; use the offline calculator.

A native ZIP import UI and live execution in personal Muse have not been verified. Its hosted execution environment is not your local computer. [Muse security/environment overview](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse).

### The offline fallback for any AI

Save the [offline HTML](https://github.com/optimerge/optimerge-orchestra/releases/download/distimerge-v0.3.0/distimerge-offline.html) and open it in your browser. Supply your own date, optional time and time zone; calculate; copy the Japanese AI prompt together with the result (you may ask the AI to respond in English). It performs no network requests or persistent storage. You can also use `node skills/distimerge/scripts/chart.mjs` in your terminal.

Fictional smoke test: 2001-03-15, unknown time, Asia/Tokyo → year 辛巳, month 辛卯, day 丁丑 (also 戊寅 is possible with the 23:00 day-boundary convention); hour unknown. Do not fabricate a chart if a test fails.

## Privacy and limitations

No data is sent to Optimerge. Birth data or calculation results submitted to an AI are disclosed to that AI provider; a chart can reveal birth-date candidates. Storage is opt-in in the full edition, and its local record file is not encrypted. This skill is not for another person's data, medical decisions, fate or future prediction. It separates a rule-based chart from traditional symbolism and the user's confirmed experiences. 57 original tests passed; 12 fictional cases matched the portable Node/browser-like versions including invalid inputs. These tests do not establish predictive validity. True solar time, name analysis, compatibility and image avatars are not yet implemented.

## License and contributions

Distimerge is [MIT](LICENSE); retain notices including [lunar-javascript's MIT notice](assets/lunar-javascript-LICENSE.txt) for the embedded solar-term table. Do not put personal data, birth charts, private chat records or screenshots in Issues. Use synthetic examples; contributions and reproducible corrections are welcome.
