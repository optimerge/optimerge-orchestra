---
name: distimerge-chat
description: Distimerge for AI chat — reproducible Four Pillars (BaZi / 四柱推命) calculations and reflective questions from the user's own birth date, time, and time zone. Use explicitly when asked for Distimerge or a Four Pillars chart. Never guess a chart or diagnose health, predict the future, or evaluate another person.
---

# Distimerge — chat edition (v0.3.0)

The original calculation engine is bundled as `calculator.js`, with the same solar-term table. This edition only calculates and explains; it does not manage personal records or portraits. Use the person's language.

## Start a reading
1. Tell the user that the script performs no network requests or file writes, but any birth information typed into this conversation and results read by the AI go to the AI service. Ask if they want to proceed. The user can also calculate offline and selectively share a result; a chart isn't anonymous.
2. Ask only for their own birth date (YYYY-MM-DD), local birth time (HH:MM; unknown is null), and IANA birth-place time zone (e.g., Asia/Tokyo). No names or exact addresses. No other person's data. Consent is required before asking for details.
3. Inspect the bundled script, check availability of a supported JavaScript execution environment (Node.js 20+), and run it on a fictional test input first. Use stdin JSON, not command-line arguments, files, or an online calculator. If unavailable, do not pretend to calculate: ask for the result from the offline HTML or canonical CLI listed in the public README. Do not translate the algorithm into an unverified implementation.

```bash
printf '%s' '{"date":"2001-03-15","time":null,"timeZone":"Asia/Tokyo"}' | node calculator.js --omit-input
```

Expected for the fictional example: year 辛巳, month 辛卯; the midnight day boundary gives 丁丑, and the 23:00 boundary also permits 戊寅. Hour is unknown. If the check fails, stop calculations.

4. Run the same code with the user's explicitly provided values only after permission. Leave the default day boundary comparison on unless the user chooses a documented school. Unknown time remains null; never substitute noon. Include all notices, alternatives and limitations. Request big-luck cycles only if the user asks and chooses direction (do not require gender).

## Explain the result
- Present the calculated chart in a clear table for each meaningful candidate. Preserve traditional labels and distinguish them from ordinary language.
- Explain traditional symbolism separately as a lens for reflection, using `interpretation.md`. Do not assign personality as fact. Ask one concrete reflective question, invite disagreement, and prioritize the person's actual experiences.
- No health, lifespan, fortune, fate, relationship suitability, or future predictions. Calculation accuracy is not evidence that divination predicts outcomes.
- Never save user input or results, send them to a third party, or request other people's birth information. The user can copy a result to another AI themselves.

## If JavaScript execution is unavailable
Use the user's inspected local `distimerge-offline.html` from the release page, or ask them to paste an existing calculated result and explain only that result. Opening local HTML performs no external requests; copying a chart to an AI does disclose that submitted content to the service.

Release and instructions: https://github.com/optimerge/optimerge-orchestra/tree/main/skills/distimerge
