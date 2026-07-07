# EIB Portfolio Explorer

## What we're building

A small demo web app for a live AI Studio class. Two screens:

1. **Portfolio Overview** — a stats dashboard over EIB (European Investment Bank)
   climate-finance loan data: investment by recipient, sector breakdown, yearly
   deployment trend.
2. **Analyze an Opportunity** — someone submits a region, sector, and a short
   project idea, and gets back an AI-generated analysis grounded in comparable
   real EIB-financed projects: a realistic funding range, relevant precedents,
   and next steps.

## Why

To show, live, how far you can get with structured real-world data plus a single
well-grounded LLM call — no offline enrichment pipeline, no pre-processing of the
whole dataset. The "analysis" only ever touches a handful of comparable projects
relevant to one submission, at the moment it's asked for.

## Data

Single source of truth: **`loanExport_consolidated.json`** in the project root
(one record per unique EIB-financed project — the `.xlsx` exports aren't needed).
Each record has:

- `Name` — the project/entity name
- `Region` — e.g. "European Union"
- `Country or Territory`
- `Sector` — one sector, or several joined with `"; "` if the project spans more than one
- `Signature Date` — a date string, or an array of date strings if the project was
  signed across multiple financing rounds
- `Signed Amount` — a string like `"€1,000,000"`
- `Description` — free text describing what's being financed

## Design

The full design system — colors, type scale, spacing, component library, and page
mockups — already exists in the `/Design` folder. That's the source of truth for
look and feel; it doesn't need to be recreated, only followed.

## Feature 1: Portfolio Overview

Stat cards (total invested, number of projects, countries covered), a sector
breakdown chart, a yearly deployment trend chart, and a top-recipients list.

## Feature 2: Analyze an Opportunity

A form for region, sector, and project idea. On submit, the app finds comparable
real projects from the dataset (matching sector, then region), and a single LLM
call reads those comparables and produces a grounded analysis — funding range,
the most relevant precedents, and a few next steps. One call, no separate
enrichment step beforehand.
