import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { EditorContent, Extension, NodeViewWrapper, ReactNodeViewRenderer, useEditor, useEditorState, type Editor, type NodeViewProps } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Table, TableCell, TableHeader, TableRow, renderTableToMarkdown } from '@tiptap/extension-table';
import { Markdown } from '@tiptap/markdown';
import { TextSelection } from '@tiptap/pm/state';
import { IconButton, cx, Icon, type IconName } from '@canopy-design/react';

/* Rich text: a field that edits Markdown as formatted text, the same text drawn read-only, and the files waiting to go with it. */

/** A picture to put in the text: `src` is what the Markdown keeps, `alt` its words. */
export interface InlineImage {
  src: string;
  alt: string;
}

/**
 * Turns a picture's `src` into an address the browser may load, or null to
 * show its words instead. Return a promise when it has to be fetched first.
 */
export type ImageResolver = (src: string) => string | null | Promise<string | null>;

/** "830 B", "42 KB", "3.1 MB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Files from a paste or a drop, whichever way the browser hands them over. */
export function filesOf(data: DataTransfer | null): File[] {
  if (!data) return [];
  const fromItems = [...(data.items ?? [])].filter((i) => i.kind === 'file').map((i) => i.getAsFile()).filter((f): f is File => f !== null);
  return fromItems.length ? fromItems : [...(data.files ?? [])];
}

/**
 * Only a paste that is nothing but files is an upload. A spreadsheet copies
 * its cells as text and as a picture of them, and the text is what a person
 * pasting cells wants.
 */
const pastedFiles = (data: DataTransfer | null) => (data && data.getData('text/plain') === '' ? filesOf(data) : []);

/**
 * The field's current resolver. A node view is made by TipTap, not by
 * React's tree, so it reads the resolver through this and hears when the
 * app hands over a new one, such as once a sign-in token arrives.
 */
class ResolverBox {
  private listeners = new Set<() => void>();
  constructor(public current: ImageResolver | undefined) {}
  set(next: ImageResolver | undefined) {
    if (next === this.current) return;
    this.current = next;
    for (const listen of this.listeners) listen();
  }
  subscribe(listen: () => void) {
    this.listeners.add(listen);
    return () => void this.listeners.delete(listen);
  }
}

function useResolverBox(resolveImage: ImageResolver | undefined) {
  const [box] = useState(() => new ResolverBox(resolveImage));
  useEffect(() => box.set(resolveImage), [box, resolveImage]);
  return box;
}

/**
 * An address a picture may load from and open as a link: the web, an object
 * URL, an embedded raster picture, or a path on the app's own site. Anything
 * else, a `javascript:` address above all, shows the picture's words.
 */
const SAFE_IMAGE = /^(?:https?:\/\/|blob:|data:image\/(?:png|jpeg|gif|webp|avif|bmp);|\/(?!\/)|\.{1,2}\/)/i;
export const safeImageUrl = (url: string | null | undefined): string | null => (url && SAFE_IMAGE.test(url.trim()) ? url.trim() : null);

function ImageView({ node, editor, resolver }: NodeViewProps & { resolver: ResolverBox }) {
  const { src, alt } = node.attrs as { src: string | null; alt: string | null };
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  const [version, setVersion] = useState(0);
  useEffect(() => resolver.subscribe(() => setVersion((v) => v + 1)), [resolver]);
  useEffect(() => {
    let live = true;
    const resolve = resolver.current;
    const out = !src ? null : resolve ? resolve(src) : src;
    Promise.resolve(out).then(
      (u) => live && setUrl(safeImageUrl(u)),
      () => live && setUrl(null),
    );
    return () => {
      live = false;
    };
  }, [resolver, src, version]);
  return (
    <NodeViewWrapper as="span" data-drag-handle="" className="cn-rt-image">
      {url ? (
        editor.isEditable ? (
          <img src={url} alt={alt ?? ''} />
        ) : (
          <a href={url} target="_blank" rel="noreferrer noopener">
            <img src={url} alt={alt ?? ''} />
          </a>
        )
      ) : (
        <span className="cn-rt-image-missing">
          <Icon name="image" size={14} />
          {alt || 'Picture'}
        </span>
      )}
    </NodeViewWrapper>
  );
}

// Inline, as Markdown has it: `![a](b)` sits inside a paragraph, so a block image would not survive a round trip.
const inlineImage = (resolver: ResolverBox) =>
  Image.extend({
    addNodeView() {
      return ReactNodeViewRenderer((props: NodeViewProps) => <ImageView {...props} resolver={resolver} />, { as: 'span' });
    },
  }).configure({ inline: true });

/** A GFM table, with Tab moving between cells and out of the editor from the last one, as it does everywhere else. */
const MarkdownTable = Table.extend({
  renderMarkdown: (node, helpers) =>
    renderTableToMarkdown(node, {
      ...helpers,
      // A pipe in a cell would split the row, so it is written `\|`.
      renderChildren: (nodes, separator) => helpers.renderChildren(nodes, separator).replace(/(\\*)\|/g, (pipe, slashes: string) => (slashes.length % 2 === 0 ? `${slashes}\\|` : pipe)),
    }).replace(/^\n+|\n+$/g, ''),
  addKeyboardShortcuts() {
    return {
      ...this.parent?.(),
      Tab: () => this.editor.commands.goToNextCell(),
      'Shift-Tab': () => this.editor.commands.goToPreviousCell(),
    };
  },
});

// A Markdown cell is one line, so a cell holds one paragraph.
const Cell = TableCell.extend({ content: 'paragraph' });
const HeaderCell = TableHeader.extend({ content: 'paragraph' });

/**
 * Enter sends, for a message box. Inside a list or a code block Enter keeps
 * its usual job (a new item, a new line), and Mod+Enter sends from anywhere.
 */
const submitOnEnter = (submit: { current: (() => void) | undefined }) =>
  Extension.create({
    name: 'submitOnEnter',
    priority: 1000,
    addKeyboardShortcuts() {
      const send = () => {
        if (!submit.current) return false;
        submit.current();
        return true;
      };
      return {
        Enter: () => (this.editor.isActive('listItem') || this.editor.isActive('taskItem') || this.editor.isActive('codeBlock') ? false : send()),
        'Mod-Enter': send,
      };
    },
  });

const extensions = (resolver: ResolverBox, submit: { current: (() => void) | undefined } = { current: undefined }) => [
  StarterKit.configure({
    // Markdown has no underline, so offering it would write what the text cannot keep.
    underline: false,
    heading: { levels: [2, 3] },
    link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noreferrer noopener nofollow', target: '_blank' } },
  }),
  inlineImage(resolver),
  TaskList,
  TaskItem.configure({ nested: true }),
  MarkdownTable.configure({ renderWrapper: true }),
  TableRow,
  HeaderCell,
  Cell,
  Markdown,
  // Always there, and idle while the field has no onSubmit, so one given later still sends.
  submitOnEnter(submit),
];

interface LooseNode {
  type?: string;
  content?: LooseNode[];
  [key: string]: unknown;
}

/**
 * A line that is only an image parses as a bare inline node at the top of
 * the document, which the schema does not allow; wrap such runs in a
 * paragraph like every other line.
 */
function repair(editor: Editor) {
  const json = editor.getJSON() as LooseNode;
  const content = json.content ?? [];
  const inline = (n: LooseNode) => editor.schema.nodes[n.type ?? '']?.isInline === true;
  if (!content.some(inline)) return;
  const out: LooseNode[] = [];
  let run: LooseNode[] = [];
  const flush = () => {
    if (run.length) out.push({ type: 'paragraph', content: run });
    run = [];
  };
  for (const n of content) {
    if (inline(n)) run.push(n);
    else {
      flush();
      out.push(n);
    }
  }
  flush();
  editor.commands.setContent({ ...json, content: out }, { emitUpdate: false });
}

const markdownOf = (editor: Editor) => editor.getMarkdown().trimEnd();

interface Tool {
  label: string;
  icon: IconName;
  active?: (e: Editor) => boolean;
  run: (e: Editor) => void;
  /** Shown only where it can act: the row and column tools, inside a table. */
  shown?: (e: Editor) => boolean;
}

const inTable = (e: Editor) => e.isActive('table');

/** What `tools="basic"` keeps: enough for a chat message. */
const BASIC = new Set(['Bold', 'Italic', 'Inline code', 'Bulleted list', 'Numbered list']);

const TOOLS: Tool[] = [
  { label: 'Bold', icon: 'bold', active: (e) => e.isActive('bold'), run: (e) => e.chain().focus().toggleBold().run() },
  { label: 'Italic', icon: 'italic', active: (e) => e.isActive('italic'), run: (e) => e.chain().focus().toggleItalic().run() },
  { label: 'Strikethrough', icon: 'strike', active: (e) => e.isActive('strike'), run: (e) => e.chain().focus().toggleStrike().run() },
  { label: 'Inline code', icon: 'code', active: (e) => e.isActive('code'), run: (e) => e.chain().focus().toggleCode().run() },
  { label: 'Heading', icon: 'heading', active: (e) => e.isActive('heading', { level: 2 }), run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run() },
  { label: 'Bulleted list', icon: 'listBullet', active: (e) => e.isActive('bulletList'), run: (e) => e.chain().focus().toggleBulletList().run() },
  { label: 'Numbered list', icon: 'listNumbered', active: (e) => e.isActive('orderedList'), run: (e) => e.chain().focus().toggleOrderedList().run() },
  { label: 'Checklist', icon: 'listCheck', active: (e) => e.isActive('taskList'), run: (e) => e.chain().focus().toggleTaskList().run() },
  { label: 'Quote', icon: 'quote', active: (e) => e.isActive('blockquote'), run: (e) => e.chain().focus().toggleBlockquote().run() },
  { label: 'Code block', icon: 'codeBlock', active: (e) => e.isActive('codeBlock'), run: (e) => e.chain().focus().toggleCodeBlock().run() },
  { label: 'Divider', icon: 'divider', run: (e) => e.chain().focus().setHorizontalRule().run() },
  // Inside a table it would split the table around a new one.
  { label: 'Table', icon: 'table', shown: (e) => !inTable(e), run: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
  { label: 'Add row below', icon: 'rowAdd', shown: inTable, run: (e) => e.chain().focus().addRowAfter().run() },
  { label: 'Add column right', icon: 'columnAdd', shown: inTable, run: (e) => e.chain().focus().addColumnAfter().run() },
  { label: 'Delete row', icon: 'rowRemove', shown: inTable, run: (e) => e.chain().focus().deleteRow().run() },
  { label: 'Delete column', icon: 'columnRemove', shown: inTable, run: (e) => e.chain().focus().deleteColumn().run() },
  { label: 'Delete table', icon: 'tableRemove', shown: inTable, run: (e) => e.chain().focus().deleteTable().run() },
];

function Toolbar({ editor, disabled, attach, tools }: { editor: Editor; disabled?: boolean; attach?: ReactNode; tools: Tool[] }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => tools.map((t) => ({ active: t.active?.(e) ?? false, shown: t.shown?.(e) ?? true })),
  });
  return (
    <div className="cn-rt-bar" role="toolbar" aria-label="Formatting">
      {tools.map((tool, i) =>
        state[i]!.shown ? (
          <IconButton
            key={tool.label}
            icon={tool.icon}
            label={tool.label}
            className="cn-rt-tool"
            disabled={disabled}
            aria-pressed={tool.active ? state[i]!.active : undefined}
            // Keep the selection in the editor: a click would otherwise blur it before the command runs.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => tool.run(editor)}
          />
        ) : null,
      )}
      {attach}
    </div>
  );
}

export interface RichTextFieldProps {
  /** The visible label. It names the editor. */
  label: string;
  hint?: ReactNode;
  error?: ReactNode;
  /** The text, as Markdown. */
  value: string;
  /** Every change, as Markdown. */
  onChange: (markdown: string) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Marks the editor required for assistive technology; checking it stays the app's job. */
  required?: boolean;
  /**
   * Files pasted, dropped or picked with Attach. Return pictures to put in
   * the text where the cursor or the drop was; anything else is the app's
   * to keep, such as in an `AttachedFiles` list. Without it, files are
   * refused and there is no Attach button.
   */
  onFiles?: (files: File[]) => void | InlineImage[] | Promise<void | InlineImage[]>;
  /** Called when `onFiles` throws or rejects, so the app can say the files were not taken. */
  onFilesError?: (error: unknown) => void;
  /** The file picker's `accept`. */
  accept?: string;
  /** Turns a picture's `src` into an address to show; see `ImageResolver`. */
  resolveImage?: ImageResolver;
  /** `basic` keeps bold, italic, inline code and the lists: a chat message's worth. */
  tools?: 'full' | 'basic';
  /** How many lines tall the text starts. */
  rows?: number;
  /** How many lines it grows to before it scrolls. */
  maxRows?: number;
  /**
   * Makes Enter send, as in a chat: Shift+Enter breaks the line, Enter in a
   * list or code block keeps its usual job, and Mod+Enter always sends.
   */
  onSubmit?: () => void;
  /**
   * Sees pasted text before it goes in. Return true to take it, such as to
   * keep a long paste as a file instead; the text then stays out.
   */
  onPasteText?: (text: string) => boolean;
  /** Keeps the label for assistive technology only, where the place says what the field is for. */
  hideLabel?: boolean;
  className?: string;
}

/** The content's height, in lines of `.cn-prose` text plus its padding. */
const lines = (n: number) => `calc(${n} * 1.55em + 20px)`;

/**
 * Formatted text for people who never write Markdown: a formatting bar,
 * Markdown shortcuts as you type (`- `, `## `, `**`), links made from what
 * is pasted or typed, and files pasted or dropped straight in. The value
 * in and out is Markdown, so an app stores plain text and an assistant
 * reads it as it is.
 */
export function RichTextField({
  label,
  hint,
  error,
  value,
  onChange,
  placeholder,
  disabled,
  required,
  onFiles,
  onFilesError,
  accept,
  resolveImage,
  tools = 'full',
  rows,
  maxRows,
  onSubmit,
  onPasteText,
  hideLabel,
  className,
}: RichTextFieldProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const hintId = hint || error ? `${id}-hint` : undefined;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onFilesRef = useRef(onFiles);
  onFilesRef.current = onFiles;
  // What this editor last said the value was: a different value from the app is a reset, such as clearing after Send.
  const said = useRef(value);
  const picker = useRef<HTMLInputElement>(null);
  const resolver = useResolverBox(resolveImage);
  const onFilesErrorRef = useRef(onFilesError);
  onFilesErrorRef.current = onFilesError;
  const onSubmitRef = useRef(onSubmit);
  onSubmitRef.current = onSubmit;
  const onPasteTextRef = useRef(onPasteText);
  onPasteTextRef.current = onPasteText;

  const take = async (editor: Editor, files: File[]) => {
    const handle = onFilesRef.current;
    if (!handle || !files.length) return;
    let images: void | InlineImage[];
    try {
      images = await handle(files);
    } catch (e) {
      // Tell the app, which says so beside the field; with no handler, say it where a developer will see it.
      if (onFilesErrorRef.current) onFilesErrorRef.current(e);
      else console.error(e);
      return;
    }
    if (images && images.length && !editor.isDestroyed) {
      editor
        .chain()
        .focus()
        .insertContent(images.map((i) => ({ type: 'image', attrs: { src: i.src, alt: i.alt } })))
        .run();
    }
  };

  const attrs = (): Record<string, string> => ({
    role: 'textbox',
    'aria-multiline': 'true',
    'aria-labelledby': labelId,
    ...(hintId && { 'aria-describedby': hintId }),
    ...(error ? { 'aria-invalid': 'true' } : {}),
    ...(required && { 'aria-required': 'true' }),
    ...(placeholder && { 'aria-placeholder': placeholder }),
    ...(rows && { style: `min-height: ${lines(rows)}` }),
    class: 'cn-rt-content cn-prose',
  });

  const editor = useEditor({
    extensions: extensions(resolver, onSubmitRef),
    content: value,
    contentType: 'markdown',
    editable: !disabled,
    onCreate: ({ editor: made }) => repair(made),
    onUpdate: ({ editor: e }) => {
      const md = markdownOf(e);
      said.current = md;
      onChangeRef.current(md);
    },
    editorProps: {
      attributes: attrs(),
      handlePaste: (_view, event) => {
        const files = pastedFiles(event.clipboardData);
        if (!files.length) {
          const text = event.clipboardData?.getData('text/plain') ?? '';
          if (!text || !onPasteTextRef.current?.(text)) return false;
          event.preventDefault();
          return true;
        }
        if (!onFilesRef.current) return false;
        event.preventDefault();
        void take(editor, files);
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        const files = moved ? [] : filesOf(event.dataTransfer);
        if (!files.length || !onFilesRef.current) return false;
        event.preventDefault();
        // Land where the files were dropped, not where the cursor was.
        const at = view.posAtCoords({ left: event.clientX, top: event.clientY });
        if (at) view.dispatch(view.state.tr.setSelection(TextSelection.near(view.state.doc.resolve(at.pos))));
        void take(editor, files);
        return true;
      },
    },
  });

  useEffect(() => {
    if (editor.isDestroyed) return;
    // Never emit an update here: it would report the old words back to the app while it clears the box after a send.
    editor.setEditable(!disabled, false);
    editor.setOptions({ editorProps: { ...editor.options.editorProps, attributes: attrs() } });
    // attrs() reads only the props listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, disabled, error, required, placeholder, hintId, labelId, rows]);

  useEffect(() => {
    if (editor.isDestroyed || value === said.current) return;
    said.current = value;
    editor.commands.setContent(value, { contentType: 'markdown', emitUpdate: false });
    repair(editor);
  }, [editor, value]);

  const empty = useEditorState({ editor, selector: ({ editor: e }) => e.isEmpty });

  const attach = onFiles ? (
    <>
      <span className="cn-rt-sep" aria-hidden="true" />
      <input
        ref={picker}
        type="file"
        multiple
        accept={accept}
        hidden
        tabIndex={-1}
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = '';
          void take(editor, files);
        }}
      />
      <IconButton icon="paperclip" label="Attach files" className="cn-rt-tool" disabled={disabled} onClick={() => picker.current?.click()} />
    </>
  ) : null;

  return (
    <div className={cx('cn-field', className)} data-invalid={error ? 'true' : undefined}>
      <span className={hideLabel ? 'cn-visually-hidden' : 'cn-label'} id={labelId} onClick={() => editor.commands.focus()}>
        {label}
      </span>
      <div className="cn-rt" data-disabled={disabled ? 'true' : undefined}>
        <Toolbar editor={editor} disabled={disabled} attach={attach} tools={tools === 'basic' ? TOOLS.filter((t) => BASIC.has(t.label)) : TOOLS} />
        <div className="cn-rt-body" style={maxRows ? { maxHeight: lines(maxRows), overflowY: 'auto' } : undefined}>
          {empty && placeholder ? (
            <p className="cn-rt-placeholder" aria-hidden="true">
              {placeholder}
            </p>
          ) : null}
          <EditorContent editor={editor} />
        </div>
      </div>
      {hintId ? (
        <span className="cn-hint" id={hintId}>
          {error ?? hint}
        </span>
      ) : null}
    </div>
  );
}

export interface RichTextProps {
  /** The text, as Markdown. */
  value: string;
  /** Names the text for assistive technology, such as "Message from Dana". */
  label?: string;
  /** Turns a picture's `src` into an address to show; see `ImageResolver`. Without it, pictures load from their `src` as written. Either way only a safe address is used (see `safeImageUrl`). */
  resolveImage?: ImageResolver;
  className?: string;
}

/**
 * Markdown drawn the way RichTextField draws it, with nothing to edit: a
 * message, a note, a description. Raw HTML in the text is never drawn as
 * HTML, and links open in a new tab.
 */
export function RichText({ value, label, resolveImage, className }: RichTextProps) {
  const resolver = useResolverBox(resolveImage);
  const attributes = () => ({ role: 'document', ...(label && { 'aria-label': label }), class: cx('cn-prose', className) });
  // One editor for the life of the component: a streamed reply changes `value` many times a second, and rebuilding Tiptap each time is heavy.
  const editor = useEditor({
    extensions: extensions(resolver),
    content: value,
    contentType: 'markdown',
    editable: false,
    onCreate: ({ editor: made }) => repair(made),
    // A document is read-only by its role: aria-readonly is not allowed on it (axe aria-allowed-attr, critical).
    editorProps: { attributes: attributes() },
  });
  const shown = useRef(value);
  useEffect(() => {
    if (!editor || editor.isDestroyed || value === shown.current) return;
    shown.current = value;
    editor.commands.setContent(value, { contentType: 'markdown', emitUpdate: false });
    repair(editor);
  }, [editor, value]);
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.setOptions({ editorProps: { attributes: attributes() } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, label, className]);
  return <EditorContent editor={editor} />;
}

export interface AttachedFile {
  /** Unique within the list. */
  key: string;
  name: string;
  /** In bytes. */
  size: number;
  /** A picture's preview, such as an object URL. */
  preview?: string;
}

export interface AttachedFilesProps {
  files: AttachedFile[];
  /** Adds a remove button to each file. */
  onRemove?: (key: string) => void;
  label?: string;
}

/** Files waiting to go with a message: each with its size, and a button to take it off. */
export function AttachedFiles({ files, onRemove, label = 'Attached files' }: AttachedFilesProps) {
  if (!files.length) return null;
  return (
    <ul className="cn-attached" aria-label={label}>
      {files.map((f) => (
        <li key={f.key} className="cn-attached-file">
          {f.preview ? <img src={f.preview} alt="" /> : <Icon name="file" size={16} />}
          <span className="cn-attached-name">{f.name}</span>
          <span className="cn-attached-size">{formatBytes(f.size)}</span>
          {onRemove ? <IconButton icon="close" label={`Remove ${f.name}`} className="cn-attached-remove" onClick={() => onRemove(f.key)} /> : null}
        </li>
      ))}
    </ul>
  );
}
