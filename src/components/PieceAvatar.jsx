/**
 * RUDO - PieceAvatar.jsx
 * A player's picture: the current theme's real piece (a little walking
 * figure in "Living Elements", a round token in the other themes),
 * with an optional small badge (bot icon or the player's initial).
 *
 * Also exports WinnerFigure: the big cheering winner on the results popup
 * (with a confetti burst in the winner's colors).
 *
 * Props:
 *   color     seat color key ('red', 'green', 'yellow', 'blue')
 *   theme     theme id or theme object
 *   size      Tailwind size classes for the box (default 'h-9 w-9')
 *   badge     optional content for the round corner badge
 *   active    true on the player whose turn it is (gentle bob)
 *   dim       true to fade the piece (empty lobby seat)
 *   idleDelay seconds to offset the idle breathing
 */
import { useRef } from 'react';
import { Token } from './Board.jsx';
import Confetti from './Confetti.jsx';
import CharacterToken from './CharacterToken.jsx';
import { CrownIcon } from './Icons.jsx';
import { COLORS } from '../game/logic.js';
import { getTheme } from '../game/themes.js';

export default function PieceAvatar({
  color,
  theme,
  size = 'h-9 w-9',
  badge = null,
  active = false,
  dim = false,
  idleDelay = 0,
}) {
  const c = COLORS[color];
  return (
    <span
      className={`relative inline-block shrink-0 ${size} ${
        dim ? 'opacity-40' : ''
      }`}
    >
      <span className="@container absolute inset-0">
        <Token color={color} theme={theme} bob={active} idleDelay={idleDelay} />
      </span>
      {badge && (
        <span
          className="absolute -right-1.5 -bottom-1 z-10 grid h-4 w-4 place-items-center rounded-full text-[9px] leading-none font-bold text-white ring-2 ring-night-800"
          style={{ background: c.dark }}
        >
          {badge}
        </span>
      )}
    </span>
  );
}

/**
 * The winner on the results popup: the theme's piece in a glowing circle
 * with a crown. Living Elements figures cheer (jump with arms up);
 * round tokens bob. Confetti bursts out once when the popup opens.
 *
 * Props:
 *   color   winner's seat color key
 *   theme   theme id or theme object
 */
export function WinnerFigure({ color, theme: themeId }) {
  const theme = typeof themeId === 'object' ? themeId : getTheme(themeId);
  const c = COLORS[color];
  const figure = !!theme.character;
  const boxRef = useRef(null);
  return (
    <div ref={boxRef} className="relative mx-auto mt-6 h-28 w-28">
      {/* one-time confetti in the winner's colors + gold and white */}
      <Confetti
        originRef={boxRef}
        colors={[c.light, c.base, c.light, '#fbbf24', '#fde68a', '#ffffff']}
      />

      {/* glowing team-colored halo */}
      <span
        className="absolute inset-0 rounded-full"
        style={{
          background: `radial-gradient(circle at 50% 40%, ${c.light}cc, ${c.base}99 45%, ${c.dark}55 70%, transparent 72%)`,
          boxShadow: `0 0 50px ${c.base}`,
        }}
      />
      <span className="absolute inset-[6%] rounded-full ring-2 ring-white/25" />

      {/* the winning piece */}
      <span
        className={`@container absolute left-1/2 -translate-x-1/2 ${
          figure
            ? 'bottom-[14%] h-14 w-14'
            : 'top-1/2 h-14 w-14 -translate-y-1/2'
        }`}
      >
        {figure ? (
          <CharacterToken color={color} theme={theme} celebrate />
        ) : (
          <Token color={color} theme={theme} bob />
        )}
      </span>

      {/* crown */}
      <CrownIcon className="absolute -top-10 left-1/2 h-9 w-9 -translate-x-1/2 animate-float text-amber-300 drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)]" />
    </div>
  );
}
