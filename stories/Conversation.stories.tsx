import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Bubble, Button, Conversation, Panel, ReorderButtons, Row, List, Suggestion, useBrand } from '../src/index.js';

const meta = { title: 'Content/Conversation, suggestions and reordering' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Chat: Story = {
  name: 'Conversation',
  render: function Render() {
    const { glyph } = useBrand();
    const initials = typeof glyph === 'string' ? glyph : 'A';
    const [answer, setAnswer] = useState<string | null>(null);
    return (
      <div style={{ maxWidth: 680 }}>
        <Conversation>
          <Bubble from="theirs" initials={initials} author="Assistant">Tell me about something you finished recently. I will suggest changes, and nothing is saved until you say so.</Bubble>
          <Bubble from="mine" initials="Y" author="You">I moved our team's reports to a weekly email, which saved everyone about an hour.</Bubble>
          <Bubble from="theirs" initials={initials} author="Assistant">Here is one change you could make.</Bubble>
          <Suggestion
            indent
            title="Add a line: Replaced manual reports with a weekly email, saving the team an hour a week"
            detail="Goes under your current role."
            outcome={answer}
            actions={<><Button size="sm" variant="primary" icon="check" onClick={() => setAnswer('Added')}>Add it</Button><Button size="sm" onClick={() => setAnswer('Skipped')}>No thanks</Button></>}
          />
        </Conversation>
      </div>
    );
  },
};

export const Suggestions: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 10, maxWidth: 560 }}>
      <Suggestion title="Two items look the same" detail={'“Call the bank”\n“Call bank about card”'} actions={<><Button size="sm" variant="primary">Merge them</Button><Button size="sm">Keep both</Button></>} />
      <Suggestion title="Move to the Work list" outcome="Moved" />
    </div>
  ),
};

export const Reorder: Story = {
  name: 'Reorder buttons',
  render: function Render() {
    const [items, setItems] = useState(['Acme', 'Globex', 'Initech']);
    const move = (from: number) => (to: number) =>
      setItems((xs) => {
        const next = [...xs];
        const [it] = next.splice(from, 1);
        next.splice(to, 0, it!);
        return next;
      });
    return (
      <Panel style={{ maxWidth: 480 }}>
        <List label="Jobs">
          {items.map((name, i) => (
            <Row key={name} title={name} trail={<ReorderButtons name={name} index={i} count={items.length} onMove={move(i)} onRemove={() => setItems((xs) => xs.filter((x) => x !== name))} />} />
          ))}
        </List>
      </Panel>
    );
  },
};
