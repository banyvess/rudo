/**
 * RUDO - ScreenHeader.jsx
 * Shared top bar for inner screens: back button, title, optional right-side content.
 */
import { ChevronLeftIcon } from './Icons.jsx';
import { sfx } from '../game/sounds.js';

export default function ScreenHeader({ title, subtitle, onBack, right }) {
  return (
    <header className="flex items-center gap-3 py-4">
      {onBack && (
        <button
          type="button"
          onClick={() => {
            sfx.click();
            onBack();
          }}
          aria-label="Back"
          className="glass grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white transition hover:bg-white/10 active:scale-90"
        >
          <ChevronLeftIcon className="h-6 w-6" />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-display text-2xl leading-tight font-bold text-white text-shadow-soft">
          {title}
        </h1>
        {subtitle && (
          <p className="truncate text-xs font-medium text-slate-400">
            {subtitle}
          </p>
        )}
      </div>
      {right}
    </header>
  );
}
