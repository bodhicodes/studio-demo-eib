import { getLoans } from "../../../../lib/loans";

export const runtime = "nodejs";

const quote = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;

export function GET() {
  const header = ["Name", "Region", "Country or Territory", "Sector", "Signature Date", "Signed Amount (EUR)", "Description"];
  const lines = getLoans().map((loan) => [
    loan.name,
    loan.region,
    loan.country,
    loan.sector,
    Array.isArray(loan.signatureDate) ? loan.signatureDate.join("; ") : loan.signatureDate,
    loan.amount,
    loan.description,
  ].map(quote).join(","));
  const csv = "\uFEFF" + [header.map(quote).join(","), ...lines].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="eib-portfolio.csv"',
    },
  });
}
