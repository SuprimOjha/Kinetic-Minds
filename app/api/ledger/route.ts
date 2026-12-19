import ledger from "@/data/ledger.json";

export async function GET() {
  return Response.json({
    facts: ledger.facts,
    source: ledger.source,
    sourceUrl: ledger.sourceUrl,
    sourceDateNote: ledger.sourceDateNote,
    verified: false,
  });
}
