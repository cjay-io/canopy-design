import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, Notice, Pagination, Panel, Stack, Table } from '../src/index.js';

const meta = {
  title: 'Navigation/Pagination',
  component: Pagination,
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj;

function Collection({ initialPage, pageCount, failFirstRequest = false }: {
  initialPage: number;
  pageCount: number;
  failFirstRequest?: boolean;
}) {
  const [page, setPage] = useState(initialPage);
  const [pendingPage, setPendingPage] = useState<number>();
  const [failedPage, setFailedPage] = useState<number>();
  const [shouldFail, setShouldFail] = useState(failFirstRequest);

  useEffect(() => {
    if (pendingPage === undefined) return;
    const timer = window.setTimeout(() => {
      if (shouldFail) {
        setFailedPage(pendingPage);
        setShouldFail(false);
      } else {
        setPage(pendingPage);
      }
      setPendingPage(undefined);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [pendingPage, shouldFail]);

  function loadPage(next: number) {
    setFailedPage(undefined);
    setPendingPage(next);
  }

  const status = pendingPage !== undefined
    ? `Loading page ${pendingPage}…`
    : pageCount === 0 ? 'No results.' : `Page ${page} of ${pageCount}. Showing 3 results.`;

  return (
    <Panel>
      <Stack gap={4}>
        <div role="status" aria-atomic="true">{status}</div>
        <div aria-busy={pendingPage !== undefined}>
          {pageCount > 0 && (
            <ul aria-label="Results">
              {Array.from({ length: 3 }, (_, index) => (
                <li key={index}>Record {(page - 1) * 3 + index + 1}</li>
              ))}
            </ul>
          )}
        </div>
        {failedPage !== undefined && (
          <Stack gap={2}>
            <Notice tone="danger"><span role="alert">Could not load page {failedPage}.</span></Notice>
            <div><Button onClick={() => loadPage(failedPage)}>Retry page {failedPage}</Button></div>
          </Stack>
        )}
        <Pagination page={page} pageCount={pageCount} onPageChange={loadPage} />
      </Stack>
    </Panel>
  );
}

export const FirstPage: Story = { render: () => <Collection initialPage={1} pageCount={12} /> };
export const MiddlePage: Story = { render: () => <Collection initialPage={6} pageCount={12} /> };
export const LastPage: Story = { render: () => <Collection initialPage={12} pageCount={12} /> };
export const OnePage: Story = { render: () => <Collection initialPage={1} pageCount={1} /> };
export const Empty: Story = { render: () => <Collection initialPage={1} pageCount={0} /> };
export const LoadingErrorAndRetry: Story = {
  render: () => <Collection initialPage={1} pageCount={12} failFirstRequest />,
};
export const ManyPagesOnPhone: Story = {
  globals: { viewport: { value: 'mobile1' } },
  render: () => (
    <div style={{ maxInlineSize: 327 }}>
      <Collection initialPage={500_000} pageCount={1_000_000} />
    </div>
  ),
};

const states = [
  ['Default', 'Available controls use the shared Button.'],
  ['Hover', 'Point at an available control to see the Canopy hover surface.'],
  ['Focus-visible', 'Tab to an available control to see the warm outline.'],
  ['Pressed', 'Hold Space or the pointer down on an available control.'],
  ['Selected / open / current', 'The current number is marked with aria-current and an accent tint. There is no selection widget or popup.'],
  ['Disabled', 'Previous is unavailable on the first page and Next is unavailable on the last page.'],
  ['Read-only', 'Pagination changes the results shown and has no editable value.'],
  ['Invalid', 'There is no user-entered value to validate. The pager safely handles invalid counts and stale page numbers.'],
];

export const EightStateMatrix: Story = {
  render: () => (
    <Stack gap={4}>
      <Collection initialPage={1} pageCount={12} />
      <Table>
        <caption>Pagination state applicability</caption>
        <thead><tr><th scope="col">State</th><th scope="col">Behavior</th></tr></thead>
        <tbody>
          {states.map(([state, behavior]) => (
            <tr key={state}><th scope="row">{state}</th><td>{behavior}</td></tr>
          ))}
        </tbody>
      </Table>
    </Stack>
  ),
};
