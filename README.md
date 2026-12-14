# The Optimerge Orchestra

A growing library of practical tools, skills, prompts, and examples for **Human OS**: ways to work with several AI assistants without losing track of decisions when you switch between them. Use one assistant as your everyday starting point, hand specialist work to the right tool, and keep the approved project record in Markdown you control.

OpenAI dots is one option for the everyday conversation. Obsidian is one way to work with the Markdown files. Neither is required, and this kit does not automatically sync accounts or services.

## Learn by doing

Practical knowledge should be freely accessible. This library has no paywall and no paid AI courses. Start with your own assistant, try one real task, and share what worked and what did not. We welcome contributions from anywhere. Check claims against original sources, say what you verified yourself, and link to useful material instead of reposting it.

## Start with one task

1. Copy the [setup prompt (Japanese)](PROMPT.md) into your assistant. Start with a fictional project or public information, in a new local folder rather than an existing vault.
2. Give a specialist the [project card](example/projects/demo.md) by hand. Keep [decisions](example/decisions/demo.md), [next actions](example/tasks/next.md), and [unapproved proposals](example/inbox/demo-rev3.md) separate.
3. Have the specialist return the proposed change, its source, and the revision it used. A person approves the change before it becomes part of the project record.
4. Give a different assistant only the latest card. It should be able to state the goal, the last approved decision, and the next action without seeing the chat history.

Read the [Optimerge Journal guide (Japanese)](https://optimerge.net/issues/issue-004/) for the architecture and how to move from a manual handoff to read-only connectors and, later, approved write-back. What connects depends on the service, account, device, and permissions.

## Explore the library

See the [toolkit index](toolkits/README.md) for what is available now and what a useful contribution looks like. This repository includes the setup prompt, Markdown examples and independent skills; it does not ship an automated connector.

- [Distimerge (v0.3.0)](skills/distimerge/README.md) — a free, MIT-licensed skill for reproducible Four Pillars calculations and personal reflection. Local computation; tested with Claude Code. Japanese guide; no extra API key required. See the skill-specific license and limitations.

## Contribute

Start with an [Issue](https://github.com/optimerge/optimerge-orchestra/issues): say what you tried, which tools and access level you used, what did not work, and how to reproduce it with fictional or public information. If you have a small, tested improvement, open a [pull request](https://github.com/optimerge/optimerge-orchestra/pulls) with a link to that Issue and describe how you tested it. The Optimerge owner makes the final decision on what gets merged.

Do not submit private vaults, credentials, secrets, personal information, customer files, or screenshots of private work. For ideas from Instagram, LINE, or elsewhere, credit the original source and link to it. Do not reproduce third-party posts, screenshots, proprietary content, or assets without permission.
