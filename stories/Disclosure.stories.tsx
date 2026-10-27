import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button, Disclosure, IconButton, Panel, SidePanel, SidePanelLayout, Tag, TextAreaField, TextField } from '../src/index.js';

const meta = { title: 'Layout/Disclosure and side panel' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const jobs = [
  { id: 'a', title: 'Staff engineer at Northwind', meta: 'Mar 2021 to now · 6 bullets' },
  { id: 'b', title: 'Senior engineer at Blue Harbor', meta: 'Jun 2017 to Feb 2021 · 4 bullets' },
  { id: 'c', title: 'Engineer at Fieldstone', meta: 'Aug 2014 to May 2017 · 3 bullets' },
];
const bullets = ['Cut checkout errors by a third by rewriting the retry logic', 'Ran the move from a single database to three regional ones', 'Mentored four engineers through their first on-call rotation'];

/** One job open at a time, and inside it one bullet open at a time. */
export const Accordion: Story = {
  render: function Render() {
    const [job, setJob] = useState<string | null>('a');
    const [bullet, setBullet] = useState<number | null>(null);
    return (
      <div style={{ maxWidth: 640 }}>
        {jobs.map((j) => (
          <Disclosure
            key={j.id}
            title={j.title}
            meta={j.meta}
            open={job === j.id}
            onOpenChange={(o) => setJob(o ? j.id : null)}
            actions={<IconButton icon="trash" label={`Delete ${j.title}`} />}
          >
            <TextField label="Title" defaultValue={j.title.split(' at ')[0]} />
            {bullets.map((b, i) => (
              <Disclosure key={b} size="sm" title={b} open={bullet === i} onOpenChange={(o) => setBullet(o ? i : null)} actions={i === 0 ? <Tag>Favorite</Tag> : undefined}>
                <TextAreaField label={`Bullet ${i + 1}`} defaultValue={b} rows={2} />
              </Disclosure>
            ))}
          </Disclosure>
        ))}
      </div>
    );
  },
};

export const Uncontrolled: Story = {
  render: () => (
    <div style={{ maxWidth: 520 }}>
      <Disclosure title="Facts to keep straight" meta="3 facts">
        <p style={{ margin: 0 }}>Opens and closes on its own.</p>
      </Disclosure>
      <Disclosure title="What I am looking for" meta="Not filled in" defaultOpen>
        <p style={{ margin: 0 }}>Starts open.</p>
      </Disclosure>
    </div>
  ),
};

/** The panel docks beside the content, floats below 1100px and covers a phone screen. Closed, it leaves a pull tab. */
export const DockedSidePanel: Story = {
  parameters: { layout: 'fullscreen' },
  render: function Render() {
    const [open, setOpen] = useState(true);
    return (
      <div style={{ padding: 16 }}>
        <SidePanelLayout
          panel={
            <SidePanel
              open={open}
              onOpenChange={setOpen}
              title="Assistant"
              tabLabel="Assistant"
              actions={<Button size="sm" variant="quiet">Start over</Button>}
              footer={<TextAreaField label="Your message" rows={2} />}
            >
              <Panel>Paste anything here and I will sort it into the page.</Panel>
            </SidePanel>
          }
        >
          {Array.from({ length: 12 }, (_, i) => (
            <Panel key={i} sunk>Content block {i + 1}</Panel>
          ))}
        </SidePanelLayout>
      </div>
    );
  },
};
