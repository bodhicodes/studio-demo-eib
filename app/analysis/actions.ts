"use server";

import { getLoans, Loan } from "../../lib/loans";

// Standard list of English stopwords to ignore in keyword tokenization
const STOPWORDS = new Set([
  "a", "about", "above", "after", "again", "against", "all", "am", "an", "and", "any", "are", 
  "as", "at", "be", "because", "been", "before", "being", "below", "between", "both", "but", "by", 
  "could", "did", "do", "does", "doing", "down", "during", "each", "few", "for", "from", "further", 
  "had", "has", "have", "having", "he", "her", "here", "hers", "him", "himself", "his", "how", "i", 
  "if", "in", "into", "is", "it", "its", "itself", "me", "more", "most", "my", "myself", "no", "nor", 
  "not", "of", "off", "on", "once", "only", "or", "other", "ought", "our", "ours", "ourselves", "out", 
  "over", "own", "same", "she", "should", "so", "some", "such", "than", "that", "the", "their", "theirs", 
  "them", "themselves", "then", "there", "these", "they", "this", "those", "through", "to", "too", 
  "under", "until", "up", "very", "was", "we", "were", "what", "when", "where", "which", "while", 
  "who", "whom", "why", "with", "would", "you", "your", "yours", "yourself", "yourselves",
  "e.g.", "projects", "project", "proposal", "development", "financing", "support"
]);

function mapFormSectorToDbSectors(formSector: string): string[] {
  switch (formSector) {
    case "Renewable generation":
      return ["Energy"];
    case "Grid & storage":
      return ["Energy", "Telecom"];
    case "Carbon removal":
      return ["Energy", "Industry", "Solid waste", "Agriculture, fisheries, forestry"];
    case "Sustainable agriculture":
      return ["Agriculture, fisheries, forestry"];
    default:
      return [formSector];
  }
}

function mapFormRegionToDbRegionKeywords(formRegion: string): string[] {
  switch (formRegion) {
    case "Sub-Saharan Africa":
      return ["Africa", "ACP", "OCT", "South Africa"];
    case "Southeast Asia":
      return ["Asia"];
    case "Latin America":
      return ["Latin America", "Caribbean"];
    case "Europe":
      return ["European Union", "United Kingdom", "EFTA", "Enlargement", "Eastern Europe"];
    default:
      return [formRegion];
  }
}

export async function findComparables(
  region: string,
  sector: string,
  idea: string
): Promise<{ count: number; matches: Loan[] }> {
  try {
    const loans = getLoans();

    // 1. Filter by matching sector
    const dbSectors = mapFormSectorToDbSectors(sector);
    const sectorMatches = loans.filter((loan) => {
      if (!loan.sector) return false;
      const loanSectors = loan.sector.split(";").map((s) => s.trim().toLowerCase());
      return dbSectors.some((ds) => 
        loanSectors.some((ls) => ls.includes(ds.toLowerCase()) || ds.toLowerCase().includes(ls))
      );
    });

    // 2. Filter by region if there are enough matches (at least 5)
    const regionKeywords = mapFormRegionToDbRegionKeywords(region);
    const matchesRegion = (loan: Loan) => {
      const regLower = (loan.region || "").toLowerCase();
      const countryLower = (loan.country || "").toLowerCase();
      return regionKeywords.some(
        (kw) => regLower.includes(kw.toLowerCase()) || countryLower.includes(kw.toLowerCase())
      );
    };

    const regionMatches = sectorMatches.filter(matchesRegion);
    const finalMatches = regionMatches.length >= 5 ? regionMatches : sectorMatches;

    // 3. Relevance scoring based on token overlap with user's idea
    const tokens = idea
      .toLowerCase()
      .replace(/[.,/#!$%^&*;:{}=\-_`~()?"']/g, " ")
      .split(/\s+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 2 && !STOPWORDS.has(t));

    const ranked = finalMatches.map((loan) => {
      let score = 0;
      if (tokens.length > 0) {
        const projectText = `${loan.name} ${loan.description}`.toLowerCase();
        for (const token of tokens) {
          if (projectText.includes(token)) {
            score++;
          }
        }
      }
      return { loan, score };
    });

    // Rank by score descending, then by signed amount descending (as tie-breaker)
    ranked.sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return b.loan.amount - a.loan.amount;
    });

    // Return the top 5-15 most relevant
    const limit = Math.max(5, Math.min(15, ranked.length));
    const matches = ranked.slice(0, limit).map((r) => r.loan);

    return {
      count: finalMatches.length,
      matches,
    };
  } catch (error) {
    console.error("Error in findComparables server action:", error);
    throw new Error("Failed to find comparable projects.");
  }
}
