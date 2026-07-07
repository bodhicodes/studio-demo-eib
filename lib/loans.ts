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
    const rawLoans = JSON.parse(rawData);

    cachedLoans = rawLoans.map((item: any) => {
      const rawAmount = item["Signed Amount"] || "";
      // Strip formatting: €150,000,000 -> 150000000. Keep dots for decimal precision if any.
      const cleanAmount = rawAmount.replace(/[^0-9.]/g, "");
      const amount = parseFloat(cleanAmount) || 0;

      return {
        name: item.Name || "",
        region: item.Region || "",
        country: item["Country or Territory"] || "",
        sector: item.Sector || "",
        signatureDate: item["Signature Date"] || "",
        amount: amount,
        amountStr: rawAmount,
        description: item.Description || "",
      };
    });

    return cachedLoans!;
  } catch (error) {
    console.error("Error loading or parsing loans data:", error);
    throw error;
  }
}
