'use client';

/**
 * The "In the pantry" table with a search box above it. Only the filtering
 * runs in the browser: the rows themselves are rendered on the server (they
 * hold server-action forms) and handed in ready-made, each with the text it
 * is searched by.
 */

import { Fragment, useState, type ReactNode } from 'react';

import { matchesQuery } from '@/lib/search';

export interface SearchableRow {
  key: string;
  text: string;
  row: ReactNode;
}

export function PantryTable({ head, rows }: { head: ReactNode; rows: SearchableRow[] }) {
  const [query, setQuery] = useState('');
  const visible = rows.filter((r) => matchesQuery(r.text, query));

  return (
    <>
      <input
        type="search"
        className="search"
        placeholder="Search by name, brand or barcode"
        aria-label="Search the pantry"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {visible.length === 0 ? (
        <p className="muted">No matches for &ldquo;{query.trim()}&rdquo;.</p>
      ) : (
        <table>
          <thead>{head}</thead>
          <tbody>
            {visible.map((r) => (
              <Fragment key={r.key}>{r.row}</Fragment>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
