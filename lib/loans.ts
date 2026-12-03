import fs from "fs";
import path from "path";

export interface Loan {
  name: string;
  region: string;
  country: string;
  sector: string;
  signatureDate: string | string[];
  amount: number; // Parsed numeric amount
  amountStr: string; // Original string (e.g. "€150,000,000")
  description: string;
}

let cachedLoans: Loan[] | null = null;

/**
 * Reads, parses, and caches the consolidated loans data.
 */
export function getLoans(): Loan[] {
  if (cachedLoans) {
    return cachedLoans;
  }

  // Attempt to resolve file path under data/ or root
  let filePath = path.join(process.cwd(), "data", "loanExport_consolidated.json");
  if (!fs.existsSync(filePath)) {
    filePath = path.join(process.cwd(), "loanExport_consolidated.json");
  }

  if (!fs.existsSync(filePath)) {
    throw new Error(`Data file loanExport_consolidated.json not found at ${filePath}`);
  }

  try {
    const rawData = fs.readFileSync(filePath, "utf8");
    const rawLoans = JSON.parse(rawData) as Record<string, unknown>[];

    // The source export ends with an aggregate row, not a project.
    cachedLoans = rawLoans.filter((item) => item.Name !== "Total").map((item) => {
      const field = (key: string) => typeof item[key] === "string" ? item[key] as string : "";
      const rawAmount = field("Signed Amount");
      // Strip formatting: €150,000,000 -> 150000000. Keep dots for decimal precision if any.
      const cleanAmount = rawAmount.replace(/[^0-9.]/g, "");
      const amount = parseFloat(cleanAmount) || 0;

      return {
        name: field("Name"),
        region: field("Region"),
        country: field("Country or Territory"),
        sector: field("Sector"),
        signatureDate: Array.isArray(item["Signature Date"]) ? item["Signature Date"] as string[] : field("Signature Date"),
        amount: amount,
        amountStr: rawAmount,
        description: field("Description"),
      };
    });

    return cachedLoans!;
  } catch (error) {
    console.error("Error loading or parsing loans data:", error);
    throw error;
  }
}

export interface SectorTotal {
  sector: string;
  totalSignedAmount: number;
}

export function getSectorBreakdown(): SectorTotal[] {
  const totals = new Map<string, number>();
  for (const loan of getLoans()) {
    for (const part of loan.sector.split(";")) {
      const sector = part.trim();
      if (sector) totals.set(sector, (totals.get(sector) ?? 0) + loan.amount);
    }
  }
  // A project in two sectors contributes its full amount to both bars.
  return Array.from(totals, ([sector, totalSignedAmount]) => ({ sector, totalSignedAmount }))
    .sort((a, b) => b.totalSignedAmount - a.totalSignedAmount);
}

export interface YearlyTrend {
  year: number;
  totalSignedAmount: number;
}

export function getYearlyTrend(): YearlyTrend[] {
  const totals = new Map<number, number>();
  for (const loan of getLoans()) {
    const dates = Array.isArray(loan.signatureDate) ? loan.signatureDate : [loan.signatureDate];
    const years = [...new Set(dates.map((date) => Number(date.split("/")[2]))
      .filter((year) => Number.isInteger(year) && year >= 2000 && year <= 2026))];
    for (const year of years) {
      totals.set(year, (totals.get(year) ?? 0) + loan.amount / years.length);
    }
  }
  return Array.from(totals, ([year, totalSignedAmount]) => ({ year, totalSignedAmount }))
    .sort((a, b) => a.year - b.year);
}

export function getTopProjects(): Loan[] {
  return [...getLoans()].sort((a, b) => b.amount - a.amount).slice(0, 10);
}
