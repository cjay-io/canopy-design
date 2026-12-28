export default {
  package: 'core',
  ssr: `for (const name of ['ChatPanel', 'ToolCallCard', 'ChatComposer', 'useDictation']) assert.equal(typeof core[name], 'function');
const chatHtml = renderToString(h(core.Canopy, { brand: { name: 'Pack chat', accent: '#1A7F53' } }, h(core.ChatPanel, { label: 'Conversation', composer: h(core.ChatComposer, { value: '', onChange() {}, onSend() {}, dictation: true }) }, h(core.ToolCallCard, { name: 'Search ledger', status: 'done' }))));
assert(chatHtml.includes('cn-chat') && chatHtml.includes('Search ledger') && chatHtml.includes('cn-chat-composer'));`,
  types: { values: ['ChatPanel', 'ToolCallCard', 'ChatComposer', 'useDictation'], types: ['ChatPanelProps', 'ToolCallCardProps', 'ChatComposerProps', 'DictationControls'] },
};
