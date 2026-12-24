import React from 'react';

/* One line in both languages. English leads; Vietnamese follows it, smaller. */
export default function Bi({ en, vi }) {
  return <>{en && <span className="en" lang="en">{en}</span>}{vi && <span className="vi" lang="vi">{vi}</span>}</>;
}
export const both = (en, vi) => `${en} / ${vi}`;
