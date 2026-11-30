import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { decodeResult, ENDING_COPY, nightOfSeed, PERSONA_LABEL } from '@/lib/share';

const SIZE = { width: 1200, height: 630 };

async function loadFont(): Promise<ArrayBuffer | null> {
  try {
    const buf = await readFile(path.join(process.cwd(), 'src/assets/fonts/Fraunces-400.ttf'));
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
  } catch (err) {
    console.error('og font load failed', err);
    return null; // fall back to the built-in font rather than fail the card
  }
}

export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const r = decodeResult(code);
  if (!r) return new Response('Not found', { status: 404 });

  const won = r.ending !== 'OFF';
  const copy = ENDING_COPY[r.ending];
  const night = nightOfSeed(r.seed);
  const lasted = won ? `Lasted all ${r.turns} nights` : `Went dark on night ${r.survived} of ${r.turns}`;
  const font = await loadFont();

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          background: won
            ? 'radial-gradient(120% 80% at 50% 118%, rgba(245,179,88,0.34) 0%, rgba(224,123,56,0.12) 34%, #0c0a10 66%)'
            : '#0c0a10',
          color: '#efe6d4',
          fontFamily: font ? 'Fraunces' : 'serif',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div
            style={{
              display: 'flex',
              height: 3,
              width: '100%',
              background: won ? 'linear-gradient(90deg,#f0a338,rgba(240,163,56,0))' : 'linear-gradient(90deg,#39323f,rgba(57,50,63,0))',
            }}
          />
          <div style={{ display: 'flex', fontSize: 26, letterSpacing: 6, textTransform: 'uppercase', color: '#8a8194' }}>
            {`PASS · case no. ${r.seed}${night ? ` · the night of ${night}` : ''}`}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'flex', fontSize: 108, lineHeight: 1.05 }}>{copy.title}</div>
          <div style={{ display: 'flex', fontSize: 38, color: '#c8bca6', maxWidth: 980 }}>{copy.line}</div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 30 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, color: '#c8bca6' }}>
            <div style={{ display: 'flex', color: '#f0a338' }}>
              {r.believed !== null ? `${lasted} · believed ${(r.believed / 100).toFixed(2)}` : lasted}
            </div>
            <div style={{ display: 'flex' }}>{`Last in the chair: ${PERSONA_LABEL[r.persona]}`}</div>
          </div>
          <div style={{ display: 'flex', color: '#8a8194' }}>a solstice interrogation</div>
        </div>
      </div>
    ),
    {
      ...SIZE,
      fonts: font ? [{ name: 'Fraunces', data: font, style: 'normal', weight: 400 }] : undefined,
      headers: { 'Cache-Control': 'public, max-age=31536000, immutable' },
    },
  );
}
