import { fireEvent, screen, waitFor, within } from 'expo-router/testing-library';
import * as WebBrowser from 'expo-web-browser';
import { Alert, Linking } from 'react-native';

import type { EventsRepository } from '@/db/repositories/events';
import { legalLink } from '@/features/privacy/AboutScreen';
import { createHarness, renderApp } from '@/testing/appHarness';

jest.mock('@/ui/deviceTimeZone', () => ({ deviceTimeZone: () => 'Europe/Nicosia' }));

const NOW = Date.parse('2026-10-28T12:00:00Z');
let repo: EventsRepository;

beforeEach(async () => {
  ({ repo } = await createHarness(NOW));
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

async function openAbout() {
  await renderApp(repo);
  await fireEvent.press(screen.getByRole('button', { name: /Settings/ }));
  await fireEvent.press(await screen.findByRole('button', { name: 'About Moraki' }));
  return within(await screen.findByTestId('about-disclaimer'));
}

describe('the disclaimer', () => {
  it('is reachable from Settings and says the app is not a medical device', async () => {
    const card = await openAbout();
    expect(card.getByText('Moraki is a notebook, not a medical device')).toBeOnTheScreen();
    expect(card.getByText(/not a substitute for your pediatrician/)).toBeOnTheScreen();
  });

  it('says plainly that it never reads anything into a number', async () => {
    const card = await openAbout();
    expect(card.getByText(/never tells you what a number means/)).toBeOnTheScreen();
    expect(card.getByText(/no warnings, no ranges and no colours/)).toBeOnTheScreen();
  });

  it('points somewhere real when a caregiver is worried now', async () => {
    const card = await openAbout();
    expect(card.getByText(/contact your doctor or your local emergency number/)).toBeOnTheScreen();
  });

  it('is visible in Settings without opening it', async () => {
    await renderApp(repo);
    await fireEvent.press(screen.getByRole('button', { name: /Settings/ }));
    expect(
      within(await screen.findByTestId('settings-about')).getByText(
        'Moraki is a notebook, not a medical device',
      ),
    ).toBeOnTheScreen();
  });

  it('describes what the app does without promising anything about the baby', async () => {
    await openAbout();
    const what = within(screen.getByTestId('about-what'));
    expect(what.getByText(/as you log them/)).toBeOnTheScreen();
    expect(what.getByText(/works with no signal/)).toBeOnTheScreen();
  });

  it('links to the privacy policy, terms and support, as App Store guideline 5.1.1(i) asks', async () => {
    const browsed = jest
      .spyOn(WebBrowser, 'openBrowserAsync')
      .mockResolvedValue({ type: WebBrowser.WebBrowserResultType.OPENED });
    const opened = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    await openAbout();
    const legal = within(screen.getByTestId('about-legal'));
    await fireEvent.press(legal.getByRole('button', { name: 'Privacy policy' }));
    await fireEvent.press(legal.getByRole('button', { name: 'Terms of use' }));
    await fireEvent.press(legal.getByRole('button', { name: 'Help and support' }));
    await fireEvent.press(legal.getByRole('button', { name: 'Email us' }));
    await waitFor(() => expect(opened).toHaveBeenCalledTimes(1));
    expect(browsed.mock.calls.map(([url]) => url)).toEqual([
      'https://moraki.app/privacy/',
      'https://moraki.app/terms/',
      'https://moraki.app/support/',
    ]);
    expect(opened.mock.calls.map(([url]) => url)).toEqual(['mailto:hello@moraki.app']);
    expect(legal.getByText(/hello@moraki.app/)).toBeOnTheScreen();
  });

  it('hands a page to the system when the in-app browser cannot open it (MORAKI-6)', async () => {
    jest.spyOn(WebBrowser, 'openBrowserAsync').mockRejectedValue(new Error('No browser'));
    const opened = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await openAbout();
    const legal = within(screen.getByTestId('about-legal'));
    await fireEvent.press(legal.getByRole('button', { name: 'Terms of use' }));
    await waitFor(() => expect(opened).toHaveBeenCalledWith('https://moraki.app/terms/'));
    expect(alert).not.toHaveBeenCalled();
  });

  it.each([
    ['Terms of use', 'moraki.app/terms'],
    ['Email us', 'hello@moraki.app'],
  ])('gives the address when the phone cannot open "%s" (MORAKI-6)', async (name, address) => {
    jest.spyOn(WebBrowser, 'openBrowserAsync').mockRejectedValue(new Error('No browser'));
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('Unable to open URL'));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await openAbout();
    const legal = within(screen.getByTestId('about-legal'));
    await fireEvent.press(legal.getByRole('button', { name }));
    await waitFor(() => expect(alert).toHaveBeenCalledTimes(1));
    expect(alert).toHaveBeenCalledWith('The link didn’t open', `You can find it at ${address}.`, [
      { text: 'OK' },
    ]);
  });

  it('says nothing when the link opens', async () => {
    jest
      .spyOn(WebBrowser, 'openBrowserAsync')
      .mockResolvedValue({ type: WebBrowser.WebBrowserResultType.OPENED });
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await openAbout();
    const legal = within(screen.getByTestId('about-legal'));
    await fireEvent.press(legal.getByRole('button', { name: 'Terms of use' }));
    expect(alert).not.toHaveBeenCalled();
  });
});

describe('legalLink', () => {
  it('sends a Greek reader to the Greek pages', () => {
    expect(legalLink('privacy', 'el')).toBe('https://moraki.app/el/privacy/');
    expect(legalLink('terms', 'el-GR')).toBe('https://moraki.app/el/terms/');
    expect(legalLink('support', 'en')).toBe('https://moraki.app/support/');
  });
});
