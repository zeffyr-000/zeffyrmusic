# CLAUDE.md — Zeffyr Music

> Entry point for **Claude Code**. The detailed conventions live in **[`AGENTS.md`](AGENTS.md)** — read it first.

## Source of Truth

**[`AGENTS.md`](AGENTS.md)** is the single source of truth for architecture, rules, and patterns
(tech stack, stores vs services, signals, SSR safety, CSS critical rules, testing, etc.).
Read it before any code change. `llms.txt` is a condensed variant for other LLM tooling.

Before any CSS change, read the `css-critical-rules` skill: breaking its rules breaks the YouTube player.

## Hooks (`.claude/settings.json`)

`PostToolUse` on `Edit|Write|MultiEdit` runs `prettier --write` then `eslint --fix`
on the touched `*.{ts,html,scss,css,json,md}` file.
