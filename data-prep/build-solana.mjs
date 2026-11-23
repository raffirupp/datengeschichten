/* Solana-Validatoren: Konzentration, Kommission, Credits.
 *
 * Quelle: Solana JSON-RPC (öffentlich, ohne Anmeldung), Methoden getEpochInfo und
 * getVoteAccounts. Ein Abruf pro Lauf, höflich.
 *
 * Schreibt src/data/solana-validators.json. Aufruf: npm run data:solana
 *
 * Die laufend aktualisierte englische Fassung dieser Auswertung steht unter
 * solana.raffaelruppert.de; dieses Skript ist der Schnappschuss für die Story.
 */

import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const RPC = process.env.SOLANA_RPC ?? 'https://api.mainnet-beta.solana.com'
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'solana-validators.json')
const MAX_EPOCH = 1e6 // schützt gegen den u64-Überlaufwert in epochCredits

async function rpc(method) {
  const res = await fetch(RPC, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method }),
  })
  if (!res.ok) throw new Error(`${method}: HTTP ${res.status}`)
  const json = await res.json()
  if (json.error) throw new Error(`${method}: ${JSON.stringify(json.error)}`)
  return json.result
}

const gini = (xs) => {
  const a = [...xs].sort((p, q) => p - q)
  const n = a.length
  const sum = a.reduce((s, v) => s + v, 0)
  if (!n || !sum) return NaN
  const weighted = a.reduce((s, v, i) => s + (i + 1) * v, 0)
  return (2 * weighted) / (n * sum) - (n + 1) / n
}

const nakamoto = (xs, threshold = 1 / 3) => {
  const a = [...xs].sort((p, q) => q - p)
  const total = a.reduce((s, v) => s + v, 0)
  let run = 0
  for (let i = 0; i < a.length; i++) {
    run += a[i]
    if (run / total > threshold) return i + 1
  }
  return a.length
}

const topShare = (xs, n) => {
  const a = [...xs].sort((p, q) => q - p)
  const total = a.reduce((s, v) => s + v, 0)
  return a.slice(0, n).reduce((s, v) => s + v, 0) / total
}

const lorenz = (xs, points = 100) => {
  const a = [...xs].sort((p, q) => p - q)
  const total = a.reduce((s, v) => s + v, 0)
  const out = [[0, 0]]
  let run = 0
  const step = Math.max(1, Math.floor(a.length / points))
  a.forEach((v, i) => {
    run += v
    if (i % step === 0 || i === a.length - 1) {
      out.push([+((i + 1) / a.length).toFixed(5), +(run / total).toFixed(5)])
    }
  })
  return out
}

const quantile = (xs, q) => {
  const a = [...xs].sort((p, v) => p - v)
  const pos = (a.length - 1) * q
  const lo = Math.floor(pos)
  return a[lo] + (a[Math.min(lo + 1, a.length - 1)] - a[lo]) * (pos - lo)
}

const pearson = (xs, ys) => {
  const n = xs.length
  const mx = xs.reduce((s, v) => s + v, 0) / n
  const my = ys.reduce((s, v) => s + v, 0) / n
  let num = 0, dx = 0, dy = 0
  for (let i = 0; i < n; i++) {
    const a = xs[i] - mx, b = ys[i] - my
    num += a * b; dx += a * a; dy += b * b
  }
  return num / Math.sqrt(dx * dy)
}

const info = await rpc('getEpochInfo')
const votes = await rpc('getVoteAccounts')

const rows = []
for (const [status, list] of [['aktiv', votes.current], ['ausgefallen', votes.delinquent]]) {
  for (const v of list) {
    const perEpoch = {}
    for (const e of v.epochCredits ?? []) {
      if (e.length === 3 && e[0] > 0 && e[0] < MAX_EPOCH) perEpoch[e[0]] = e[1] - e[2]
    }
    rows.push({
      node: v.nodePubkey,
      status,
      stake: Number(v.activatedStake ?? 0) / 1e9,
      commission: v.inflationRewardsCommissionBps != null
        ? v.inflationRewardsCommissionBps / 100
        : Number(v.commission ?? 0),
      perEpoch,
    })
  }
}

const epoch = info.epoch
const prev = epoch - 1
const stake = rows.map((r) => r.stake)
const total = stake.reduce((s, v) => s + v, 0)
const nak = nakamoto(stake)

// Kommissionsstufen: sprachneutrale Namen
const tiers = [
  { name: '0%', lo: 0, hi: 0 },
  { name: '0–5%', lo: 0.01, hi: 5 },
  { name: '5–10%', lo: 5.01, hi: 9.99 },
  { name: '10%', lo: 10, hi: 10 },
  { name: '10–100%', lo: 10.01, hi: 99.99 },
  { name: '100%', lo: 100, hi: 100 },
].map((t) => {
  const hit = rows.filter((r) => r.commission >= t.lo && r.commission <= t.hi)
  return {
    name: t.name,
    count: hit.length,
    stakeShare: hit.reduce((s, r) => s + r.stake, 0) / total,
  }
})

// Credits der letzten vollständigen Epoche: roh und je SOL
const withCredits = rows.filter((r) => r.status === 'aktiv' && r.perEpoch[prev] != null && r.stake >= 100)
const perSol = withCredits.map((r) => r.perEpoch[prev] / r.stake)
const median = quantile(perSol, 0.5)
const scatter = withCredits.map((r, i) => ({
  stake: +r.stake.toFixed(1),
  credits: r.perEpoch[prev],
  index: +(perSol[i] / median).toFixed(3),
  commission: r.commission,
}))

const out = {
  meta: {
    source: 'Solana JSON-RPC · getEpochInfo, getVoteAccounts',
    endpoint: RPC,
    fetchedAt: new Date().toISOString(),
    epoch,
    epochCompared: prev,
    epochProgress: info.slotIndex / info.slotsInEpoch,
    note: 'Gezählt werden Vote-Konten, nicht Betreiber. Ein Betreiber kann mehrere führen.',
  },
  kpi: {
    validators: rows.length,
    active: rows.filter((r) => r.status === 'aktiv').length,
    delinquent: rows.filter((r) => r.status === 'ausgefallen').length,
    totalStake: total,
    nakamoto: nak,
    nakamoto50: nakamoto(stake, 0.5),
    superminorityShare: topShare(stake, nak),
    gini: gini(stake),
    top10: topShare(stake, 10),
    top20: topShare(stake, 20),
    top100: topShare(stake, 100),
    medianStake: quantile(stake, 0.5),
    commissionMedian: quantile(rows.map((r) => r.commission), 0.5),
    commissionMean: rows.reduce((s, r) => s + r.commission, 0) / rows.length,
    commissionWeighted: rows.reduce((s, r) => s + r.commission * r.stake, 0) / total,
    creditsStakeCorrelation: pearson(withCredits.map((r) => r.stake), withCredits.map((r) => r.perEpoch[prev])),
    belowIndex90: scatter.filter((s) => s.index < 0.9).length,
    scatterN: scatter.length,
  },
  lorenz: lorenz(stake),
  tiers,
  top: [...rows].sort((a, b) => b.stake - a.stake).slice(0, 20).map((r, i, arr) => ({
    node: r.node,
    rank: i + 1,
    share: r.stake / total,
    cumulative: arr.slice(0, i + 1).reduce((s, x) => s + x.stake, 0) / total,
    commission: r.commission,
  })),
  scatter,
}

writeFileSync(OUT, JSON.stringify(out))
console.log(
  `Epoche ${epoch} (${Math.round(out.meta.epochProgress * 100)} % durch) · ` +
  `${out.kpi.active} aktiv, ${out.kpi.delinquent} ausgefallen · Nakamoto ${nak} · ` +
  `Gini ${out.kpi.gini.toFixed(3)} · r(Stake, Credits) = ${out.kpi.creditsStakeCorrelation.toFixed(3)}`,
)
console.log(`geschrieben: ${OUT}`)
