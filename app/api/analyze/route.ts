import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { region, sector, idea, comparables } = await request.json();

    if (!idea) {
      return NextResponse.json({ error: "Project idea is required." }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "OpenAI API key is not configured." }, { status: 500 });
    }

    // Format comparable EIB loans for the LLM
    const comparablesDetails = comparables && comparables.length > 0
      ? comparables.map((c: any, idx: number) => {
          return `Comparable Project #${idx + 1}:
Name: ${c.name}
Country: ${c.country}
Sector: ${c.sector}
Signed Amount: ${c.amountStr}
Description: ${c.description}
`;
        }).join("\n---\n\n")
      : "No comparable projects found.";

    // Enforce strict output schema via OpenAI Structured Outputs
    const responseSchema = {
      name: "eib_analysis",
      strict: true,
      schema: {
        type: "object",
        properties: {
          verdict: {
            type: "string",
            description: "A concise strategic investment verdict or recommendation (1-2 sentences)."
          },
          fundingRange: {
            type: "object",
            properties: {
              low: {
                type: "number",
                description: "Suggested low-end funding range in EUR (numeric value, e.g. 15000000)."
              },
              high: {
                type: "number",
                description: "Suggested high-end funding range in EUR (numeric value, e.g. 50000000)."
              },
              currency: {
                type: "string",
                enum: ["EUR"],
                description: "Must be EUR."
              }
            },
            required: ["low", "high", "currency"],
            additionalProperties: false
          },
          comparables: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                country: { type: "string" },
                sector: { type: "string" },
                signedAmount: { type: "string", description: "Formatted amount in EUR, e.g., €15,000,000" },
                oneLineWhy: { type: "string", description: "One sentence explaining why this is a good comparable for the proposed project." }
              },
              required: ["name", "country", "sector", "signedAmount", "oneLineWhy"],
              additionalProperties: false
            },
            description: "Reranked subset of the provided comparable projects indicating their relevance."
          },
          analysis: {
            type: "string",
            description: "Detailed strategic analysis of the project proposal in relation to EIB precedents and typical risks."
          },
          nextSteps: {
            type: "array",
            items: { type: "string" },
            description: "List of concrete next steps for the project developer."
          }
        },
        required: ["verdict", "fundingRange", "comparables", "analysis", "nextSteps"],
        additionalProperties: false
      }
    };

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-4o-mini", // Fast, accurate, and cost-effective with strict JSON schema support
        messages: [
          {
            role: "system",
            content: "You are a senior investment officer at the European Investment Bank (EIB). You specialize in evaluating climate-finance and sustainable infrastructure projects.\n\nAnalyze the user's project proposal in the context of the provided real-world EIB comparable projects.\n\nProvide a realistic funding range in EUR (guided by the comparables), a strategic investment verdict, select the best comparables (explaining why they are relevant), a detailed analysis of precedents/risks, and concrete next steps.\n\nYou MUST respond with a JSON object that strictly adheres to the requested schema."
          },
          {
            role: "user",
            content: `User Submission:
Region: ${region}
Sector: ${sector}
Project Idea: ${idea}

Real-world EIB comparable projects:
${comparablesDetails}`
          }
        ],
        response_format: {
          type: "json_schema",
          json_schema: responseSchema
        },
        temperature: 0.2
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI API call failed:", errorText);
      return NextResponse.json({ error: "OpenAI API call failed." }, { status: response.status });
    }

    const data = await response.json();
    const resultString = data.choices?.[0]?.message?.content;
    if (!resultString) {
      return NextResponse.json({ error: "No content returned from OpenAI." }, { status: 500 });
    }

    const parsedResult = JSON.parse(resultString);
    return NextResponse.json(parsedResult);
  } catch (error: any) {
    console.error("Error in analyze API route:", error);
    return NextResponse.json({ error: error.message || "Internal server error." }, { status: 500 });
  }
}
