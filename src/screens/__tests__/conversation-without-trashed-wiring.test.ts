import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// A conversation opened outside Trash leaves out its members that are only
// in Trash (webmail #2124): the cards of the open message and the actions on
// the whole conversation read the same members. No React Native renderer in
// the test env, so this checks the wiring; the rule itself is tested in
// lib/__tests__/thread-without-trashed.test.ts.

const src = fs.readFileSync(path.resolve(__dirname, '..', 'EmailThreadScreen.tsx'), 'utf8');
const start = src.indexOf('const threadIdsOf = React.useCallback(');
const threadIdsOf = src.slice(start, src.indexOf('\n  }, [', start));

describe('conversation members outside Trash', () => {
  it('filters the held members through withoutTrashed with the account Trash', () => {
    expect(start).toBeGreaterThan(0);
    expect(threadIdsOf).toMatch(/withoutTrashed\(view\.ids, openId, \(id\) => memberOf\(threadId, id\)\?\.mailboxIds, trashIds\)/);
    expect(src).toMatch(/findTrashMailbox\(mailboxesOfAccount\(mailboxes, ownerAccountId\)\)/);
  });

  it('asks for the members as seen from the message each page opens', () => {
    expect(src).toMatch(/threadIdsOf\(detailOf\(item\.id\)\?\.threadId \?\? item\.threadId, item\.id\)/);
    expect(src).toMatch(/threadIdsOf\(activeThreadId, activeEmailId\)/);
  });

  it('hands the pane the same array while its members do not change', () => {
    expect(threadIdsOf).toMatch(/if \(held && held\.length === ids\.length && held\.every\(\(id, i\) => id === ids\[i\]\)\) return held;/);
  });
});
