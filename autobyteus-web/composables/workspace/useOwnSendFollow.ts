import { watch } from 'vue';

/**
 * DC-007 (autobyteus-279, REQ-009): your own send moves the conversation to your message and follows the reply, even when
 * you had scrolled up to read; activity you did not cause still waits behind "Jump to latest". `follow` is the feed's own
 * move to the latest (stick to the bottom, nothing unseen). A send is a new last message of your own, the rows' then the
 * pending tray's (autobyteus-688 C-3): earlier rows put before the view's (C-4) are not one.
 */
export const useOwnSendFollow = (
  messages: () => ReadonlyArray<{ type?: string }> | undefined,
  follow: () => void,
): void => {
  watch(() => messages()?.at(-1), (last, previous) => {
    if (!last || last === previous || last.type !== 'user') return;
    follow();
  });
};
