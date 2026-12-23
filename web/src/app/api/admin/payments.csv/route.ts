import { GET as getPaymentsCsv } from "../payments-csv/route";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
	return getPaymentsCsv(request);
}
