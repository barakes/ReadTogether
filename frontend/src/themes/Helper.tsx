import { createContext, useContext } from 'react'
import { Ball } from './Ball'
import { Owl, type Mood } from './Owl'
import { Robot } from './Robot'
import type { ThemeId } from './themes'

export const ThemeContext = createContext<ThemeId>('animals')

/** The helper of the chosen world: the owl, the ball or the robot. */
export function Helper({ mood = 'happy', size = 140, theme }: { mood?: Mood; size?: number; theme?: ThemeId }) {
  const current = useContext(ThemeContext)
  const which = theme ?? current
  if (which === 'sport') return <Ball mood={mood} size={size} />
  if (which === 'space') return <Robot mood={mood} size={size} />
  return <Owl mood={mood} size={size} />
}
