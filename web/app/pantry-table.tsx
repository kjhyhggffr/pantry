'use client';

/**
 * The "In the pantry" table with a search box above it and sortable column
 * headers. Only filtering and ordering run in the browser: the rows themselves
 * are rendered on the server (they hold server-action forms) and handed in
 * ready-made, each with the text it is searched by and the values it sorts by.
 */

import { Fragment, useState, type ReactNode } from 'react';

import { matchesQuery } from '@/lib/search';
import { DEFAULT_SORT, nextSort, sortRows, type SortFields, type SortKey } from '@/lib/sort';

export interface PantryRow {
  key: string;
  text: string;
  sort: SortFields;
  row: ReactNode;
}

export interface Column {
  label?: string;
  className?: string;
  sortKey?: SortKey;
}

export function PantryTable({ columns, rows }: { columns: Column[]; rows: PantryRow[] }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState(DEFAULT_SORT);
  const visible = sortRows(
    rows.filter((r) => matchesQuery(r.text, query)),
    sort,
  );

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
          <thead>
            <tr>
              {columns.map((column, index) => {
                const active = column.sortKey !== undefined && column.sortKey === sort.key;
                return (
                  <th
                    key={index}
                    className={column.className}
                    aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                  >
                    {column.sortKey ? (
                      // A real button, so the header is reachable by keyboard.
                      <button
                        type="button"
                        className={active ? 'sort-header active' : 'sort-header'}
                        onClick={() => setSort(nextSort(sort, column.sortKey!))}
                      >
                        {column.label}
                        <span className="sort-arrow" aria-hidden="true">
                          {active ? (sort.dir === 'asc' ? '↑' : '↓') : ''}
                        </span>
                      </button>
                    ) : (
                      column.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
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
