import React from 'react';
import { getDraftThreadIds } from '../api/email';
import type { Mailbox } from '../api/types';
import { useEmailStore } from '../stores/email-store';

const NONE: ReadonlySet<string> = new Set();

/**
 * The threads of one account that hold a draft, for the "Draft" marker of a
 * conversation row whose draft sits in another folder (a reply saved to
 * Drafts while the list shows the Inbox). Read again whenever the folders
 * change: saving, sending or discarding a draft moves the Drafts folder's
 * count and the account's Mailbox state. Empty while `enabled` is off and
 * until the account's first answer; a failed read keeps the previous answer.
 */
export function useDraftThreadIds(
  enabled: boolean,
  draftsMailbox: Pick<Mailbox, 'id' | 'originalId' | 'totalEmails'> | undefined,
  accountId: string | undefined,
): ReadonlySet<string> {
  const mailboxState = useEmailStore((s) => s.mailboxState);
  const signedInAccount = useEmailStore((s) => s.activeAccountId);
  const draftsId = draftsMailbox ? draftsMailbox.originalId ?? draftsMailbox.id : undefined;
  const draftsCount = draftsMailbox?.totalEmails;
  // Thread ids repeat across accounts: an answer only stands for the account
  // it was read from, never for the next one while its own answer loads.
  const key = `${signedInAccount ?? ''}|${accountId ?? ''}|${draftsId ?? ''}`;
  const [answer, setAnswer] = React.useState<{ key: string; threadIds: ReadonlySet<string> } | null>(null);
  React.useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    getDraftThreadIds(draftsId, accountId)
      .then((threadIds) => { if (!cancelled) setAnswer({ key, threadIds }); })
      .catch(() => { /* the markers are a hint: keep the previous answer */ });
    return () => { cancelled = true; };
  }, [enabled, key, draftsId, draftsCount, accountId, mailboxState]);
  return enabled && answer?.key === key ? answer.threadIds : NONE;
}
