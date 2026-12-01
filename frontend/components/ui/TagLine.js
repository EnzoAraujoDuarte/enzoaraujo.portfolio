import { Fragment } from 'react';

/** A list of tools or topics as one line of mono text with ember slashes, not a row of rounded chips. */
export default function TagLine({ tags, className = '' }) {
  return (
    <p className={`font-mono text-xs leading-relaxed text-bone/70 ${className}`}>
      {tags.map((tag, index) => (
        <Fragment key={tag}>
          {index > 0 ? <span aria-hidden="true" className="mx-1.5 text-ember">/</span> : null}
          {tag}
        </Fragment>
      ))}
    </p>
  );
}
