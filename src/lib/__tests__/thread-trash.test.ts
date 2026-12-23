import { describe, it, expect } from 'vitest';
import type { Email, Mailbox } from '../../api/types';
import { isDraftMessage } from '../draft-context';
import { trashFolderIds } from '../mailbox-tree';
import { hiddenInConversation, visibleMemberIds } from '../thread-trash';

// A dozen replaced versions of an agent's draft sat in Trash with `$draft`,
// still members of the conversation, and the Inbox's conversation showed
// each one as a live draft ("Draft" label, "Edit draft"). What is thrown
// away no longer shows in a conversation opened outside Trash.

type Folder = Pick<Mailbox, 'id' | 'originalId' | 'role' | 'name'>;

const own: Folder[] = [
  { id: 'inbox', role: 'inbox', name: 'Inbox' },
  { id: 'sent', role: 'sent', name: 'Sent' },
  { id: 'drafts', role: 'drafts', name: 'Drafts' },
  { id: 'trash', role: 'trash', name: 'Trash' },
];

type Member = Pick<Email, 'id' | 'keywords' | 'mailboxIds'>;

const member = (id: string, folder: string, keywords: Record<string, boolean> = { $seen: true }): Member => ({
  id, keywords, mailboxIds: { [folder]: true },
});

// Oldest first, as Thread/get lists them: received and sent messages, 18
// replaced versions of the reply draft in Trash, and the live draft.
function divaltoThread(): Member[] {
  const versions = Array.from({ length: 18 }, (_, i) => member(`v${i + 1}`, 'trash', { $draft: true, $seen: true }));
  return [
    member('r1', 'inbox'),
    member('s1', 'sent'),
    member('r2', 'inbox'),
    ...versions.slice(0, 9),
    member('s2', 'sent'),
    member('r3', 'inbox'),
    ...versions.slice(9),
    member('draft', 'drafts', { $draft: true, $seen: true }),
  ];
}

function shown(members: Member[], openMailboxId: string | null, keepId?: string): Member[] {
  const byId = new Map(members.map((m) => [m.id, m]));
  const ids = visibleMemberIds(
    members.map((m) => m.id),
    (id) => byId.get(id)?.mailboxIds,
    hiddenInConversation(own, openMailboxId),
    keepId,
  );
  return ids.map((id) => byId.get(id)!);
}

describe('a conversation opened outside Trash', () => {
  it('shows the received and sent messages and the one live draft, not the 18 versions in Trash', () => {
    const conversation = shown(divaltoThread(), 'inbox', 'r3');

    expect(conversation.map((m) => m.id)).toEqual(['r1', 's1', 'r2', 's2', 'r3', 'draft']);
    expect(conversation.filter((m) => isDraftMessage(m, own)).map((m) => m.id)).toEqual(['draft']);
  });

  it('leaves them out wherever it was opened from but Trash, a notification included', () => {
    expect(shown(divaltoThread(), 'sent')).toHaveLength(6);
    expect(shown(divaltoThread(), 'drafts')).toHaveLength(6);
    expect(shown(divaltoThread(), null)).toHaveLength(6);
  });

  it('keeps the message the user opened, even one only in Trash', () => {
    expect(shown(divaltoThread(), 'inbox', 'v4').map((m) => m.id)).toEqual(['r1', 's1', 'r2', 'v4', 's2', 'r3', 'draft']);
  });

  it('keeps a message that is in Trash and in another folder too, and one whose folders are unknown', () => {
    const members = [member('r1', 'inbox'), { id: 'both', keywords: {}, mailboxIds: { trash: true, inbox: true } }];
    expect(shown(members, 'inbox').map((m) => m.id)).toEqual(['r1', 'both']);
    expect(visibleMemberIds(['r1', 'x'], () => undefined, new Set(['trash']))).toEqual(['r1', 'x']);
  });

  it('hands back the same list when it leaves nothing out', () => {
    const ids = ['r1', 's1'];
    expect(visibleMemberIds(ids, () => ({ inbox: true }), new Set(['trash']))).toBe(ids);
    expect(visibleMemberIds(ids, () => ({ trash: true }), new Set())).toBe(ids);
  });
});

describe('a conversation opened in Trash', () => {
  it('shows every member, and none of the thrown-away versions as a draft', () => {
    const conversation = shown(divaltoThread(), 'trash', 'v1');

    expect(conversation).toHaveLength(24);
    expect(conversation.filter((m) => isDraftMessage(m, own)).map((m) => m.id)).toEqual(['draft']);
  });
});

describe('hiddenInConversation', () => {
  it("names the account's Trash by its raw id, unless that Trash is open", () => {
    const team: Folder[] = [
      { id: 'team:t-inbox', originalId: 't-inbox', role: 'inbox', name: 'Inbox' },
      { id: 'team:t-trash', originalId: 't-trash', role: 'trash', name: 'Trash' },
    ];
    expect([...hiddenInConversation(team, 'team:t-inbox')]).toEqual(['t-trash']);
    expect(hiddenInConversation(team, 'team:t-trash').size).toBe(0);
  });

  it('finds a Trash without the role by its name, as the rest of the app does', () => {
    const named: Folder[] = [{ id: 'inbox', role: 'inbox', name: 'Inbox' }, { id: 'c', role: null, name: 'Corbeille' }];
    expect([...hiddenInConversation(named, 'inbox')]).toEqual(['c']);
    expect([...trashFolderIds(named)]).toEqual(['c']);
  });

  it('leaves nothing out while the account has no Trash or its folders are not loaded', () => {
    expect(hiddenInConversation([{ id: 'inbox', role: 'inbox', name: 'Inbox' }], 'inbox').size).toBe(0);
    expect(hiddenInConversation([], null).size).toBe(0);
  });
});

describe('isDraftMessage and Trash (webmail #1950)', () => {
  it('is never true for a draft only in Trash, $draft or not', () => {
    expect(isDraftMessage(member('v1', 'trash', { $draft: true }), own)).toBe(false);
  });

  it('stays true for a draft also filed in Drafts, or flagged elsewhere', () => {
    expect(isDraftMessage({ keywords: { $draft: true }, mailboxIds: { trash: true, drafts: true } }, own)).toBe(true);
    expect(isDraftMessage(member('d', 'drafts', {}), own)).toBe(true);
    expect(isDraftMessage(member('d', 'inbox', { $draft: true }), own)).toBe(true);
  });
});
