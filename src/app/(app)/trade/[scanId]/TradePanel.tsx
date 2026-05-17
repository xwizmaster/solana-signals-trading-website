"use client";

import { useState } from "react";
import { CHAIN_NATIVE_SYMBOL, EXPLORER_TX_LINKS, type ChainCode } from "@/lib/config";

export type TradePanelProps = {
  scanId: number;
  chain: ChainCode;
  ca: string;
  decimals: number;
  defaults: {
    slippage: number;
    gas: number;
    presets: number[];
  };
};

type ResultPerWallet = {
  walletId: number;
  address: string;
  success: boolean;
  txHash?: string | null;
  error?: string;
};

export function TradePanel({ scanId, chain, decimals, defaults }: TradePanelProps) {
  const native = CHAIN_NATIVE_SYMBOL[chain];
  const [tab, setTab] = useState<"buy" | "sell">("buy");
  const [amount, setAmount] = useState(defaults.presets[0]?.toString() ?? "0.01");
  const [slippage, setSlippage] = useState(defaults.slippage);
  const [gas, setGas] = useState(defaults.gas);
  const [pending, setPending] = useState(false);
  const [results, setResults] = useState<ResultPerWallet[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function execute() {
    setError(null);
    setResults([]);
    setPending(true);
    try {
      const body =
        tab === "buy"
          ? { scanId, chain, amount: Number(amount), slippagePct: slippage, gasPrice: gas }
          : {
              scanId,
              chain,
              amountRaw: bigIntFromHuman(amount, decimals),
              slippagePct: slippage,
              gasPrice: gas,
            };
      const res = await fetch(`/api/trade/${tab}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!data.ok && !data.perWallet) {
        setError(data.error ?? "Trade failed");
        return;
      }
      setResults(data.perWallet ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Trade failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="panel p-2 flex gap-1">
        <button
          className={`btn flex-1 ${tab === "buy" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => setTab("buy")}
        >
          Buy
        </button>
        <button
          className={`btn flex-1 ${tab === "sell" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => setTab("sell")}
        >
          Sell
        </button>
      </div>

      <div className="panel p-5 space-y-4">
        <div>
          <label className="label">Amount {tab === "buy" ? `(${native})` : "(tokens)"}</label>
          <div className="flex gap-2">
            <input
              type="number"
              step="any"
              min="0"
              className="input font-mono"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          {tab === "buy" && (
            <div className="flex gap-2 mt-2 flex-wrap">
              {defaults.presets.map((p) => (
                <button
                  key={p}
                  className="btn btn-secondary text-xs"
                  onClick={() => setAmount(String(p))}
                  type="button"
                >
                  {p} {native}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Slippage (%)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="100"
              className="input"
              value={slippage}
              onChange={(e) => setSlippage(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="label">{chain === "sol" ? "Priority (SOL)" : "Max Gas (gwei)"}</label>
            <input
              type="number"
              step="any"
              min="0"
              className="input"
              value={gas}
              onChange={(e) => setGas(Number(e.target.value))}
            />
          </div>
        </div>

        <button
          className={`btn w-full ${tab === "buy" ? "btn-primary" : "btn-danger"}`}
          disabled={pending || !amount || Number(amount) <= 0}
          onClick={execute}
        >
          {pending ? "Submitting…" : `${tab === "buy" ? "Buy" : "Sell"} ${amount} ${tab === "buy" ? native : "tokens"}`}
        </button>

        {error && <p className="text-sm text-red-500">{error}</p>}

        {results.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-[color:var(--border)]">
            <h4 className="text-sm font-medium">Per-wallet result</h4>
            <ul className="space-y-1 text-sm">
              {results.map((r) => (
                <li key={r.walletId} className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs">
                    {r.address.slice(0, 6)}…{r.address.slice(-4)}
                  </span>
                  {r.success && r.txHash ? (
                    <a
                      className="text-emerald-600 dark:text-emerald-400 text-xs underline"
                      href={`${EXPLORER_TX_LINKS[chain]}${r.txHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      success ↗
                    </a>
                  ) : (
                    <span className="text-red-500 text-xs truncate max-w-[60%]">{r.error ?? "failed"}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function bigIntFromHuman(input: string, decimals: number): string {
  const [whole, frac = ""] = input.split(".");
  const wholeBig = BigInt(whole || "0");
  const fracPadded = (frac + "0".repeat(decimals)).slice(0, decimals);
  const fracBig = fracPadded ? BigInt(fracPadded) : BigInt(0);
  return (wholeBig * BigInt(10) ** BigInt(decimals) + fracBig).toString();
}
