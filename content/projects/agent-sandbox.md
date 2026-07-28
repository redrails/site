---
title: Local Agent Sandbox
description: A containerized environment for running LLM agents against real tools with recorded, replayable transcripts.
stack: [Python, Docker, FastAPI]
repo: https://github.com/YOUR-USERNAME/agent-sandbox
order: 3
---

*This is a sample project. Delete it and add your own `.md` files to
`content/projects/`.*

## The problem

Testing an agent that can run shell commands means either mocking everything
(and testing nothing) or letting it loose on your machine (and regretting it).

## What it does

- Spins up a disposable container per agent run, with the tool surface the
  agent will have in production.
- Records every tool call and result as a transcript that can be replayed
  deterministically, turning a flaky agent bug into a reproducible test case.
- Ships a small FastAPI control plane so eval harnesses can drive runs
  programmatically.

## What I'd tell someone building this

Transcript replay was the feature that justified the whole project. Live agent
runs are non-deterministic by nature; being able to freeze one and step through
it changed debugging from archaeology into engineering.
