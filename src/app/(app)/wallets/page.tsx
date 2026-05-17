"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CHAIN_DISPLAY_NAME,
  CHAIN_NATIVE_DECIMALS,
  CHAIN_NATIVE_SYMBOL,
  EXPLORER_ADDRESS_LINKS,
  MAX_WALLETS_PER_CHAIN,
  SUPPORTED_CHAINS,
  type ChainCode,
} from "@/lib/config";

type Wallet = {
  id: number;
  chain: ChainCode;
  address: string;
  walletName: string | null;
  isActive: boolean;
  createdAt: string;
  balance: string | null;
};

function formatNative(raw: string | null, chain: ChainCode): string {
  if (raw == null) return "—";
  try {
    const big = BigInt(raw.startsWith("0x") ? raw : raw);
    const dec = CHAIN_NATIVE_DECIMALS[chain];
    const scale = BigInt(10) ** BigInt(dec);
    const whole = big / scale;
    const frac = big % scale;
    const fracStr = frac.toString().padStart(dec, "0").slice(0, 4);
    return `${whole}.${fracStr} ${CHAIN_NATIVE_SYMBOL[chain]}`;
  } catch {
    return raw;
  }
}

function shortAddr(a: string) {
  return a.length > 12 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a;
}

export default function WalletsPage() {
  const [chain, setChain] = useState<ChainCode>("eth");
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/wallets?chain=${chain}`);
      const data = await res.json();
      setWallets(data.wallets ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [chain]);

  useEffect(() => {
    load();
  }, [load]);

  async function createWallet(opts: { importPrivateKey?: string } = {}) {
    setError(null);
    const res = await fetch("/api/wallets", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chain, ...opts }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Could not create wallet");
      return;
    }
    load();
  }

  async function toggleActive(w: Wallet) {
    await fetch(`/api/wallets/${w.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ isActive: !w.isActive }),
    });
    load();
  }

  async function rename(w: Wallet) {
    const newName = window.prompt("New wallet name", w.walletName ?? "");
    if (!newName) return;
    await fetch(`/api/wallets/${w.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ walletName: newName.slice(0, 16) }),
    });
    load();
  }

  async function remove(w: Wallet) {
    if (
      !window.confirm(
        `Delete wallet ${shortAddr(w.address)}?\nAny funds will be lost unless you have backed up the key. This cannot be undone.`,
      )
    ) {
      return;
    }
    await fetch(`/api/wallets/${w.id}`, { method: "DELETE" });
    load();
  }

  async function importExisting() {
    const pk = window.prompt(`Paste ${chain.toUpperCase()} private key`);
    if (!pk) return;
    await createWallet({ importPrivateKey: pk.trim() });
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <header className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Wallets</h1>
          <p className="text-sm text-[color:var(--muted)] mt-1">
            Up to {MAX_WALLETS_PER_CHAIN} wallets per chain. Private keys are encrypted with AES-256-GCM.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-secondary" onClick={importExisting} disabled={loading}>
            Import key
          </button>
          <button className="btn btn-primary" onClick={() => createWallet()} disabled={loading || wallets.length >= MAX_WALLETS_PER_CHAIN}>
            + Generate
          </button>
        </div>
      </header>

      <div className="flex gap-2 flex-wrap">
        {SUPPORTED_CHAINS.map((c) => (
          <button
            key={c}
            className={`btn ${chain === c ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setChain(c)}
          >
            {CHAIN_DISPLAY_NAME[c]}
          </button>
        ))}
      </div>

      {error && (
        <div className="panel p-4 border-red-300 text-red-600 dark:border-red-700 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="panel p-0 overflow-hidden">
        {loading ? (
          <div className="p-4 text-sm text-[color:var(--muted)]">Loading…</div>
        ) : wallets.length === 0 ? (
          <div className="p-6 text-sm text-[color:var(--muted)] text-center">
            No wallets on {CHAIN_DISPLAY_NAME[chain]} yet.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-zinc-100 dark:bg-zinc-900 text-[color:var(--muted)]">
              <tr>
                <th className="text-left p-3">Name</th>
                <th className="text-left p-3">Address</th>
                <th className="text-right p-3">Balance</th>
                <th className="text-left p-3">Status</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {wallets.map((w) => (
                <tr key={w.id} className="border-t border-[color:var(--border)]">
                  <td className="p-3 font-medium">{w.walletName ?? "—"}</td>
                  <td className="p-3 font-mono text-xs">
                    <a
                      className="hover:underline"
                      target="_blank"
                      rel="noopener noreferrer"
                      href={`${EXPLORER_ADDRESS_LINKS[w.chain]}${w.address}`}
                    >
                      {shortAddr(w.address)}
                    </a>
                  </td>
                  <td className="p-3 text-right">{formatNative(w.balance, w.chain)}</td>
                  <td className="p-3">
                    <button
                      onClick={() => toggleActive(w)}
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        w.isActive
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                          : "bg-zinc-200 text-zinc-600 dark:bg-zinc-800"
                      }`}
                    >
                      {w.isActive ? "active" : "inactive"}
                    </button>
                  </td>
                  <td className="p-3 text-right whitespace-nowrap">
                    <button className="text-xs underline text-[color:var(--muted)] mr-3" onClick={() => rename(w)}>
                      rename
                    </button>
                    <button className="text-xs underline text-red-600" onClick={() => remove(w)}>
                      delete
                    </button>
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
