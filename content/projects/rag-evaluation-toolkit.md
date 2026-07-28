---
title: RAG Evaluation Toolkit
description: A pytest-style harness for measuring retrieval quality. Hit-rate, MRR, and answer faithfulness on real query sets.
stack: [Python, pytest, sentence-transformers]
repo: https://github.com/YOUR-USERNAME/rag-eval-toolkit
order: 1
---

*This is a sample project. Delete it and add your own `.md` files to
`content/projects/`.*

## The problem

Retrieval pipelines get tuned by vibes: swap the embedding model, eyeball a few
queries, ship it. This toolkit makes retrieval quality a number you can put in
CI.

## What it does

- Declares eval cases as YAML: a query, the documents that *should* be
  retrieved, and optionally a reference answer.
- Runs your retriever against every case and reports hit-rate@k, MRR, and
  per-case diffs against the last run.
- Fails the build when recall drops past a threshold, exactly like a unit test.

## What I'd tell someone building this

The interesting engineering wasn't the metrics, it was making the harness fast
enough that people actually run it. Caching embeddings between runs took the
suite from minutes to seconds, and that's the difference between a tool that
gets used and a tool that gets bypassed.
