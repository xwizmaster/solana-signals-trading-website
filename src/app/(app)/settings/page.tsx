"use client";

import { useEffect, useState } from "react";
import {
  CHAIN_DISPLAY_NAME,
  CHAIN_NATIVE_SYMBOL,
  SUPPORTED_CHAINS,
  type ChainCode,
} from "@/lib/config";

type Row = {
  chain: ChainCode;
  actionType: "buy" | "sell";
  values: {
    slippage: number;
    gasPrice1: number;
    gasPrice2: number;
    gasPrice3: number;
    buyAmount1: number;
    buyAmount2: number;
    buyAmount3: number;
    buyAmount4: number;
    buyAmount5: number;
  };
};

export default function SettingsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [chain, setChain] = useState<ChainCode>("eth");

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => setRows(d.settings ?? []))
      .finally(() => setLoading(false));
  }, []);

  function update(chain: ChainCode, action: "buy" | "sell", key: keyof Row["values"], value: number) {
    setRows((prev) =>
      prev.map((r) =>
        r.chain === chain && r.actionType === action ? { ...r, values: { ...r.values, [key]: value } } : r,
      ),
    );
  }

  async function save(r: Row) {
    const k = `${r.chain}:${r.actionType}`;
    setSavingKey(k);
    try {
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chain: r.chain, actionType: r.actionType, ...r.values }),
      });
    } finally {
      setSavingKey(null);
    }
  }

  const filtered = rows.filter((r) => r.chain === chain);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-[color:var(--muted)] mt-1">
          Per-chain defaults for slippage, gas tiers, and buy presets. Used as initial values when trading.
        </p>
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

      {loading ? (
        <div className="panel p-4 text-sm text-[color:var(--muted)]">Loading…</div>
      ) : (
        filtered.map((r) => {
          const k = `${r.chain}:${r.actionType}`;
          const isGwei = r.chain !== "sol";
          return (
            <div key={k} className="panel p-5 space-y-4">
              <h2 className="font-medium uppercase text-sm tracking-wide">
                {r.actionType} · {CHAIN_DISPLAY_NAME[r.chain]}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Field
                  label="Slippage (%)"
                  value={r.values.slippage}
                  onChange={(v) => update(r.chain, r.actionType, "slippage", v)}
                />
                <Field
                  label={`Gas low (${isGwei ? "gwei" : CHAIN_NATIVE_SYMBOL[r.chain]})`}
                  value={r.values.gasPrice1}
                  onChange={(v) => update(r.chain, r.actionType, "gasPrice1", v)}
                />
                <Field
                  label={`Gas med (${isGwei ? "gwei" : CHAIN_NATIVE_SYMBOL[r.chain]})`}
                  value={r.values.gasPrice2}
                  onChange={(v) => update(r.chain, r.actionType, "gasPrice2", v)}
                />
                <Field
                  label={`Gas hi (${isGwei ? "gwei" : CHAIN_NATIVE_SYMBOL[r.chain]})`}
                  value={r.values.gasPrice3}
                  onChange={(v) => update(r.chain, r.actionType, "gasPrice3", v)}
                />
              </div>
              {r.actionType === "buy" && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[
                    ["buyAmount1", r.values.buyAmount1],
                    ["buyAmount2", r.values.buyAmount2],
                    ["buyAmount3", r.values.buyAmount3],
                    ["buyAmount4", r.values.buyAmount4],
                    ["buyAmount5", r.values.buyAmount5],
                  ].map(([k, v], i) => (
                    <Field
                      key={k as string}
                      label={`Preset ${i + 1} (${CHAIN_NATIVE_SYMBOL[r.chain]})`}
                      value={v as number}
                      onChange={(val) => update(r.chain, r.actionType, k as keyof Row["values"], val)}
                    />
                  ))}
                </div>
              )}
              <div className="flex justify-end">
                <button className="btn btn-primary text-sm" disabled={savingKey === k} onClick={() => save(r)}>
                  {savingKey === k ? "Saving…" : "Save"}
                </button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <input
        type="number"
        step="any"
        min={0}
        className="input"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
