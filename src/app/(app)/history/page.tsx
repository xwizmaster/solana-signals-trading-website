import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { EXPLORER_TX_LINKS, type ChainCode } from "@/lib/config";

export default async function HistoryPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = Number(session.user.id);

  const txs = await prisma.userTransaction.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Transaction history</h1>
        <p className="text-sm text-[color:var(--muted)] mt-1">Most recent 50 transactions.</p>
      </header>

      <div className="panel p-0 overflow-hidden">
        {txs.length === 0 ? (
          <div className="p-6 text-sm text-[color:var(--muted)] text-center">No transactions yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-zinc-100 dark:bg-zinc-900 text-[color:var(--muted)]">
              <tr>
                <th className="text-left p-3">When</th>
                <th className="text-left p-3">Chain</th>
                <th className="text-left p-3">Type</th>
                <th className="text-left p-3">Token</th>
                <th className="text-right p-3">Amount</th>
                <th className="text-left p-3">Status</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {txs.map((t) => (
                <tr key={t.id} className="border-t border-[color:var(--border)]">
                  <td className="p-3 text-xs text-[color:var(--muted)]">
                    {new Date(t.createdAt).toLocaleString()}
                  </td>
                  <td className="p-3 uppercase text-xs">{t.chain}</td>
                  <td className="p-3">{t.type}</td>
                  <td className="p-3 font-mono text-xs">
                    {t.token.slice(0, 6)}…{t.token.slice(-4)}
                  </td>
                  <td className="p-3 text-right">
                    {t.type === "buy"
                      ? `${t.nativeAmount.toString()}`
                      : t.tokenAmount.toString()}
                  </td>
                  <td className="p-3">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        t.status === "confirmed"
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                          : t.status === "failed"
                            ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                            : "bg-zinc-200 text-zinc-600 dark:bg-zinc-800"
                      }`}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    {t.transactionHash && (
                      <a
                        className="text-xs underline text-[color:var(--muted)]"
                        target="_blank"
                        rel="noopener noreferrer"
                        href={`${EXPLORER_TX_LINKS[t.chain as ChainCode]}${t.transactionHash}`}
                      >
                        explorer ↗
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
