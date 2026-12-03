import type { Mood } from './Owl'

// The helper of the sport world: a ball with a face, our own character.

export function Ball({ mood = 'happy', size = 140 }: { mood?: Mood; size?: number }) {
  const cheering = mood === 'cheering'
  const look = mood === 'listening' ? 4 : 0
  return (
    <svg className={`helper ball ball-${mood}`} width={size} height={size} viewBox="0 0 200 200" role="img" aria-label="כדור">
      {/* arms: down, or up when cheering */}
      <path d={cheering ? 'M38 124 Q16 104 14 78' : 'M38 128 Q20 140 18 158'} className="ball-arm" />
      <path d={cheering ? 'M162 124 Q184 104 186 78' : 'M162 128 Q180 140 182 158'} className="ball-arm" />
      <circle cx={cheering ? 14 : 18} cy={cheering ? 74 : 162} r="9" className="ball-hand" />
      <circle cx={cheering ? 186 : 182} cy={cheering ? 74 : 162} r="9" className="ball-hand" />
      {/* the ball and its patches */}
      <circle cx="100" cy="108" r="66" className="ball-body" />
      {/* a patch on top and one at the bottom, so the face stays clear */}
      <path d="M100 48 L118 60 L111 80 L89 80 L82 60 Z" className="ball-patch" />
      <path d="M80 162 L90 152 L110 152 L120 162 L100 173 Z" className="ball-patch" />
      <path d="M100 80 L100 96 M82 60 L58 62 M118 60 L142 62 M90 152 L74 140 M110 152 L126 140" className="ball-seam" />
      {/* face */}
      {cheering ? (
        <>
          <path d="M72 120 Q82 108 92 120" className="ball-line" />
          <path d="M108 120 Q118 108 128 120" className="ball-line" />
        </>
      ) : (
        <>
          <circle cx="82" cy="120" r="12" className="ball-eye" />
          <circle cx="118" cy="120" r="12" className="ball-eye" />
          <circle cx={84 + look} cy="122" r="6" className="ball-pupil" />
          <circle cx={120 + look} cy="122" r="6" className="ball-pupil" />
        </>
      )}
      <path d={cheering ? 'M86 138 Q100 154 114 138' : 'M90 140 Q100 148 110 140'} className="ball-line" />
    </svg>
  )
}
