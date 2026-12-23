import { describe, expect, it } from 'vitest';
import { withoutTrashed } from '../thread-utils';

// A draft replaced several times by another client leaves its old versions in
// Trash, still flagged $draft and still members of the conversation. Opened
// from the Inbox, the conversation showed every one of them (webmail #2124).

const TRASH = 'mb-trash';
const folders: Record<string, Record<string, boolean>> = {
  in1: { 'mb-inbox': true },
  sent1: { 'mb-sent': true },
  old1: { [TRASH]: true },
  old2: { [TRASH]: true },
  live: { 'mb-drafts': true },
  both: { [TRASH]: true, 'mb-archive': true },
  off: { 'mb-inbox': false, [TRASH]: true },
};
const foldersOf = (id: string) => folders[id];
const trash = new Set([TRASH]);
const ids = ['in1', 'old1', 'sent1', 'old2', 'live'];

describe('withoutTrashed', () => {
  it('leaves out the members only in Trash, in order', () => {
    expect(withoutTrashed(ids, 'in1', foldersOf, trash)).toEqual(['in1', 'sent1', 'live']);
  });

  it('shows every member when the open message is in Trash', () => {
    expect(withoutTrashed(ids, 'old1', foldersOf, trash)).toBe(ids);
  });

  it('keeps a member that is also filed elsewhere', () => {
    expect(withoutTrashed(['in1', 'both'], 'in1', foldersOf, trash)).toEqual(['in1', 'both']);
  });

  it('reads a folder set to false as not filed there', () => {
    expect(withoutTrashed(['in1', 'off'], 'in1', foldersOf, trash)).toEqual(['in1']);
  });

  it('keeps a member whose folders are not known', () => {
    expect(withoutTrashed(['in1', 'unknown'], 'in1', foldersOf, trash)).toEqual(['in1', 'unknown']);
  });

  it('leaves everything in when the account has no Trash', () => {
    expect(withoutTrashed(ids, 'in1', foldersOf, new Set())).toBe(ids);
  });

  it('hands back the same array when nothing is left out', () => {
    const plain = ['in1', 'sent1', 'live'];
    expect(withoutTrashed(plain, 'in1', foldersOf, trash)).toBe(plain);
  });
});
