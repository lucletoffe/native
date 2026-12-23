import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createFakeJmap, type FakeEmail } from './fake-jmap-server';

// The list's conversation size counts what the conversation opened from the
// row shows: outside Trash, not the members only in Trash (replaced drafts
// kept their place in the thread there and swelled the count by a dozen).
// The store's list paths and the API calls are run against the fake server.

const server = vi.hoisted(() => ({ current: null as null | ReturnType<typeof import('./fake-jmap-server').createFakeJmap> }));

vi.mock('../../api/jmap-client', () => ({
  jmapClient: {
    isConnected: true,
    accountId: 'c',
    connectedAccountId: 'c',
    username: 'me@example.com',
    serverUrl: 'https://mail.example.com',
    // No hasKeyword sort option: the list sort stays plain receivedAt and no
    // polarity probe goes out.
    currentSession: {
      apiUrl: 'https://mail.example.com/jmap/',
      accounts: {
        c: { accountCapabilities: { 'urn:ietf:params:jmap:mail': { emailQuerySortOptions: ['receivedAt'] } } },
        team: { accountCapabilities: { 'urn:ietf:params:jmap:mail': { emailQuerySortOptions: ['receivedAt'] } } },
      },
    },
    getMaxObjectsInGet: () => 500,
    getMaxObjectsInSet: () => 500,
    getMaxCallsInRequest: () => 16,
    getSharedMailAccounts: () => [{ id: 'team', name: 'Team' }],
    request: vi.fn((calls) => server.current!.request(calls)),
  },
}));

vi.mock('../locale-store', () => ({
  t: (_key: string, fallback?: string) => fallback ?? _key,
  useLocaleStore: { getState: () => ({ locale: 'en', t: (_k: string, f?: string) => f ?? _k }) },
}));

// Online, nothing queued: run the store's online path, or each op's primitive.
vi.mock('../outbox-store', async () => {
  const api = await import('../../api/email');
  type Op = { kind: string; emailId: string; accountId?: string; patch?: never; mailboxIds?: never };
  const runOp = async (op: Op) => {
    if (op.kind === 'keywords') return api.patchKeywordsForEmails([op.emailId], op.patch!, op.accountId);
    if (op.kind === 'mailboxes') return api.setEmailMailboxes(op.emailId, op.mailboxIds!, op.accountId);
    if (op.kind === 'destroy') return api.destroyEmails([op.emailId], op.accountId);
  };
  const applyOrQueueBatch = async (ops: Op[], onlineRun?: () => Promise<void>) => {
    if (onlineRun) await onlineRun();
    else for (const op of ops) await runOp(op);
    return { queued: false };
  };
  return {
    applyOrQueueBatch,
    applyOrQueue: async (op: Op, onlineRun?: () => Promise<void>) => applyOrQueueBatch([op], onlineRun),
    useOutboxStore: { getState: () => ({ setAccount: vi.fn(async () => undefined), flush: vi.fn(async () => undefined) }) },
  };
});

vi.mock('../settings-store', () => {
  const settings: Record<string, unknown> = {};
  return {
    useSettingsStore: {
      getState: () => ({
        ...settings,
        updateSetting: (key: string, value: unknown) => { settings[key] = value; },
      }),
    },
    __settings: settings,
  };
});

vi.mock('../offline-cache-store', () => ({
  useOfflineCacheStore: {
    getState: () => ({
      hydrated: true,
      hydrate: vi.fn(),
      setAccount: vi.fn(async () => undefined),
      totalCount: () => 0,
      getEmailsInMailbox: vi.fn(async () => []),
      has: () => false,
      get: vi.fn(async () => null),
      put: vi.fn(async () => undefined),
      patch: vi.fn(async () => undefined),
      remove: vi.fn(async () => undefined),
    }),
  },
}));

import { generateAccountId } from '../../lib/account-utils';
import * as settingsModule from '../settings-store';
import { useEmailStore } from '../email-store';
import { getEmailListDelta, getThreads, queryEmailPage } from '../../api/email';
import { jmapClient } from '../../api/jmap-client';
import type { Email, Mailbox } from '../../api/types';

const settings = (settingsModule as unknown as { __settings: Record<string, unknown> }).__settings;
const mockRequest = jmapClient.request as ReturnType<typeof vi.fn>;

function mb(id: string, role: string | null, shared?: { raw: string }): Mailbox {
  return {
    id,
    name: role ?? id,
    role,
    totalEmails: 0, unreadEmails: 0, totalThreads: 0, unreadThreads: 0,
    myRights: {} as Mailbox['myRights'],
    ...(shared
      ? { originalId: shared.raw, accountId: 'team', accountName: 'Team', isShared: true }
      : { accountId: 'c', isShared: false }),
  };
}

const MAILBOXES: Mailbox[] = [
  mb('inbox', 'inbox'), mb('sent', 'sent'), mb('drafts', 'drafts'), mb('trash', 'trash'),
  mb('team:t-inbox', 'inbox', { raw: 't-inbox' }),
  mb('team:t-trash', 'trash', { raw: 't-trash' }),
];

function mail(id: string, folder: string, day: number, extra: Partial<FakeEmail> = {}): Email {
  return {
    id,
    size: 1,
    hasAttachment: false,
    threadId: 't-div',
    mailboxIds: { [folder]: true },
    keywords: { $seen: true },
    receivedAt: `2026-12-${String(day).padStart(2, '0')}T10:00:00Z`,
    subject: 'RE: exports',
    ...extra,
  };
}

// 3 received, 2 sent, 18 replaced draft versions in Trash, 1 live draft.
function divalto(): Email[] {
  return [
    mail('r1', 'inbox', 1), mail('s1', 'sent', 2), mail('r2', 'inbox', 3), mail('s2', 'sent', 4), mail('r3', 'inbox', 5),
    ...Array.from({ length: 18 }, (_, i) => mail(`v${i + 1}`, 'trash', 6 + i, { keywords: { $draft: true, $seen: true } })),
    mail('draft', 'drafts', 24, { keywords: { $draft: true, $seen: true } }),
  ];
}

beforeEach(() => {
  server.current = createFakeJmap({ c: divalto(), team: [] });
  mockRequest.mockImplementation((calls) => server.current!.request(calls));
  for (const key of Object.keys(settings)) delete settings[key];
  Object.assign(settings, {
    emailsPerPage: 25,
    mailSortAscending: false,
    disableThreading: false,
    deleteAction: 'trash',
    permanentlyDeleteJunk: false,
    archiveMode: 'single',
    messageListOrder: [],
    messageListOrderScope: 'inbox',
  });
  useEmailStore.getState().reset();
  useEmailStore.setState({
    activeAccountId: generateAccountId('me@example.com', 'https://mail.example.com'),
    mailboxes: MAILBOXES,
    currentMailboxId: 'inbox',
    pendingUndo: null,
  });
});

const memberReads = () => server.current!.callsOf('Email/get')
  .filter(([, args]) => (args['#ids'] as { name?: string } | undefined)?.name === 'Thread/get');

describe('the conversation size on a list row', () => {
  it('counts the received, sent and live draft messages from the Inbox, not the 18 versions in Trash', async () => {
    await useEmailStore.getState().refreshEmails();

    expect(useEmailStore.getState().emails.map((e) => e.id)).toEqual(['r3', 'r2', 'r1']);
    expect(useEmailStore.getState().threadCounts['t-div']).toBe(6);
    // One request still: the members' folders come by result reference.
    expect(server.current!.requests).toHaveLength(1);
    expect(memberReads()).toHaveLength(1);
    expect(memberReads()[0][1]).toMatchObject({
      '#ids': { name: 'Thread/get', path: '/list/*/emailIds' },
      properties: ['mailboxIds'],
    });
  });

  it('counts every member in Trash, and asks for no folders there', async () => {
    useEmailStore.setState({ currentMailboxId: 'trash' });
    await useEmailStore.getState().refreshEmails();

    expect(useEmailStore.getState().threadCounts['t-div']).toBe(24);
    expect(memberReads()).toHaveLength(0);
  });

  it('counts the same on the next page', async () => {
    settings.emailsPerPage = 2;
    await useEmailStore.getState().refreshEmails();
    useEmailStore.setState({ threadCounts: {} });
    await useEmailStore.getState().loadMoreEmails();

    expect(useEmailStore.getState().emails.map((e) => e.id)).toEqual(['r3', 'r2', 'r1']);
    expect(useEmailStore.getState().threadCounts['t-div']).toBe(6);
  });

  it("leaves each account's own Trash out of a list spanning accounts", async () => {
    server.current!.accounts.team = [
      mail('m1', 't-inbox', 1, { threadId: 't-team' }),
      mail('m2', 't-trash', 2, { threadId: 't-team', keywords: { $draft: true } }),
    ];
    useEmailStore.setState({ filters: { folder: 'all' } });
    useEmailStore.getState().setSearchQuery('exports');
    await vi.waitFor(() => expect(useEmailStore.getState().loading).toBe(false));

    // Threads of the rows found in Trash (the search spans every folder) too.
    expect(useEmailStore.getState().threadCounts).toMatchObject({ 'c:t-div': 6, 'team:t-team': 1 });
  });
});

describe('thread sizes from the API', () => {
  it('getThreads leaves out the members only in the folders named, and only then reads their folders', async () => {
    expect(await getThreads(['t-div'], 'c', new Set(['trash']))).toEqual([
      { id: 't-div', emailIds: ['r1', 's1', 'r2', 's2', 'r3', 'draft'] },
    ]);
    expect(memberReads()).toHaveLength(1);

    const whole = await getThreads(['t-div'], 'c');
    expect(whole[0].emailIds).toHaveLength(24);
    expect(memberReads()).toHaveLength(1);
  });

  it('keeps the whole sizes when the members cannot be read (more than one /get takes)', async () => {
    mockRequest.mockImplementationOnce(async (calls) => {
      const res = await server.current!.request(calls);
      return {
        ...res,
        methodResponses: res.methodResponses.map((r: [string, Record<string, unknown>, string]) => (r[2] === '3'
          ? ['error', { type: 'requestTooLarge' }, r[2]]
          : r)),
      };
    });
    const page = await queryEmailPage('inbox', { accountId: 'c', threads: true, hideMembersOnlyIn: new Set(['trash']) });

    expect(page.list.map((e) => e.id)).toEqual(['r3', 'r2', 'r1']);
    expect(page.threads[0].emailIds).toHaveLength(24);
  });

  it('getEmailListDelta sizes the threads of the added messages the same way', async () => {
    mockRequest.mockImplementationOnce(async (calls: Array<[string, Record<string, unknown>, string]>) => ({
      methodResponses: calls.map(([name, args, id]) => {
        if (name === 'Email/queryChanges') {
          return [name, { oldQueryState: 'q1', newQueryState: 'q2', total: 4, removed: [], added: [{ id: 'r3', index: 0 }] }, id];
        }
        if (name === 'Email/changes') {
          return [name, { oldState: 's1', newState: 's2', hasMoreChanges: false, created: [], updated: [], destroyed: [] }, id];
        }
        if (id === 'get') return [name, { list: [mail('r3', 'inbox', 5)], state: 's2' }, id];
        if (name === 'Thread/get') return [name, { list: [{ id: 't-div', emailIds: divalto().map((e) => e.id) }] }, id];
        expect(args['#ids']).toEqual({ resultOf: 'th', name: 'Thread/get', path: '/list/*/emailIds' });
        return [name, { list: divalto().map((e) => ({ id: e.id, mailboxIds: e.mailboxIds })) }, id];
      }),
    }));
    const delta = await getEmailListDelta('inbox', 'q1', 's1', {
      accountId: 'c', threads: true, hideMembersOnlyIn: new Set(['trash']),
    });

    expect(delta.threads).toEqual([{ id: 't-div', emailIds: ['r1', 's1', 'r2', 's2', 'r3', 'draft'] }]);
  });
});
