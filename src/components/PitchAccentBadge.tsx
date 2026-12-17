import React from 'react';

interface PitchAccentBadgeProps {
  morae: string[];
  pitch: (0 | 1)[];
  particleDrop?: boolean;
  label?: string;
  compact?: boolean;
}

/**
 * Renders an authentic OJAD-style visual pitch accent contour over Japanese morae.
 */
export const PitchAccentBadge: React.FC<PitchAccentBadgeProps> = ({
  morae,
  pitch,
  particleDrop = false,
  label,
  compact = false,
}) => {
  return (
    <div className="inline-flex flex-col gap-1">
      <div className="inline-flex items-end font-jp select-none">
        {morae.map((mora, idx) => {
          const isHigh = pitch[idx] === 1;
          const nextIsLow =
            idx < pitch.length - 1 ? pitch[idx + 1] === 0 : particleDrop;
          const hasDrop = isHigh && nextIsLow;

          return (
            <span
              key={`${mora}-${idx}`}
              className={`relative inline-flex items-center justify-center ${
                compact ? 'px-1 pt-2 text-sm' : 'px-1.5 pt-2.5 text-base'
              } font-medium text-sumi dark:text-sumi-dark-text`}
            >
              {/* Top bar when High */}
              {isHigh && (
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 left-0 right-0 h-[2px] bg-vermilion"
                />
              )}
              {/* Bottom subtle bar when Low */}
              {!isHigh && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-indigo-jp/40 dark:bg-indigo-jp/70"
                />
              )}
              {/* Vertical drop line (accent kernel) */}
              {hasDrop && (
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 right-0 h-2.5 w-[2px] bg-vermilion"
                />
              )}
              {mora}
            </span>
          );
        })}
        {particleDrop && (
          <span
            title="Hạ giọng ở trợ từ đi sau (Odaka)"
            className="ml-0.5 mb-0.5 text-[11px] font-mono text-vermilion"
          >
            ↘
          </span>
        )}
      </div>
      {label && !compact && (
        <span className="text-[11px] font-mono text-sumi-muted dark:text-sumi-dark-muted">
          {label}
        </span>
      )}
    </div>
  );
};
