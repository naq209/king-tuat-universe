import React from 'react';

/* One line in both languages. English leads; Vietnamese follows it, smaller. */
export default function Bi({ en, vi }) {
  return <>{en && <span className="en" lang="en">{en}</span>}{vi && <span className="vi" lang="vi">{vi}</span>}</>;
}
export const both = (en, vi) => `${en} / ${vi}`;

// A line drawn under a name by hand.
export const Stroke = () => <svg className="stroke" viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M3 9C60 3 118 4 160 7s96 4 137-3c-22 5-52 7-78 7" /></svg>;
