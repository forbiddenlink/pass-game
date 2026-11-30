import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SITE_URL } from '@/lib/site';
import { decodeResult, ENDING_COPY, nightOfSeed, PERSONA_LABEL } from '@/lib/share';

type Props = { params: Promise<{ code: string }> };

function summary(code: string) {
  const r = decodeResult(code);
  if (!r) return null;
  const won = r.ending !== 'OFF';
  const copy = ENDING_COPY[r.ending];
  const lasted = won ? `Lasted all ${r.turns} nights` : `Went dark on night ${r.survived} of ${r.turns}`;
  return { r, won, copy, lasted, night: nightOfSeed(r.seed) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const s = summary(code);
  if (!s) return { title: 'No such file · PASS', robots: { index: false } };
  const title = `${s.copy.title} · PASS`;
  const description = `${s.lasted}. ${s.copy.line} Play tonight's interrogation.`;
  const image = { url: `/r/${code}/og`, width: 1200, height: 630, alt: `${s.copy.title} ${s.lasted}.` };
  return {
    title,
    description,
    alternates: { canonical: `/r/${code}` },
    robots: { index: false },
    openGraph: { title, description, url: `${SITE_URL}/r/${code}`, images: [image], type: 'website' },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
  };
}

export default async function ResultPage({ params }: Props) {
  const { code } = await params;
  const s = summary(code);
  if (!s) notFound();
  const { r, won, copy, lasted, night } = s;
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-ink px-6 py-16">
      {won && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(120% 80% at 50% 118%, rgba(245,179,88,0.30) 0%, rgba(224,123,56,0.12) 34%, transparent 64%)' }}
        />
      )}
      <article className="relative flex w-full max-w-md flex-col items-start gap-6">
        <div
          className="h-[2px] w-full"
          style={{
            background: won ? 'linear-gradient(90deg,#f0a338,transparent)' : 'linear-gradient(90deg,#39323f,transparent)',
            boxShadow: won ? '0 0 26px 2px rgba(240,163,56,0.45)' : 'none',
          }}
        />
        <p className="text-[11px] uppercase tracking-[0.3em] text-ash">
          case no. {r.seed}
          {night ? ` · the night of ${night}` : ''}
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-4xl text-bone">{copy.title}</h1>
        <p className="max-w-sm text-[15px] leading-relaxed text-bone-dim">{copy.line}</p>
        <dl className="grid w-full grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-sm border border-white/10 bg-black/30 p-4 text-[13px]">
          <dt className="text-ash">Night</dt>
          <dd className="text-bone">{lasted}</dd>
          {r.believed !== null && (
            <>
              <dt className="text-ash">Believed</dt>
              <dd className="font-[family-name:var(--font-mono)] text-ember">{(r.believed / 100).toFixed(2)}</dd>
            </>
          )}
          <dt className="text-ash">Last in the chair</dt>
          <dd className="text-bone">{PERSONA_LABEL[r.persona]}</dd>
        </dl>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center justify-center rounded-sm bg-ember px-6 font-[family-name:var(--font-sans)] text-sm font-medium text-ink transition-colors hover:bg-[#ffb74d]"
        >
          play tonight&apos;s interrogation
        </Link>
        <p className="font-[family-name:var(--font-mono)] text-[13px] text-ember">For Alan Turing · 1912–1954</p>
      </article>
    </main>
  );
}
