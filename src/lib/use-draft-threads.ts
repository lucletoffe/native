import React from 'react';
import { getDraftThreadIds } from '../api/email';
import type { Mailbox } from '../api/types';
import { useEmailStore } from '../stores/email-store';

const NONE: ReadonlySet<string> = new Set();

type FolderRef = Pick<Mailbox, 'id' | 'originalId' | 'totalEmails'>;

const rawId = (folder: FolderRef | undefined) => (folder ? folder.originalId ?? folder.id : undefined);

/**
 * The threads of one account that hold a draft, for the "Draft" marker of a
 * conversation row whose draft sits in another folder (a reply saved to
 * Drafts while the list shows the Inbox). Read again whenever the folders
 * change: saving, sending or discarding a draft moves the Drafts and Trash
 * counts and the account's Mailbox state. Empty while `enabled` is off and
 * until the account's first answer; a failed read keeps the previous answer.
 */
export function useDraftThreadIds(
  enabled: boolean,
  folders: { drafts?: FolderRef; trash?: FolderRef },
  accountId: string | undefined,
): ReadonlySet<string> {
  const mailboxState = useEmailStore((s) => s.mailboxState);
  const signedInAccount = useEmailStore((s) => s.activeAccountId);
  const draftsId = rawId(folders.drafts);
  const trashId = rawId(folders.trash);
  const counts = `${folders.drafts?.totalEmails ?? ''}|${folders.trash?.totalEmails ?? ''}`;
  // Thread ids repeat across accounts: an answer only stands for the account
  // it was read from, never for the next one while its own answer loads.
  const key = `${signedInAccount ?? ''}|${accountId ?? ''}|${draftsId ?? ''}|${trashId ?? ''}`;
  const [answer, setAnswer] = React.useState<{ key: string; threadIds: ReadonlySet<string> } | null>(null);
  React.useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    getDraftThreadIds({ draftsMailboxId: draftsId, trashMailboxId: trashId }, accountId)
      .then((threadIds) => { if (!cancelled) setAnswer({ key, threadIds }); })
      .catch(() => { /* the markers are a hint: keep the previous answer */ });
    return () => { cancelled = true; };
  }, [enabled, key, draftsId, trashId, counts, accountId, mailboxState]);
  return enabled && answer?.key === key ? answer.threadIds : NONE;
}
