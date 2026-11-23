import { Link } from 'react-router-dom'
import data from '../../data/solana-validators.json'
import { colorsFor } from '../../lib/categoryColors.js'

/* Datenfarben dieser Story (bewusst nicht die Markenfarben der Rubriken):
   Tinte trägt den Normalfall, Petrol die hervorgehobene Gruppe. Abstand geprüft
   gegen Weiß, auch für Farbfehlsichtigkeit. */
const INK = 'var(--color-ink)'
const HI = '#1C5D57'

const de = (n, d = 0) =>
  new Intl.NumberFormat('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n)
const pct = (n, d = 1) => de(n * 100, d) + ' %'
const short = (n) => (n >= 1e6 ? de(n / 1e6, 1) + ' Mio.' : n >= 1e3 ? de(n / 1e3, 0) + ' Tsd.' : de(n, 0))
/* Credits gehen bis in die Billionen, deshalb eine eigene, kurze Schreibweise */
const big = (n) =>
  n >= 1e12 ? de(n / 1e12, 0) + ' Bio.' : n >= 1e9 ? de(n / 1e9, 0) + ' Mrd.' : n >= 1e6 ? de(n / 1e6, 0) + ' Mio.' : de(n)

function Figure({ kicker, note, children }) {
  return (
    <figure style={{ margin: '0' }}>
      <figcaption
        style={{
          fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '.12em',
          textTransform: 'uppercase', color: 'var(--color-muted)', marginBottom: '14px',
        }}
      >
        {kicker}
      </figcaption>
      {children}
      {note && (
        <p
          style={{
            fontFamily: 'var(--font-mono)', fontSize: '12px', lineHeight: 1.6,
            color: 'var(--color-muted)', margin: '14px 0 0', maxWidth: '68ch',
          }}
        >
          {note}
        </p>
      )}
    </figure>
  )
}

/* 1. Ein Balken, zwei Gruppen: die Sperrminorität gegen alle anderen */
function SuperminorityBar({ kpi }) {
  const W = 760, H = 112, L = 0, R = 0, top = 34
  const share = kpi.superminorityShare
  const bar = 44
  const x = (v) => L + v * (W - L - R)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }}
      role="img" aria-label="Anteil der Sperrminorität am gesamten Stake">
      <rect x={x(0)} y={top} width={x(1)} height={bar} fill={INK} opacity=".12" />
      <rect x={x(0)} y={top} width={x(share)} height={bar} fill={HI} />
      <line x1={x(1 / 3)} x2={x(1 / 3)} y1={top - 14} y2={top + bar + 10} stroke="var(--color-ink)" strokeWidth="1.5" />
      <text x={x(1 / 3) + 7} y={top - 18} fontFamily="var(--font-mono)" fontSize="11.5" fill="var(--color-ink)">
        ein Drittel
      </text>
      <text x={x(0) + 12} y={top + bar / 2 + 5} fontFamily="var(--font-mono)" fontSize="13" fill="#fff">
        {kpi.nakamoto} Validatoren · {pct(share)}
      </text>
      <text x={x(share) + 12} y={top + bar / 2 + 5} fontFamily="var(--font-mono)" fontSize="13" fill="var(--color-muted)">
        die übrigen {de(kpi.validators - kpi.nakamoto)}
      </text>
    </svg>
  )
}

/* 2. Lorenz-Kurve */
function LorenzChart({ points, kpi }) {
  const W = 760, H = 420, m = { t: 20, r: 20, b: 42, l: 50 }
  const x = (v) => m.l + v * (W - m.l - m.r)
  const y = (v) => H - m.b - v * (H - m.t - m.b)
  const path = points.map(([a, b], i) => `${i ? 'L' : 'M'}${x(a).toFixed(1)},${y(b).toFixed(1)}`).join('')
  const at90 = points.reduce((best, p) => (Math.abs(p[0] - 0.9) < Math.abs(best[0] - 0.9) ? p : best))
  const ticks = [0, 0.25, 0.5, 0.75, 1]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }}
      role="img" aria-label="Lorenz-Kurve der Stake-Verteilung">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} stroke="var(--color-rule)" />
          <text x={m.l - 10} y={y(t) + 4} textAnchor="end" fontFamily="var(--font-mono)" fontSize="11" fill="var(--color-muted)">
            {pct(t, 0)}
          </text>
          <text x={x(t)} y={H - m.b + 20} textAnchor="middle" fontFamily="var(--font-mono)" fontSize="11" fill="var(--color-muted)">
            {pct(t, 0)}
          </text>
        </g>
      ))}
      <line x1={x(0)} y1={y(0)} x2={x(1)} y2={y(1)} stroke="var(--color-ink)" strokeWidth="1" strokeDasharray="3 4" opacity=".4" />
      <text x={x(0.33)} y={y(0.33) - 9} fontFamily="var(--font-sans)" fontSize="12.5" fill="var(--color-muted)"
        transform={`rotate(-25 ${x(0.33)} ${y(0.33) - 9})`}>
        wenn alle gleich viel hielten
      </text>
      <path d={`${path}L${x(1)},${y(0)}Z`} fill={HI} opacity=".08" />
      <path d={path} fill="none" stroke={HI} strokeWidth="2" strokeLinejoin="round" />
      <line x1={x(0.9)} x2={x(0.9)} y1={y(at90[1])} y2={y(1)} stroke="var(--color-ink)" strokeDasharray="2 3" opacity=".5" />
      <circle cx={x(0.9)} cy={y(at90[1])} r="4.5" fill={HI} />
      <text x={x(0.9) - 14} y={y(0.88)} textAnchor="end" fontFamily="var(--font-sans)" fontSize="13.5" fill="var(--color-ink)">
        Das größte Zehntel hält {pct(1 - at90[1], 0)}
      </text>
      <text x={m.l} y={H - 6} fontFamily="var(--font-mono)" fontSize="10.5" fill="var(--color-muted)">
        Validatoren, vom kleinsten zum größten
      </text>
      <text x={W - m.r} y={H - 6} textAnchor="end" fontFamily="var(--font-mono)" fontSize="10.5" fill="var(--color-muted)">
        Gini {de(kpi.gini, 3)}
      </text>
    </svg>
  )
}

/* 3. Kommission: Köpfe gegen Kapital */
function TierChart({ tiers, mode }) {
  const W = 380, rh = 36, m = { t: 10, r: 72, b: 10, l: 66 }
  const H = m.t + tiers.length * rh + m.b
  const value = (t) => (mode === 'count' ? t.count : t.stakeShare)
  const max = Math.max(...tiers.map(value))
  const x = (v) => m.l + (v / max) * (W - m.l - m.r)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }}
      role="img" aria-label={mode === 'count' ? 'Validatoren je Kommissionsstufe' : 'Stake-Anteil je Kommissionsstufe'}>
      {tiers.map((t, i) => {
        const hi = t.name === '100%'
        const y = m.t + i * rh
        return (
          <g key={t.name}>
            <rect x={m.l} y={y + 6} width={Math.max(1.5, x(value(t)) - m.l)} height={rh - 16}
              fill={hi ? HI : INK} opacity={hi ? 1 : 0.2} />
            <text x={m.l - 9} y={y + rh / 2 + 1} textAnchor="end" fontFamily="var(--font-mono)" fontSize="11" fill="var(--color-muted)">
              {t.name}
            </text>
            <text x={x(value(t)) + 9} y={y + rh / 2 + 1} fontFamily="var(--font-mono)" fontSize="11.5"
              fill={hi ? HI : 'var(--color-ink)'}>
              {mode === 'count' ? de(t.count) : pct(t.stakeShare)}
            </text>
          </g>
        )
      })}
      <line x1={m.l} x2={m.l} y1={m.t} y2={H - m.b} stroke="var(--color-rule)" />
    </svg>
  )
}

/* 4. Die Pointe: rohe Credits sind nur der Stake in anderer Schreibweise */
function CreditsScatter({ scatter, kpi }) {
  const W = 760, H = 430, m = { t: 22, r: 26, b: 52, l: 76 }
  const xs = scatter.map((d) => d.stake), ys = scatter.map((d) => d.credits)
  const xmin = Math.max(100, Math.min(...xs)), xmax = Math.max(...xs)
  const ymin = Math.max(1, Math.min(...ys.filter((v) => v > 0))), ymax = Math.max(...ys)
  const lx = (v) => m.l + ((Math.log10(Math.max(v, xmin)) - Math.log10(xmin)) / (Math.log10(xmax) - Math.log10(xmin))) * (W - m.l - m.r)
  const ly = (v) => H - m.b - ((Math.log10(Math.max(v, ymin)) - Math.log10(ymin)) / (Math.log10(ymax) - Math.log10(ymin))) * (H - m.t - m.b)
  const xt = [1e2, 1e3, 1e4, 1e5, 1e6, 1e7].filter((t) => t >= xmin && t <= xmax)
  const yt = [1e7, 1e8, 1e9, 1e10, 1e11, 1e12].filter((t) => t >= ymin && t <= ymax)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }}
      role="img" aria-label="Vote-Credits gegen Stake, beide Achsen logarithmisch">
      {xt.map((t) => (
        <g key={`x${t}`}>
          <line x1={lx(t)} x2={lx(t)} y1={m.t} y2={H - m.b} stroke="var(--color-rule)" />
          <text x={lx(t)} y={H - m.b + 18} textAnchor="middle" fontFamily="var(--font-mono)" fontSize="10.5" fill="var(--color-muted)">
            {short(t)}
          </text>
        </g>
      ))}
      {yt.map((t) => (
        <g key={`y${t}`}>
          <line x1={m.l} x2={W - m.r} y1={ly(t)} y2={ly(t)} stroke="var(--color-rule)" />
          <text x={m.l - 9} y={ly(t) + 4} textAnchor="end" fontFamily="var(--font-mono)" fontSize="10.5" fill="var(--color-muted)">
            {big(t)}
          </text>
        </g>
      ))}
      {scatter.map((d, i) => (
        <circle key={i} cx={lx(d.stake)} cy={ly(Math.max(d.credits, ymin))} r="3"
          fill={d.index < 0.9 ? HI : INK} fillOpacity={d.index < 0.9 ? 0.9 : 0.28} />
      ))}
      <text x={W - m.r} y={m.t + 14} textAnchor="end" fontFamily="var(--font-sans)" fontSize="13.5" fill="var(--color-ink)">
        Korrelation {de(kpi.creditsStakeCorrelation, 3)}
      </text>
      <text x={W - m.r} y={H - 8} textAnchor="end" fontFamily="var(--font-mono)" fontSize="10.5" fill="var(--color-muted)">
        Stake in SOL, logarithmisch →
      </text>
      <text x={m.l - 68} y={m.t - 4} fontFamily="var(--font-mono)" fontSize="10.5" fill="var(--color-muted)">
        ↑ Vote-Credits, logarithmisch
      </text>
    </svg>
  )
}

export default function SolanaStory() {
  const { meta, kpi, lorenz, tiers, scatter } = data
  const stand = new Date(meta.fetchedAt).toLocaleDateString('de-DE',
    { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <article className="flex flex-col gap-8" style={{ paddingBottom: '90px' }}>
      <div>
        <Link to="/" className="no-underline text-sm"
          style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-muted)' }}>
          ← Zurück
        </Link>
      </div>

      <header className="flex flex-col gap-3">
        <span className="text-xs tracking-[.12em] uppercase"
          style={{ fontFamily: 'var(--font-mono)', color: colorsFor('Labor').text }}>
          Labor · Blockchain
        </span>
        <h1 style={{
          fontFamily: 'var(--font-display)', fontVariationSettings: '"opsz" 48',
          fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', fontWeight: 600,
          lineHeight: 1.1, letterSpacing: '-0.02em', color: 'var(--color-ink)', margin: 0,
        }}>
          Achtzehn genügen
        </h1>
        <p className="text-base leading-relaxed max-w-prose" style={{ color: 'var(--color-muted)' }}>
          Die Solana-Blockchain hat {de(kpi.validators)} Validatoren. Das klingt nach vielen.
          Entscheidend ist aber nicht, wie viele es gibt, sondern wie wenige zusammen reichen,
          um das Netz anzuhalten.
        </p>
      </header>

      <section className="flex flex-col gap-5 max-w-prose">
        <p>
          Wer bei Solana mitentscheidet, stimmt nicht mit dem Kopf ab, sondern mit Kapital. Jeder
          Validator hat so viel Gewicht, wie ihm Nutzer an Guthaben anvertrauen, den sogenannten
          Stake. Wer mehr als ein Drittel davon kontrolliert, kann keine Blöcke fälschen, aber die
          Einigung der anderen blockieren. Die Frage „wie dezentral ist das Netz" lässt sich damit
          sehr genau stellen: Wie viele Adressen braucht es für dieses Drittel?
        </p>
        <p>
          Die Antwort am {stand}: <strong>{kpi.nakamoto}</strong>. Sie halten zusammen{' '}
          {pct(kpi.superminorityShare)} des Stake. Diese Zahl heißt Nakamoto-Koeffizient, und sie ist
          die einzige Kennzahl in dieser Geschichte, die nicht aus der Statistik kommt, sondern aus
          der Funktionsweise des Netzes selbst.
        </p>
      </section>

      <Figure
        kicker="Wie viel die größten Validatoren zusammen halten"
        note={`Für die Hälfte des Stake reichen ${de(kpi.nakamoto50)} Validatoren. Gezählt werden Vote-Konten; ein Betreiber kann mehrere führen, die tatsächliche Konzentration ist also eher höher.`}
      >
        <SuperminorityBar kpi={kpi} />
      </Figure>

      <section className="flex flex-col gap-5 max-w-prose">
        <p>
          Das Bild dahinter ist eine der ältesten Darstellungen der Ungleichheitsforschung: die
          Lorenz-Kurve. Sie ordnet alle Validatoren vom kleinsten zum größten und zeigt, wie viel
          Stake sie zusammen halten. Läge alles gleich verteilt, wäre sie eine Diagonale. Je tiefer
          sie durchhängt, desto mehr Kapital liegt bei wenigen.
        </p>
      </section>

      <Figure
        kicker="Verteilung des Stake"
        note={`Die zehn größten Validatoren halten ${pct(kpi.top10)}, die größten hundert ${pct(kpi.top100)}. Der Gini-Koeffizient fasst die Kurve in einer Zahl: ${de(kpi.gini, 3)}, wobei 0 Gleichverteilung wäre und 1 bedeutete, dass einer alles hält.`}
      >
        <LorenzChart points={lorenz} kpi={kpi} />
      </Figure>

      <section className="flex flex-col gap-5 max-w-prose">
        <p>
          Wer sein Guthaben einem Validator anvertraut, zahlt dafür eine Kommission. Im Mittel über
          alle Validatoren sind das {de(kpi.commissionMean, 1)} Prozent, der Median liegt bei{' '}
          {de(kpi.commissionMedian, 0)} Prozent. Gewichtet man aber nach Stake, nach dem Geld also,
          um das es tatsächlich geht, sind es {de(kpi.commissionWeighted, 1)} Prozent. Beide Zahlen
          sind richtig, und sie erzählen Gegenteiliges.
        </p>
      </section>

      <Figure
        kicker="Kommission: Köpfe gegen Kapital"
        note="Die Lücke entsteht fast allein durch die Stufe 100 Prozent. Das sind in der Regel keine Angebote an fremde Delegierende, sondern Betreiber, die eigenes Kapital einsetzen, etwa Handelsplätze. Wer Renditen vergleicht und diese Gruppe mitzählt, vergleicht zwei verschiedene Dinge."
      >
        <div style={{ display: 'grid', gap: '32px', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
          <div>
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '.1em',
              textTransform: 'uppercase', color: 'var(--color-muted)', margin: '0 0 10px' }}>
              nach Anzahl der Validatoren
            </p>
            <TierChart tiers={tiers} mode="count" />
          </div>
          <div>
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '.1em',
              textTransform: 'uppercase', color: 'var(--color-muted)', margin: '0 0 10px' }}>
              nach Stake-Anteil
            </p>
            <TierChart tiers={tiers} mode="stake" />
          </div>
        </div>
      </Figure>

      <section className="flex flex-col gap-5 max-w-prose">
        <p>
          Zum Schluss die Stelle, an der ich mich selbst korrigieren musste. Validatoren verdienen
          Vote-Credits dafür, dass sie pünktlich mitstimmen. Diese Credits gelten weithin als
          Leistungsnachweis, und meine eigene erste Auswertung aus dem Jahr 2025 hat sie genau so
          benutzt. Nur: Seit Credits stake-gewichtet vergeben werden, sind sie praktisch dasselbe wie
          der Stake. Die beiden Größen korrelieren mit {de(kpi.creditsStakeCorrelation, 3)}.
        </p>
      </section>

      <Figure
        kicker="Credits gegen Stake, beide Achsen logarithmisch"
        note={`Jeder Punkt ein Validator, gemessen über den letzten vollen Abrechnungszeitraum von rund zwei Tagen. Die Punkte liegen auf einer Geraden, weil Credits heute mit dem Stake vergeben werden. Hervorgehoben sind die ${de(kpi.belowIndex90)} von ${de(kpi.scatterN)} Validatoren, die nach Credits je eingesetztem SOL unter 90 Prozent des Medians bleiben. Erst dieses Verhältnis trennt Arbeit von Größe.`}
      >
        <CreditsScatter scatter={scatter} kpi={kpi} />
      </Figure>

      <section className="flex flex-col gap-5 max-w-prose">
        <p>
          Was bleibt: Eine Kennzahl, die nach Leistung aussieht, misst hier vor allem Größe. Eine
          Durchschnittskommission, die nach Preis aussieht, verdeckt, wer überhaupt etwas weitergibt.
          Und eine Zahl, die nach wenig aussieht, {kpi.nakamoto} von {de(kpi.validators)}, entscheidet
          darüber, wie robust das Netz ist.
        </p>
        <p>
          Nichts davon ist eine Empfehlung, irgendwo zu delegieren, und schon gar keine Aussage über
          Kurse. Es ist eine Momentaufnahme: ein Abruf, zwei Methoden, keine Zwischenhändler. Wer die
          Entwicklung sehen will, braucht eine Zeitreihe, und die Schnittstelle gibt nur gut zehn
          Tage Vergangenheit her. Deshalb wird sie fortgeschrieben: eine englische Dauerfassung
          unter{' '}
          <a href="https://solana.raffaelruppert.de" target="_blank" rel="noreferrer"
            style={{ color: HI, textDecoration: 'underline', textUnderlineOffset: '3px' }}>
            solana.raffaelruppert.de
          </a>{' '}rechnet denselben Abruf täglich neu und legt jeden Lauf ab. Dort steht neben
          jeder Zahl auch der Quelltext, der sie erzeugt hat.
        </p>
      </section>

      <footer className="text-xs pt-4" style={{
        borderTop: '1px solid var(--color-rule)',
        fontFamily: 'var(--font-mono)', color: 'var(--color-muted)',
      }}>
        Quelle: {meta.source} · Abruf vom {stand} ·
        {' '}{de(kpi.active)} aktive und {de(kpi.delinquent)} ausgefallene Vote-Konten ·
        Keine Anlageberatung
      </footer>
    </article>
  )
}
