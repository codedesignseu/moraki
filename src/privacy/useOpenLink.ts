import * as WebBrowser from 'expo-web-browser';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Linking } from 'react-native';

/** What to read out or type by hand: the address without its scheme. */
function addressOf(url: string): string {
  return url.replace(/^(https?:\/\/|mailto:)/, '').replace(/\/$/, '');
}

/**
 * A web page opens in the in-app browser (SFSafariViewController on iOS,
 * Custom Tabs on Android), so reading the Terms or the Privacy Policy does not
 * leave the screen that asks someone to agree to them, and it needs no default
 * browser app (MORAKI-6). If the in-app browser can't open, the system gets
 * the address instead. An email address always goes to the system.
 */
async function open(url: string): Promise<void> {
  if (/^https?:\/\//.test(url)) {
    try {
      await WebBrowser.openBrowserAsync(url);
      return;
    } catch {
      // fall through to the system
    }
  }
  await Linking.openURL(url);
}

/**
 * Opens a page or an email address, and says so when the phone can't (MORAKI-6):
 * no browser or mail app to hand it to, or the system refusing. The address is
 * in the message, so the Terms and the Privacy Policy can still be reached from
 * the screens that ask someone to agree to them.
 *
 * An Alert rather than a line on the screen: the four screens that open links
 * share this, two of them as modals, and it needs no room on any of them.
 */
export function useOpenLink(): (url: string) => void {
  const { t } = useTranslation();
  return useCallback(
    (url: string) => {
      open(url).catch(() => {
        Alert.alert(t('openLink.title'), t('openLink.body', { address: addressOf(url) }), [
          { text: t('openLink.ok') },
        ]);
      });
    },
    [t],
  );
}
