import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Astra Homes — Exceptional Properties. Thoughtfully Represented.';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#151515',
          color: '#FAF9F6',
          padding: '56px 68px',
          position: 'relative',
          fontFamily: 'Georgia, serif',
        }}
      >
        {/* Subtle champagne outer frame */}
        <div
          style={{
            position: 'absolute',
            top: 24,
            right: 24,
            bottom: 24,
            left: 24,
            border: '1px solid rgba(182, 154, 114, 0.35)',
            display: 'flex',
          }}
        />

        {/* Oversized ASTRA background watermark */}
        <div
          style={{
            position: 'absolute',
            right: 52,
            top: 125,
            fontSize: 270,
            lineHeight: 0.85,
            letterSpacing: '-0.04em',
            color: 'rgba(250, 249, 246, 0.06)',
            display: 'flex',
          }}
        >
          ASTRA
        </div>

        {/* Top header bar */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
            zIndex: 2,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <span
              style={{
                fontSize: 42,
                letterSpacing: '0.06em',
                lineHeight: 0.85,
                color: '#FAF9F6',
              }}
            >
              ASTRA
            </span>
            <span
              style={{
                fontSize: 12,
                fontFamily: 'sans-serif',
                fontWeight: 600,
                letterSpacing: '0.26em',
                color: '#B69A72',
                marginTop: 4,
              }}
            >
              HOMES
            </span>
          </div>

          <span
            style={{
              fontSize: 13,
              fontFamily: 'sans-serif',
              fontWeight: 600,
              letterSpacing: '0.22em',
              color: '#B69A72',
            }}
          >
            LAGOS · NIGERIA
          </span>
        </div>

        {/* Center editorial positioning */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            maxWidth: 880,
            zIndex: 2,
          }}
        >
          <span
            style={{
              fontSize: 14,
              fontFamily: 'sans-serif',
              fontWeight: 600,
              letterSpacing: '0.22em',
              color: '#B69A72',
              marginBottom: 20,
            }}
          >
            PRIVATE PROPERTY BROKERAGE & ADVISORY
          </span>
          <div
            style={{
              fontSize: 72,
              lineHeight: 1.02,
              letterSpacing: '-0.02em',
              color: '#FAF9F6',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <span>Exceptional properties.</span>
            <span style={{ fontStyle: 'italic', color: '#D8D1C5' }}>
              Thoughtfully represented.
            </span>
          </div>
        </div>

        {/* Bottom bar */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
            paddingTop: 22,
            borderTop: '1px solid rgba(250, 249, 246, 0.16)',
            fontSize: 13,
            fontFamily: 'sans-serif',
            letterSpacing: '0.2em',
            color: 'rgba(250, 249, 246, 0.68)',
            zIndex: 2,
          }}
        >
          <span>RESIDENTIAL · LAND · COMMERCIAL SALES</span>
          <span>06° 27′ N / 03° 24′ E</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
