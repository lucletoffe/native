import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// A conversation opened outside Trash leaves out its members only in Trash
// (replaced drafts read as live ones there). No React Native renderer in the
// test env, so this checks the reader's wiring; the rule has unit tests in
// lib/__tests__/thread-trash.test.ts and the list's sizes in
// stores/__tests__/email-store-thread-trash.test.ts.

const read = (rel: string) => fs.readFileSync(path.resolve(__dirname, '..', '..', rel), 'utf8');

describe('the reader\'s conversation', () => {
  const src = read('screens/EmailThreadScreen.tsx');

  it("hides what is only in the message account's Trash, unless that Trash is the open folder", () => {
    expect(src).toMatch(/hiddenInConversation\(mailboxesOfAccount\(mailboxes, ownerAccountId\), currentMailboxId\)/);
  });

  it('builds every card, the count and the expanded set from the shown members, keeping the opened message', () => {
    expect(src).toMatch(/const ids = visibleMemberIds\(view\.ids, \(mid\) => memberOf\(threadId, mid\)\?\.mailboxIds, conversationHides, openedId\);/);
    expect(src).toMatch(/threadIdsOf\(detailOf\(item\.id\)\?\.threadId \?\? item\.threadId, item\.id\)/);
    // No other way to the thread's raw member list in the screen.
    expect(src.match(/view\.ids/g)).toHaveLength(2);
  });
});
