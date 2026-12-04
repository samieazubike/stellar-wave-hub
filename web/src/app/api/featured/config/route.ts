export const dynamic = "force-dynamic";

const DEFAULT_PRICE_XLM = 50;
const DEFAULT_DURATION_DAYS = 30;

export async function GET() {
  const destination = process.env.NEXT_PUBLIC_FEATURED_DESTINATION?.trim() || null;

  if (!destination) {
    return Response.json({ enabled: false });
  }

  const rawPrice = process.env.NEXT_PUBLIC_FEATURED_PRICE_XLM?.trim();
  const price_xlm = rawPrice ? Number(rawPrice) : DEFAULT_PRICE_XLM;

  const rawDays = process.env.FEATURED_DURATION_DAYS?.trim();
  const duration_days = rawDays ? Number(rawDays) : DEFAULT_DURATION_DAYS;

  const network =
    process.env.NEXT_PUBLIC_CONTRACT_NETWORK === "mainnet" ? "mainnet" : "testnet";

  return Response.json({
    enabled: true,
    destination,
    price_xlm,
    duration_days,
    network,
  });
}
