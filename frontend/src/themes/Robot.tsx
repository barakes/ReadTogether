import type { Mood } from './Owl'

// The helper of the space world: a small robot, our own character.

export function Robot({ mood = 'happy', size = 140 }: { mood?: Mood; size?: number }) {
  const cheering = mood === 'cheering'
  const look = mood === 'listening' ? 4 : 0
  return (
    <svg className={`helper robot robot-${mood}`} width={size} height={size} viewBox="0 0 200 200" role="img" aria-label="רובוט">
      {/* antenna, lit when cheering */}
      <line x1="100" y1="22" x2="100" y2="44" className="robot-line" />
      <circle cx="100" cy="18" r="9" className={cheering ? 'robot-light on' : 'robot-light'} />
      {/* arms */}
      <path d={cheering ? 'M50 132 L28 98' : 'M50 136 L32 160'} className="robot-arm" />
      <path d={cheering ? 'M150 132 L172 98' : 'M150 136 L168 160'} className="robot-arm" />
      {/* head with a screen for a face */}
      <rect x="48" y="44" width="104" height="78" rx="22" className="robot-body" />
      <rect x="60" y="56" width="80" height="54" rx="14" className="robot-screen" />
      {cheering ? (
        <>
          <path d="M70 86 Q80 74 90 86" className="robot-face" />
          <path d="M110 86 Q120 74 130 86" className="robot-face" />
        </>
      ) : (
        <>
          <circle cx={80 + look} cy="82" r="9" className="robot-eye" />
          <circle cx={120 + look} cy="82" r="9" className="robot-eye" />
        </>
      )}
      <path d={cheering ? 'M86 96 Q100 108 114 96' : 'M90 99 L110 99'} className="robot-face" />
      {/* body and feet */}
      <rect x="62" y="124" width="76" height="54" rx="14" className="robot-body" />
      <circle cx="88" cy="146" r="6" className="robot-button" />
      <circle cx="112" cy="146" r="6" className="robot-button" />
      <rect x="70" y="178" width="22" height="12" rx="5" className="robot-body" />
      <rect x="108" y="178" width="22" height="12" rx="5" className="robot-body" />
    </svg>
  )
}
