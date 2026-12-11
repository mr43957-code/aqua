import { ImageResponse } from 'next/og';

export const alt = 'Aqua Vision — Pool Engineering & Water Systems';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/**
 * صورة Open Graph موحّدة (1200×630) لكل الصفحات.
 * نص لاتيني فقط لضمان عملها بدون خطوط خارجية.
 */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px',
          background: 'linear-gradient(135deg, #041b2a 0%, #06283d 52%, #0b6d79 100%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
          position: 'relative',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '58px',
              height: '58px',
              borderRadius: '18px',
              background: 'rgba(20,184,196,0.18)',
              border: '1px solid rgba(20,184,196,0.45)',
              color: '#5eead4',
              fontSize: '30px',
              fontWeight: 700,
            }}
          >
            ~
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: '24px', fontWeight: 700, letterSpacing: '0.18em' }}>AQUA VISION</div>
            <div style={{ fontSize: '16px', letterSpacing: '0.28em', color: 'rgba(255,255,255,0.55)' }}>
              WATER SYSTEMS
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ fontSize: '76px', fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.02em' }}>
            POOL ENGINEERING
          </div>
          <div style={{ fontSize: '76px', fontWeight: 800, lineHeight: 1.05, color: '#5eead4', letterSpacing: '-0.02em' }}>
            & WATER SYSTEMS
          </div>
          <div style={{ fontSize: '26px', color: 'rgba(255,255,255,0.68)', letterSpacing: '0.02em' }}>
            Design · Construction · Maintenance
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: '22px', color: 'rgba(255,255,255,0.6)' }}>aquastar-omega.vercel.app</div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <div style={{ width: '120px', height: '8px', borderRadius: '999px', background: '#0d7f8c' }} />
            <div style={{ width: '54px', height: '8px', borderRadius: '999px', background: '#5eead4' }} />
            <div style={{ width: '28px', height: '8px', borderRadius: '999px', background: 'rgba(255,255,255,0.35)' }} />
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
