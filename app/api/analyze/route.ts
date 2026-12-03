import { NextResponse } from "next/server";
import { findComparables } from "../../../lib/comparables";
import type { Loan } from "../../../lib/loans";
import { DemoQuotaError, reserveDemoAnalysis } from "../../../lib/demo-quota";

export const runtime = "nodejs";

const model = "gpt-4o-mini";
const MAX_BODY_BYTES = 20 * 1024;

class InvalidInputError extends Error {}

async function readInput(request: Request): Promise<Record<string, unknown>> {
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) throw new InvalidInputError("Request is too large.");
  if (!request.body) throw new InvalidInputError("A JSON request body is required.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new InvalidInputError("Request is too large.");
    }
    chunks.push(value);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
    return value as Record<string, unknown>;
  } catch {
    throw new InvalidInputError("A valid JSON object is required.");
  }
}

type Schema = Record<string, unknown>;
type SectorCheck = { sectorFit: "aligned" | "mismatch" | "unclear"; reason: string };
type AnalysisStatus = "plausible_fit" | "poor_fit" | "needs_detail";
type RawAssessment = {
  status: AnalysisStatus;
  verdict: string;
  fundingRange: { low: number; high: number; currency: "EUR" } | null;
  comparables: { name: string; country: string; sector: string; signedAmount: string; oneLineWhy: string }[];
  analysis: string;
  nextSteps: string[];
};

const sectorCheckSchema: Schema = {
  name: "sector_check",
  strict: true,
  schema: {
    type: "object",
    properties: {
      sectorFit: { type: "string", enum: ["aligned", "mismatch", "unclear"] },
      reason: { type: "string" },
    },
    required: ["sectorFit", "reason"],
    additionalProperties: false,
  },
};

const assessmentSchema: Schema = {
  name: "eib_assessment",
  strict: true,
  schema: {
    type: "object",
    properties: {
      status: { type: "string", enum: ["plausible_fit", "poor_fit", "needs_detail"] },
      verdict: { type: "string" },
      fundingRange: {
        anyOf: [
          {
            type: "object",
            properties: {
              low: { type: "number" },
              high: { type: "number" },
              currency: { type: "string", enum: ["EUR"] },
            },
            required: ["low", "high", "currency"],
            additionalProperties: false,
          },
          { type: "null" },
        ],
      },
      comparables: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            country: { type: "string" },
            sector: { type: "string" },
            signedAmount: { type: "string" },
            oneLineWhy: { type: "string" },
          },
          required: ["name", "country", "sector", "signedAmount", "oneLineWhy"],
          additionalProperties: false,
        },
      },
      analysis: { type: "string" },
      nextSteps: { type: "array", items: { type: "string" } },
    },
    required: ["status", "verdict", "fundingRange", "comparables", "analysis", "nextSteps"],
    additionalProperties: false,
  },
};

async function structuredResponse<T>(apiKey: string, schema: Schema, system: string, user: string, maxCompletionTokens: number): Promise<T> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [{ role: "system", content: system }, { role: "user", content: user }],
      response_format: { type: "json_schema", json_schema: schema },
      temperature: 0.1,
      max_completion_tokens: maxCompletionTokens,
    }),
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { error?: { code?: string } } | null;
    const code = payload?.error?.code;
    if (code === "api_key_spend_limit_exceeded" || code === "project_spend_limit_exceeded" || code === "organization_spend_limit_exceeded") {
      throw new DemoQuotaError("budget");
    }
    console.error("Analysis API request failed with status", response.status, code);
    throw new Error("The analysis service could not complete this request. Please try again.");
  }
  const data = await response.json() as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("The analysis service returned no result. Please try again.");
  return JSON.parse(content) as T;
}

function validRange(value: RawAssessment["fundingRange"]) {
  return value && Number.isFinite(value.low) && Number.isFinite(value.high) && value.low > 0 && value.high >= value.low && value.currency === "EUR" ? value : null;
}

function verifiedComparables(selected: RawAssessment["comparables"], candidates: Loan[]) {
  const used = new Set<string>();
  return selected.flatMap((item) => {
    const loan = candidates.find((candidate) => candidate.name === item.name && candidate.country === item.country);
    if (!loan || used.has(loan.name)) return [];
    used.add(loan.name);
    return [{ name: loan.name, country: loan.country, sector: loan.sector, signedAmount: loan.amountStr, oneLineWhy: item.oneLineWhy }];
  }).slice(0, 5);
}

export async function POST(request: Request) {
  try {
    const body = await readInput(request);
    const { region, sector, idea } = body;
    if (typeof region !== "string" || typeof sector !== "string" || typeof idea !== "string" || !region.trim() || !sector.trim() || !idea.trim() || region.length > 120 || sector.length > 120 || idea.length > 4000) {
      return NextResponse.json({ error: "Enter a region, sector, and project idea of up to 4,000 characters." }, { status: 400 });
    }
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "OpenAI API key is not configured." }, { status: 500 });
    await reserveDemoAnalysis(request);

    const sectorCheck = await structuredResponse<SectorCheck>(
      apiKey,
      sectorCheckSchema,
      `Check only whether the user's project idea belongs in the selected dataset sector. This is form validation, not a financing or EIB eligibility assessment. Judge the main activity described, not hypothetical future applications. A data center is not sustainable agriculture merely because it uses AI or could hypothetically help farms. If the project type is clear and different from the selected sector, return mismatch. If the idea does not identify a project type, return unclear. Do not infer developer history, project cost, climate impact, or financing eligibility. Give one plain, short reason.`,
      `Selected sector: ${sector}\nProject idea: ${idea}`,
      160,
    );

    if (sectorCheck.sectorFit === "mismatch") {
      return NextResponse.json({
        status: "sector_mismatch",
        verdict: "The project idea and selected sector do not match.",
        fundingRange: null,
        comparables: [],
        matchedProjectCount: 0,
        analysis: `${sectorCheck.reason} No financing assessment was made. The selected sector alone cannot establish whether the project is eligible for EIB financing.`,
        nextSteps: [
          "Select a sector that describes the project itself, then run the screen again.",
          "Add project location, capacity or size, estimated cost, financing structure, and relevant climate measures for a useful assessment.",
        ],
      });
    }
    if (sectorCheck.sectorFit === "unclear") {
      return NextResponse.json({
        status: "needs_detail",
        verdict: "The project type is not clear enough to check against the selected sector.",
        fundingRange: null,
        comparables: [],
        matchedProjectCount: 0,
        analysis: sectorCheck.reason,
        nextSteps: ["Describe what will be built or financed, its approximate scale, and where it will operate, then run the screen again."],
      });
    }

    const hasQuantifiedScale = /(?:[€$£]\s?\d|\b\d[\d,.]*\s?(?:kW|MW|GW|MWh|GWh|million|billion|hectares|kilometres|km|tonnes|homes|beds|vehicles)\b)/i.test(idea);
    if (!hasQuantifiedScale) {
      return NextResponse.json({
        status: "needs_detail",
        verdict: "The project type is clear, but its scale is not quantified.",
        fundingRange: null,
        comparables: [],
        matchedProjectCount: 0,
        analysis: "A comparable-driven funding range would be misleading without a measurable capacity, project cost, or financing amount. No financing assessment was made.",
        nextSteps: ["Add a capacity or size figure, estimated project cost or funding request, and the planned financing structure, then run the screen again."],
      });
    }

    const { count, matches } = findComparables(region, sector, idea);
    if (matches.length === 0) {
      return NextResponse.json({
        status: "no_comparables",
        verdict: "No suitable records were found in the selected sector.",
        fundingRange: null,
        comparables: [],
        matchedProjectCount: 0,
        analysis: "The bundled EIB dataset does not provide a basis for a comparable-driven funding estimate for this selection.",
        nextSteps: ["Check the sector and region, or describe the project more specifically before trying again."],
      });
    }

    const assessment = await structuredResponse<RawAssessment>(
      apiKey,
      assessmentSchema,
      `You are preparing an indicative, dataset-grounded screen, not an EIB decision. The idea's project type has already been checked against the selected sector. Assess fit only from the user's supplied details and the provided EIB project records. Never invent a developer track record, project scale, climate benefit, official EIB policy, or an EIB eligibility decision. If the idea is too vague to support an assessment or funding estimate, use needs_detail and a null fundingRange. If it is a poor fit based on the evidence, use poor_fit and a null fundingRange; do not show a zero range. Use plausible_fit only when the idea has enough detail and the comparables genuinely support it. For plausible_fit, estimate a positive range in absolute EUR, with clear caveats. Select at most 5 real projects from the supplied list; omit weak or unrelated examples. Signed amounts are neither disbursements nor total project costs. Explain the evidence and uncertainty plainly. Recommend corrections to missing information, not a pivot to an unrelated sector.`,
      `Region: ${region}\nSector: ${sector}\nProject idea: ${idea}\n\nCandidate records from the bundled EIB dataset (${count} sector or region matches; ${matches.length} sent for review):\n${matches.map((loan, index) => `${index + 1}. ${loan.name}\nCountry: ${loan.country}\nSector: ${loan.sector}\nSigned amount: ${loan.amountStr}\nDescription: ${loan.description.slice(0, 800)}`).join("\n\n")}`,
      1800,
    );

    if (!assessment || !["plausible_fit", "poor_fit", "needs_detail"].includes(assessment.status) || typeof assessment.verdict !== "string" || typeof assessment.analysis !== "string" || !Array.isArray(assessment.comparables) || !Array.isArray(assessment.nextSteps)) {
      throw new Error("The analysis service returned an invalid result. Please try again.");
    }
    const range = validRange(assessment.fundingRange);
    const status = assessment.status === "plausible_fit" && !range ? "needs_detail" : assessment.status;
    const comparables = status === "needs_detail" ? [] : verifiedComparables(assessment.comparables, matches);
    return NextResponse.json({
      status,
      verdict: assessment.verdict,
      fundingRange: status === "plausible_fit" ? range : null,
      comparables,
      matchedProjectCount: count,
      analysis: assessment.analysis,
      nextSteps: assessment.nextSteps.filter((step) => typeof step === "string" && step.trim()).slice(0, 4),
    });
  } catch (error: unknown) {
    if (error instanceof DemoQuotaError) {
      return NextResponse.json({ error: error.message }, {
        status: error.status,
        headers: error.retryAfter ? { "Retry-After": error.retryAfter } : undefined,
      });
    }
    if (error instanceof InvalidInputError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Error in analyze API route:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Analysis failed. Please try again." }, { status: 502 });
  }
}
