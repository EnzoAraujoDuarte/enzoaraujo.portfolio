import { Fragment } from 'react';

/**
 * A list of tools or topics as one line of mono text with ember slashes, not a row of rounded chips.
 * Each tool stays whole and the line may break after a slash. Without that break point the list was one
 * unbreakable word, wider than a phone, which stretched the whole page sideways.
 */
export default function TagLine({ tags, className = '' }) {
  return (
    <p className={`font-mono text-xs leading-relaxed text-bone/70 ${className}`}>
      {tags.map((tag, index) => (
        <Fragment key={tag}>
          {index > 0 ? (
            <>
              <span aria-hidden="true" className="ml-1.5 text-ember">/</span>
              <wbr />
              <span className="mr-1.5" />
            </>
          ) : null}
          <span className="whitespace-nowrap">{tag}</span>
        </Fragment>
      ))}
    </p>
  );
}
