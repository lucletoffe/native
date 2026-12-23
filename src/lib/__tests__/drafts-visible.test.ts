// A draft saved into a conversation read as a message already sent, and the
// Drafts folder showed only the newest draft of a conversation.
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../api/jmap-client', () => ({
  jmapClient: {
    accountId: 'own',
    request: vi.fn(),
    getMaxObjectsInGet: vi.fn(() => 500),
  },
}));

import { jmapClient } from '../../api/jmap-client';
import { getDraftThreadIds } from '../../api/email';
import type { Email } from '../../api/types';
import { draftContextFromEmail, isDraftMessage, isOnlyInMailboxes } from '../draft-context';
import { draftThreadOf } from '../draft-thread-refresh';
import { collapseThreads, listThreadingDisabled } from '../thread-utils';

const mockRequest = jmapClient.request as ReturnType<typeof vi.fn>;

function message(id: string, threadId: string, receivedAt: string, extra: Partial<Email> = {}): Email {
  return {
    id, threadId, receivedAt, keywords: {}, mailboxIds: { inbox: true }, size: 1, hasAttachment: false, ...extra,
  };
}

const ownFolders = [
  { id: 'inbox', role: 'inbox', name: 'Inbox' },
  { id: 'drafts', role: 'drafts', name: 'Drafts' },
  { id: 'sent', role: 'sent', name: 'Sent' },
];

beforeEach(() => {
  vi.clearAllMocks();
});

describe('isDraftMessage', () => {
  it('knows a message flagged $draft wherever it is filed', () => {
    expect(isDraftMessage({ keywords: { $draft: true }, mailboxIds: { inbox: true } }, ownFolders)).toBe(true);
  });

  it('knows a message filed in Drafts without the keyword', () => {
    expect(isDraftMessage({ keywords: { $seen: true }, mailboxIds: { drafts: true } }, ownFolders)).toBe(true);
  });

  it('matches a shared account Drafts folder on its raw id', () => {
    const shared = [{ id: 'shared-acc2-d', originalId: 'd', role: 'drafts', name: 'Drafts' }];
    expect(isDraftMessage({ keywords: {}, mailboxIds: { d: true } }, shared)).toBe(true);
    expect(isDraftMessage({ keywords: {}, mailboxIds: { 'shared-acc2-d': true } }, shared)).toBe(false);
  });

  it('leaves received and sent messages alone, whatever folder the conversation was opened from', () => {
    expect(isDraftMessage({ keywords: { $seen: true }, mailboxIds: { inbox: true } }, ownFolders)).toBe(false);
    expect(isDraftMessage({ keywords: { $seen: true }, mailboxIds: { sent: true } }, ownFolders)).toBe(false);
    expect(isDraftMessage({ keywords: undefined as unknown as Record<string, boolean>, mailboxIds: {} }, [])).toBe(false);
  });
});

describe('isOnlyInMailboxes (webmail #1950)', () => {
  const trash = new Set(['trash']);

  it('says a draft thrown away into Trash no longer marks its conversation', () => {
    expect(isOnlyInMailboxes({ trash: true }, trash)).toBe(true);
  });

  it('keeps a draft that is also, or only, elsewhere', () => {
    expect(isOnlyInMailboxes({ trash: true, drafts: true }, trash)).toBe(false);
    expect(isOnlyInMailboxes({ drafts: true }, trash)).toBe(false);
    expect(isOnlyInMailboxes({ trash: false, drafts: true }, trash)).toBe(false);
  });

  it('decides nothing without folders on either side', () => {
    expect(isOnlyInMailboxes({}, trash)).toBe(false);
    expect(isOnlyInMailboxes(undefined, trash)).toBe(false);
    expect(isOnlyInMailboxes({ trash: true }, new Set())).toBe(false);
  });
});

describe('Drafts folder rows', () => {
  // Two drafts answering the same conversation, and a third on its own.
  const drafts = [
    message('d1', 't-acteys', '2026-12-07T10:02:00Z', { keywords: { $draft: true }, mailboxIds: { drafts: true } }),
    message('d2', 't-acteys', '2026-12-07T11:02:00Z', { keywords: { $draft: true }, mailboxIds: { drafts: true } }),
    message('d3', 't-other', '2026-12-06T09:00:00Z', { keywords: { $draft: true }, mailboxIds: { drafts: true } }),
  ];

  it('lists every draft of the folder, each on its own row', () => {
    const rows = collapseThreads(drafts, listThreadingDisabled(false, 'drafts'));
    expect(rows.map((e) => e.id)).toEqual(['d1', 'd2', 'd3']);
  });

  it('still shows one row per conversation in the other folders', () => {
    const inbox = [
      message('m1', 't-acteys', '2026-12-05T08:00:00Z'),
      message('m2', 't-acteys', '2026-12-06T08:00:00Z'),
      message('m3', 't-other', '2026-12-04T08:00:00Z'),
    ];
    expect(listThreadingDisabled(false, 'inbox')).toBe(false);
    expect(listThreadingDisabled(false, null)).toBe(false);
    expect(collapseThreads(inbox, listThreadingDisabled(false, 'inbox')).map((e) => e.id)).toEqual(['m2', 'm3']);
  });

  it('keeps the setting that turns threading off everywhere', () => {
    expect(listThreadingDisabled(true, 'inbox')).toBe(true);
    expect(listThreadingDisabled(true, 'drafts')).toBe(true);
  });
});

describe('getDraftThreadIds', () => {
  it('reads the threads of the drafts, flagged or filed in Drafts, but not only in Trash, in one request', async () => {
    mockRequest.mockResolvedValueOnce({
      methodResponses: [
        ['Email/query', { ids: ['d2', 'd1', 'd3'] }, '0'],
        ['Email/get', { list: [{ id: 'd2', threadId: 't-acteys' }, { id: 'd1', threadId: 't-acteys' }, { id: 'd3', threadId: 't-other' }] }, '1'],
      ],
    });

    const threads = await getDraftThreadIds({ draftsMailboxId: 'drafts', trashMailboxId: 'trash' });

    expect([...threads].sort()).toEqual(['t-acteys', 't-other']);
    const [[query, queryArgs], [get, getArgs]] = mockRequest.mock.calls[0][0];
    expect(query).toBe('Email/query');
    expect(queryArgs).toMatchObject({
      accountId: 'own',
      filter: {
        operator: 'AND',
        conditions: [
          { operator: 'OR', conditions: [{ hasKeyword: '$draft' }, { inMailbox: 'drafts' }] },
          { inMailboxOtherThan: ['trash'] },
        ],
      },
      limit: 500,
    });
    expect(queryArgs.collapseThreads).toBeUndefined();
    expect(get).toBe('Email/get');
    expect(getArgs).toEqual({
      accountId: 'own',
      '#ids': { resultOf: '0', name: 'Email/query', path: '/ids' },
      properties: ['threadId'],
    });
  });

  it('asks only for the keyword when the account has no Drafts nor Trash folder, in the account given', async () => {
    mockRequest.mockResolvedValueOnce({
      methodResponses: [
        ['Email/query', { ids: [] }, '0'],
        ['Email/get', { list: [] }, '1'],
      ],
    });

    expect((await getDraftThreadIds({}, 'group')).size).toBe(0);
    const [[, queryArgs]] = mockRequest.mock.calls[0][0];
    expect(queryArgs).toMatchObject({ accountId: 'group', filter: { hasKeyword: '$draft' } });
  });

  it('fails when the server refuses, so the caller keeps its last answer', async () => {
    mockRequest.mockResolvedValueOnce({
      methodResponses: [['error', { type: 'unsupportedFilter' }, '0'], ['error', { type: 'invalidResultReference' }, '1']],
    });
    await expect(getDraftThreadIds({ draftsMailboxId: 'drafts' })).rejects.toThrow();
  });
});

describe('a draft reopened from its conversation', () => {
  it('carries its conversation into the composer', () => {
    const ctx = draftContextFromEmail(message('d1', 't-acteys', '2026-12-07T11:02:00Z', { keywords: { $draft: true } }), 'group');
    expect(ctx.threadId).toBe('t-acteys');
  });

  it('names that conversation for the composer to read again, without the message cached', () => {
    expect(draftThreadOf({ draft: { id: 'd1', jmapAccountId: 'group', threadId: 't-acteys' } }))
      .toEqual({ threadId: 't-acteys', accountId: 'group' });
    expect(draftThreadOf({ draft: { id: 'not-cached' } })).toBeNull();
  });
});
