import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as Core from '../src/index.js';
import { appendDictation, ChatComposer, ChatMessage, ChatPanel, SuggestedPrompts, ToolCallCard } from '../src/index.js';

describe('chat components are exported from the core package entry', () => {
  it('exports every agent chat piece', () => {
    for (const name of ['ChatPanel', 'ChatMessage', 'ToolCallCard', 'ChatComposer', 'SuggestedPrompts', 'useDictation', 'webSpeechDictation', 'DictationButton', 'DictationStatusText', 'appendDictation']) {
      expect(Core, name).toHaveProperty(name);
    }
    expect(Core.iconNames).toEqual(expect.arrayContaining(['mic', 'stop', 'refresh', 'tool']));
  });

  it('keeps chat free of Tiptap and app names', () => {
    const src = readFileSync(new URL('../src/chat.tsx', import.meta.url), 'utf8');
    expect(src).not.toMatch(/from '(@tiptap|[^']*rich-text)/);
    expect(src).not.toMatch(/cashcard/i);
  });
});

describe('chat exports render', () => {
  it('draws a panel with a labelled, focusable transcript, a polite announcer and the empty state', () => {
    const html = renderToStaticMarkup(<ChatPanel label="Conversation" empty={<p>Nothing yet</p>} composer={<ChatComposer value="" onChange={() => {}} onSend={() => {}} />} />);
    expect(html).toContain('role="region" aria-label="Conversation" tabindex="0"');
    expect(html).toContain('role="status" aria-live="polite"');
    expect(html).toContain('Nothing yet');
    expect(html).toContain('aria-label="Message"');
  });

  it('draws messages with author, time, caret while streaming and Copy only once complete', () => {
    const streaming = renderToStaticMarkup(
      <ChatMessage from="assistant" author="Assistant" time={new Date('2026-12-19T09:41:00Z')} streaming copyText="Hi">
        Hi
      </ChatMessage>,
    );
    expect(streaming).toContain('cn-chat-caret');
    expect(streaming).toContain('aria-busy="true"');
    expect(streaming).toContain('dateTime="2026-12-19T09:41:00.000Z"');
    expect(streaming).not.toContain('Copy message');
    const done = renderToStaticMarkup(<ChatMessage from="assistant" author="Assistant" copyText="Hi" error="It stopped" onRetry={() => {}}>Hi</ChatMessage>);
    expect(done).toContain('aria-label="Copy message"');
    expect(done).toContain('It stopped');
    expect(done).toContain('Retry');
    const notice = renderToStaticMarkup(<ChatMessage from="system" author="Notice">Stopped</ChatMessage>);
    expect(notice).toContain('data-from="system"');
    expect(notice).not.toContain('cn-avatar');
  });

  it('names approval buttons for the tool so several cards stay apart', () => {
    const html = renderToStaticMarkup(<ToolCallCard name="Send invoice" summary="To Acme" status="approval" onApprove={() => {}} onReject={() => {}} />);
    expect(html).toContain('aria-label="Approve: Send invoice"');
    expect(html).toContain('aria-label="Reject: Send invoice"');
    expect(html).toContain('Needs approval');
    const running = renderToStaticMarkup(<ToolCallCard name="Search" status="running">Result</ToolCallCard>);
    expect(running).toContain('aria-expanded="false"');
    expect(running).toContain('Running');
  });

  it('shows Stop in place of Send while working, and both once there is something to send', () => {
    const empty = renderToStaticMarkup(<ChatComposer value="" onChange={() => {}} onSend={() => {}} working onInterrupt={() => {}} />);
    expect(empty).toContain('>Stop<');
    expect(empty).not.toContain('>Send<');
    const typed = renderToStaticMarkup(<ChatComposer value="next" onChange={() => {}} onSend={() => {}} working onInterrupt={() => {}} />);
    expect(typed).toContain('>Stop<');
    expect(typed).toContain('>Send<');
  });

  it('renders prompts as buttons in a labelled list', () => {
    const html = renderToStaticMarkup(<SuggestedPrompts prompts={['One', { label: 'Two', prompt: 'Second' }]} onPick={() => {}} />);
    expect(html).toContain('aria-label="Suggested prompts"');
    expect(html.match(/<button type="button" class="cn-chat-prompt"/g)).toHaveLength(2);
  });

  it('joins dictated words with one space', () => {
    expect(appendDictation('', 'hello')).toBe('hello');
    expect(appendDictation('hi', 'there')).toBe('hi there');
    expect(appendDictation('hi ', 'there')).toBe('hi there');
  });
});
