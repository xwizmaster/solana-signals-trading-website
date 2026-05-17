import { redirect, notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { DEFAULT_SETTINGS, type ChainCode } from "@/lib/config";
import { TradePanel } from "./TradePanel";

export default async function TradePage({ params }: { params: Promise<{ scanId: string }> }) {
  const { scanId } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = Number(session.user.id);
  const id = Number(scanId);
  if (!Number.isInteger(id)) notFound();
  const scan = await prisma.userScan.findFirst({ where: { id, userId } });
  if (!scan) notFound();
  const chain = scan.chain as ChainCode;
  const buyDefaults = DEFAULT_SETTINGS[chain].buy;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Trade</h1>
        <p className="text-sm text-[color:var(--muted)] mt-1">
          {scan.symbol} <span className="text-[color:var(--muted)]">/ {scan.name}</span> · {chain.toUpperCase()}
        </p>
      </header>
      <TradePanel
        scanId={scan.id}
        chain={chain}
        ca={scan.ca}
        decimals={scan.decimals}
        defaults={{
          slippage: buyDefaults.slippage,
          gas: buyDefaults.gas_price_2,
          presets: [
            buyDefaults.buy_amount_1,
            buyDefaults.buy_amount_2,
            buyDefaults.buy_amount_3,
            buyDefaults.buy_amount_4,
            buyDefaults.buy_amount_5,
          ],
        }}
      />
    </div>
  );
}
