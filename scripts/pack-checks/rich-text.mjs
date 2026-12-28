export default {
  package: 'rich-text',
  ssr: `assert.equal(typeof pkg.RichTextField, 'function');
assert.equal(pkg.safeImageUrl('javascript:alert(1)'), null);
// Tiptap mounts its editor on the client; its existing SSR output is an empty host.
assert.equal(renderToString(h(pkg.RichText, { value: '**Hello**' })), '<div></div>');
assert(renderToString(h(pkg.AttachedFiles, { files: [{ key: '1', name: 'notes.txt', size: 42 }], onRemove() {} })).includes('notes.txt'));`,
  types: { values: ['RichTextField'], types: ['RichTextFieldProps'] },
};
