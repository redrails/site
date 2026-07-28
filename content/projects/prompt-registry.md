---
title: Prompt Registry
description: Versioned prompt storage with typed variables, diff review, and one-command rollback. Prompts as deployable artifacts.
stack: [TypeScript, Node, SQLite]
repo: https://github.com/YOUR-USERNAME/prompt-registry
order: 2
---

*This is a sample project. Delete it and add your own `.md` files to
`content/projects/`.*

## The problem

Prompts live in string literals until the day someone needs to know which
version was live last Tuesday. This registry treats prompts like the deployable
artifacts they are.

## What it does

- Stores prompts with semantic versions and typed template variables, so a
  missing variable is a compile-time error rather than a silent `undefined` in
  production.
- Renders diffs between versions for review, because a one-word prompt change
  can be a behavior change.
- Rolls back with one command, which matters most at 2am.

## What I'd tell someone building this

Resist the urge to build a UI first. The CLI-and-library version got adopted
because it slotted into existing workflows; the dashboard came later, once
there was something worth dashboarding.
