// The helper of the animals world: a small owl, drawn here (our own character).
// mood changes its eyes and wings: happy, listening, cheering.

export type Mood = 'happy' | 'listening' | 'cheering'

export function Owl({ mood = 'happy', size = 140 }: { mood?: Mood; size?: number }) {
  const wingsUp = mood === 'cheering'
  return (
    <svg className={`helper owl owl-${mood}`} width={size} height={size} viewBox="0 0 200 200" role="img" aria-label="ינשוף">
      {/* wings */}
      <ellipse cx="42" cy={wingsUp ? 92 : 122} rx="22" ry="40" transform={`rotate(${wingsUp ? -35 : 12} 42 ${wingsUp ? 92 : 122})`} className="owl-wing" />
      <ellipse cx="158" cy={wingsUp ? 92 : 122} rx="22" ry="40" transform={`rotate(${wingsUp ? 35 : -12} 158 ${wingsUp ? 92 : 122})`} className="owl-wing" />
      {/* body and belly */}
      <ellipse cx="100" cy="118" rx="62" ry="70" className="owl-body" />
      <ellipse cx="100" cy="140" rx="38" ry="42" className="owl-belly" />
      {/* ears */}
      <path d="M52 62 L62 26 L82 54 Z" className="owl-body" />
      <path d="M148 62 L138 26 L118 54 Z" className="owl-body" />
      {/* eyes */}
      <circle cx="76" cy="88" r="24" className="owl-eye-white" />
      <circle cx="124" cy="88" r="24" className="owl-eye-white" />
      {mood === 'cheering' ? (
        <>
          <path d="M62 92 Q76 76 90 92" className="owl-closed-eye" />
          <path d="M110 92 Q124 76 138 92" className="owl-closed-eye" />
        </>
      ) : (
        <>
          <circle cx={mood === 'listening' ? 80 : 76} cy="90" r="10" className="owl-pupil" />
          <circle cx={mood === 'listening' ? 128 : 124} cy="90" r="10" className="owl-pupil" />
        </>
      )}
      {/* beak and feet */}
      <path d="M92 108 L108 108 L100 122 Z" className="owl-beak" />
      <path d="M78 186 l-8 8 M84 188 l0 9 M90 186 l8 8" className="owl-feet" />
      <path d="M110 186 l-8 8 M116 188 l0 9 M122 186 l8 8" className="owl-feet" />
    </svg>
  )
}
