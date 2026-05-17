"use client";

import { useState } from "react";
import { ScanCard, type ScanCardData } from "@/components/ScanCard";

export default function ScanPage() {
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanCardData | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ address: address.trim() }),
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.error ?? "Scan failed");
        return;
      }
      setResult({
        scanId: data.scanId,
        chain: data.chain,
        ca: data.ca,
        symbol: data.symbol,
        name: data.name,
        price: data.price,
        mcap: data.mcap,
        liq: data.liq,
        decimals: data.decimals,
        pair: data.pair,
        buyTax: data.buyTax,
        sellTax: data.sellTax,
        warnings: data.warnings,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scan failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Token Scanner</h1>
        <p className="text-sm text-[color:var(--muted)] mt-1">
          Paste an EVM (0x…) or Solana (base58) token contract address.
        </p>
      </header>

      <form onSubmit={onSubmit} className="panel p-4 flex gap-3">
        <input
          type="text"
          className="input font-mono"
          placeholder="0x... or 9XyAb..."
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          required
          autoFocus
        />
        <button type="submit" className="btn btn-primary whitespace-nowrap" disabled={loading || !address.trim()}>
          {loading ? "Scanning…" : "Scan"}
        </button>
      </form>

      {error && (
        <div className="panel p-4 border-red-300 text-red-600 dark:border-red-700 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      {result && <ScanCard data={result} />}
    </div>
  );
}
