// A conversation opened anywhere but Trash leaves out the messages that are
// only in Trash: they were thrown away. Replaced versions of a draft kept
// `$draft` and their place in the thread there, and a dozen of them read as
// live drafts in the Inbox's conversation. Trash itself shows every member.
// The list's conversation size counts the same members.

import type { Mailbox } from '../api/types';
import { isOnlyInMailboxes } from './draft-context';
import { findTrashMailbox, trashFolderIds } from './mailbox-tree';

/**
 * The folders whose own messages a conversation opened from `openMailboxId`
 * leaves out: the Trash of the conversation's account (`accountMailboxes`),
 * unless that Trash is the open folder. Raw ids, as `mailboxIds` name them.
 */
export function hiddenInConversation(
  accountMailboxes: ReadonlyArray<Pick<Mailbox, 'id' | 'originalId' | 'role' | 'name'>>,
  openMailboxId: string | null | undefined,
): ReadonlySet<string> {
  const trash = findTrashMailbox(accountMailboxes);
  if (!trash || trash.id === openMailboxId) return NONE;
  return trashFolderIds(accountMailboxes);
}

/**
 * The members of a conversation it shows, in order: those filed only in
 * `hidden` folders are left out, except `keepId` (the message the user
 * opened is never taken from under them). A member whose folders are not
 * known stays. Returns `ids` itself when nothing is left out.
 */
export function visibleMemberIds(
  ids: string[],
  foldersOf: (id: string) => Record<string, boolean> | null | undefined,
  hidden: ReadonlySet<string>,
  keepId?: string,
): string[] {
  if (hidden.size === 0) return ids;
  const shown = ids.filter((id) => id === keepId || !isOnlyInMailboxes(foldersOf(id), hidden));
  return shown.length === ids.length ? ids : shown;
}

const NONE: ReadonlySet<string> = new Set();
