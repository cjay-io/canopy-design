import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AccountMenu, Canopy, ProviderButton, Kbd, Segmented, Select, SignInScreen, Toast, initialsOf, maskEmail, nameFromEmail } from '../src/index.js';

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
  it('names the account button with the person and the sync state', () => {
    const html = renderToStaticMarkup(<AccountMenu name="Sam Lee" sync="offline" items={[]} />);
    expect(html).toContain('aria-label="Account: Sam Lee, Offline"');
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('data-sync="offline"');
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

describe('ProviderButton', () => {
  it('is a real button named "Continue with" the provider, with its mark hidden from readers', () => {
    const html = renderToStaticMarkup(<ProviderButton provider="linkedin" />);
    expect(html).toMatch(/^<button type="button" class="cn-btn cn-btn-provider">/);
    expect(html).toContain('Continue with LinkedIn');
    expect(html).toContain('aria-hidden="true"');
  });
  it('takes its own label', () => {
    expect(renderToStaticMarkup(<ProviderButton provider="google">Sign up with Google</ProviderButton>)).toContain('Sign up with Google</button>');
  });
});
