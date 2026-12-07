import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AccountMenu, Canopy, Kbd, Segmented, Select, SignInScreen, SyncAvatar, Toast, initialsOf, maskEmail, nameFromEmail } from '../src/index.js';

const brand = { name: 'notes', accent: '#5B3BE0', glyph: 'N' };
const noop = () => {};

describe('initialsOf', () => {
  it('takes the first and last word of a name', () => {
    expect(initialsOf('Sam Lee Park')).toBe('SP');
    expect(initialsOf('Sam')).toBe('SA');
  });
  it("reads an email's name part, split on dots, dashes and underscores", () => {
    expect(initialsOf('sam.lee@example.com')).toBe('SL');
    expect(initialsOf('first_last@example.com')).toBe('FL');
  });
  it('never returns an empty string', () => {
    expect(initialsOf('')).toBe('?');
  });
});

describe('maskEmail', () => {
  it('keeps the first letter and the domain', () => {
    expect(maskEmail('sam.lee@example.com')).toBe('s••••@example.com');
    expect(maskEmail('a@b.co')).toBe('a••••@b.co');
  });
  it('never echoes something that is not an email', () => {
    expect(maskEmail('no-at-sign')).toBe('••••');
    expect(maskEmail('@example.com')).toBe('••••');
  });
});

describe('nameFromEmail', () => {
  it('turns separators into spaces and capitalizes each word', () => {
    expect(nameFromEmail('ann_lee-smith@x.org')).toBe('Ann Lee Smith');
  });
  it('falls back to You when nothing is left', () => {
    expect(nameFromEmail('._@x.org')).toBe('You');
  });
});

describe('account components', () => {
  it('names the footer account button from what it shows, then the menu and the sync state', () => {
    const html = renderToStaticMarkup(<AccountMenu name="Sam Lee" detail="notes.example" sync="offline" items={[]} />);
    // No aria-label: it would replace the visible name, which voice control users say (WCAG 2.5.3).
    expect(html).not.toContain('aria-label="Account');
    expect(html).toContain('<span class="cn-account-name">Sam Lee</span><span class="cn-account-detail">notes.example</span><span class="cn-visually-hidden">, Account, Offline</span>');
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('data-sync="offline"');
  });

  it('says the sync state once when it is the detail line', () => {
    const html = renderToStaticMarkup(<AccountMenu name="Sam Lee" sync="offline" items={[]} />);
    expect(html).toContain('<span class="cn-account-detail">Offline</span><span class="cn-visually-hidden">, Account</span>');
  });

  it('names the avatar-only account button with visually hidden text', () => {
    const html = renderToStaticMarkup(<AccountMenu name="Sam Lee" sync="offline" variant="sheet" items={[]} />);
    expect(html).not.toContain('aria-label="Account');
    expect(html).toContain('<span class="cn-visually-hidden">Account: Sam Lee, Offline</span>');
  });

  it('omits sync ring and status from footer AccountMenu when sync is omitted', () => {
    const withDetail = renderToStaticMarkup(<AccountMenu name="Sam Lee" detail="Owner" items={[]} />);
    expect(withDetail).not.toContain('cn-avatar-ring');
    expect(withDetail).not.toContain('data-sync');
    expect(withDetail).not.toContain('aria-label="Account');
    expect(withDetail).not.toContain('undefined');
    expect(withDetail).not.toContain('Synced');
    expect(withDetail).toContain('class="cn-avatar"');
    expect(withDetail).toContain('aria-hidden="true"');
    expect(withDetail).toContain('<span class="cn-account-name">Sam Lee</span><span class="cn-account-detail">Owner</span><span class="cn-visually-hidden">, Account</span>');

    const nameOnly = renderToStaticMarkup(<AccountMenu name="Sam Lee" items={[]} />);
    expect(nameOnly).not.toContain('cn-avatar-ring');
    expect(nameOnly).not.toContain('data-sync');
    expect(nameOnly).not.toContain('cn-account-detail');
    expect(nameOnly).not.toContain('undefined');
    expect(nameOnly).toContain('<span class="cn-account-name">Sam Lee</span><span class="cn-visually-hidden">, Account</span>');
  });

  it('omits sync status from sheet AccountMenu visually hidden label when sync is omitted', () => {
    const html = renderToStaticMarkup(<AccountMenu name="Sam Lee" variant="sheet" items={[]} />);
    expect(html).not.toContain('aria-label="Account');
    expect(html).toContain('<span class="cn-visually-hidden">Account: Sam Lee</span>');
    expect(html).not.toContain('cn-avatar-ring');
    expect(html).not.toContain('data-sync');
    expect(html).not.toContain('undefined');
  });

  it('draws SyncAvatar without a ring when sync is omitted, and preserves all sync states', () => {
    const plain = renderToStaticMarkup(<SyncAvatar name="Sam Lee" />);
    expect(plain).not.toContain('cn-avatar-ring');
    expect(plain).not.toContain('data-sync');
    expect(plain).not.toContain('cn-avatar-badge');
    expect(plain).toContain('class="cn-avatar"');
    expect(plain).toContain('aria-hidden="true"');
    expect(plain).toContain('>SL<');

    for (const sync of ['synced', 'syncing', 'offline', 'signin'] as const) {
      const html = renderToStaticMarkup(<SyncAvatar name="Sam Lee" sync={sync} />);
      expect(html).toContain('class="cn-avatar-ring"');
      expect(html).toContain(`data-sync="${sync}"`);
      if (sync === 'signin') expect(html).toContain('class="cn-avatar-badge"');
      else expect(html).not.toContain('cn-avatar-badge');
    }
  });

  it('offers "Continue as" for a remembered account, in the brand frame', () => {
    const html = renderToStaticMarkup(
      <Canopy brand={brand}>
        <SignInScreen tagline="Write it down." remembered={{ name: 'Sam Lee', masked: 's••••@example.com' }} onSignIn={noop} onForget={noop} />
      </Canopy>,
    );
    expect(html).toContain('Welcome back');
    expect(html).toContain('Continue as Sam');
    expect(html).toContain('Remove this account from this device');
    expect(html).toContain('>N<');
  });

  it('says the app name in the plain sign-in title', () => {
    const html = renderToStaticMarkup(
      <Canopy brand={brand}>
        <SignInScreen appName="Notes" tagline="Write it down." remembered={null} onSignIn={noop} onForget={noop} />
      </Canopy>,
    );
    expect(html).toContain('Sign in to Notes');
  });
});

describe('controls', () => {
  it('makes the segmented switch a radio group with one tab stop', () => {
    const html = renderToStaticMarkup(
      <Segmented
        label="Layout"
        value="board"
        options={[
          { value: 'list', label: 'List' },
          { value: 'board', label: 'Board' },
        ]}
        onChange={noop}
      />,
    );
    expect(html).toContain('role="radiogroup" aria-label="Layout"');
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
    expect(html).toContain('aria-checked="true" tabindex="0">Board');
  });

  it('renders select, toast and key caps with their classes and roles', () => {
    const html = renderToStaticMarkup(
      <>
        <Select aria-label="Sort" defaultValue="a">
          <option value="a">A</option>
        </Select>
        <Toast action={<button type="button" className="cn-btn">Undo</button>}>Task done</Toast>
        <Kbd>K</Kbd>
      </>,
    );
    expect(html).toContain('class="cn-select"');
    expect(html).toContain('role="status"');
    expect(html).toContain('<kbd class="cn-kbd">K</kbd>');
  });
});
