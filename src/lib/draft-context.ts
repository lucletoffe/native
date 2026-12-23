// Turn a full JMAP Email (Drafts folder row, cancelled scheduled send, undone
// delayed send) into the composer's `draft` route param.

import type { Email, Mailbox } from '../api/types';
import type { ComposeDraftContext } from '../navigation/types';
import { trashFolderIds } from './mailbox-tree';
import { messagePriorityFromHeaders } from './message-priority';

/**
 * Pick the draft's bodies by MIME type. A plain-text-only message lists its
 * text/plain part under `htmlBody` too (RFC 8621 §4.1.4), so only treat the
 * html part as HTML when it really is (webmail #649).
 */
export function draftBodies(email: Pick<Email, 'textBody' | 'htmlBody' | 'bodyValues'>): { htmlBody?: string; textBody?: string } {
  const htmlPart = email.htmlBody?.[0];
  const textPart = email.textBody?.[0];
  const htmlIsHtml = !!htmlPart?.partId && (!htmlPart.type || htmlPart.type.toLowerCase() === 'text/html');
  const textIsText = !!textPart?.partId && (!textPart.type || textPart.type.toLowerCase() === 'text/plain');
  const htmlBody = htmlIsHtml && htmlPart?.partId ? email.bodyValues?.[htmlPart.partId]?.value : undefined;
  const textBody = textIsText && textPart?.partId ? email.bodyValues?.[textPart.partId]?.value : undefined;
  return { htmlBody: htmlBody || undefined, textBody: textBody || undefined };
}

export function draftContextFromEmail(email: Email, jmapAccountId?: string): ComposeDraftContext {
  const { htmlBody, textBody } = draftBodies(email);
  return {
    id: email.id,
    jmapAccountId,
    from: email.from ?? undefined,
    to: email.to ?? undefined,
    cc: email.cc ?? undefined,
    bcc: email.bcc ?? undefined,
    subject: email.subject ?? '',
    htmlBody,
    textBody,
    // Inline images referenced from the body are re-hydrated by the composer;
    // everything else rides along as a blob reference.
    attachments: email.attachments ?? undefined,
    messageId: email.messageId ?? undefined,
    inReplyTo: email.inReplyTo ?? undefined,
    references: email.references ?? undefined,
    // Read back from the headers it was saved with (webmail #970).
    priority: messagePriorityFromHeaders(email.headers),
    threadId: email.threadId || undefined,
  };
}

/**
 * A row that should open the composer instead of the reader: anything in the
 * Drafts folder, or a message flagged `$draft` elsewhere.
 */
export function isDraftEmail(
  email: Pick<Email, 'keywords'> | null | undefined,
  mailboxRole?: string | null,
): boolean {
  if (mailboxRole === 'drafts') return true;
  return !!email?.keywords?.$draft;
}

/**
 * A message the user has not sent, told from the message itself rather than
 * from the folder the list or conversation was opened from: flagged
 * `$draft`, or filed in its account's Drafts folder (a client that saved it
 * without the keyword). A draft thrown away keeps `$draft` in Trash and is
 * no draft any more: nothing to edit (webmail #1950). `accountMailboxes` are
 * the folders of the message's account; `mailboxIds` come from the server
 * unprefixed, so they are matched on each folder's raw id.
 */
export function isDraftMessage(
  email: Pick<Email, 'keywords' | 'mailboxIds'>,
  accountMailboxes: ReadonlyArray<Pick<Mailbox, 'id' | 'originalId' | 'role' | 'name'>>,
): boolean {
  if (isOnlyInMailboxes(email.mailboxIds, trashFolderIds(accountMailboxes))) return false;
  if (email.keywords?.$draft) return true;
  return accountMailboxes.some((m) => m.role === 'drafts' && !!email.mailboxIds?.[m.originalId ?? m.id]);
}

/**
 * Whether `mailboxIds` names folders and all of them are among `ids`. A
 * draft thrown away keeps `$draft` in Trash: it no longer marks its
 * conversation as having a draft (webmail #1950).
 */
export function isOnlyInMailboxes(
  mailboxIds: Record<string, boolean> | null | undefined,
  ids: ReadonlySet<string>,
): boolean {
  if (ids.size === 0 || !mailboxIds) return false;
  const boxes = Object.keys(mailboxIds).filter((id) => mailboxIds[id]);
  return boxes.length > 0 && boxes.every((id) => ids.has(id));
}
