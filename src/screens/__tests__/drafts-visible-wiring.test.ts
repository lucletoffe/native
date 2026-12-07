import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// A saved draft is marked as one in its conversation and on its list row,
// and the Drafts folder lists every draft. No React Native renderer in the
// test env, so this checks the wiring; the helpers have unit tests in
// lib/__tests__/drafts-visible.test.ts.

const read = (rel: string) => fs.readFileSync(path.resolve(__dirname, '..', '..', rel), 'utf8');

describe('drafts in a conversation', () => {
  it('tells each member apart by its own keyword and folders, hides its reply row and reopens it', () => {
    const src = read('screens/EmailThreadScreen.tsx');
    expect(src).toMatch(/const draft = isDraftMessage\(m, accountMailboxes\);/);
    expect(src).toMatch(/draft=\{draft\}\s+onEditDraft=\{onEditDraft\}/);
    expect(src).toMatch(/accountMailboxes=\{scopedMailboxes\}/);
    expect(src).toMatch(/onEditDraft=\{editDraft\}/);
    expect(src).toMatch(/onDiscardDraft=\{discardDraft\}/);
    expect(src).toMatch(/destroyEmails\(\[draft\.id\], ownerAccountId\)/);
    expect(src).toMatch(/if \(emails\.some\(\(e\) => e\.id === draft\.id\)\) leaveMessage\(draft\.id\);\s+else void refreshDraftThread\(\{ threadId: draft\.threadId, accountId: ownerAccountId \}\);/);
    expect(src).toMatch(/toastFailure\(t\('email_list\.open_draft_failed', 'Could not open the draft\.'\), err\);\s+\/\/[^\n]*\n\s+void refreshDraftThread\(\{ threadId: draft\.threadId, accountId: ownerAccountId \}\);/);
    expect(src).toMatch(/const full = await getFullEmail\(draft\.id, ownerAccountId\);\s+navigation\.navigate\('Compose', \{ draft: draftContextFromEmail\(full, ownerAccountId\) \}\);/);
  });

  it('marks a collapsed draft card and opens the composer on a tap', () => {
    const src = read('components/email/ThreadMessageCard.tsx');
    expect(src).toMatch(/onPress=\{editDraft \?\? onToggleExpanded\}/);
    expect(src).toMatch(/\{draft && <DraftLabel \/>\}/);
    expect(src).toMatch(/draft && styles\.draftEdge, draft && styles\.draftTint/);
    expect(src).toMatch(/\[styles\.expanded, draft && styles\.draftEdge\]/);
    expect(src).toMatch(/const replyActions = draft \? 'hidden' : givenReplyActions;/);
  });

  it('marks an open draft in its header and offers to edit it', () => {
    expect(read('components/email/MessageHeader.tsx')).toMatch(/\{draft && <DraftLabel \/>\}\s+<Text style=\{styles\.date\}>/);
    const content = read('components/email/MessageContent.tsx');
    expect(content).toMatch(/draft=\{draft\}/);
    expect(content).toMatch(/\{draft && !compact && \(\s+<DraftBanner\s+onEdit=\{onEditDraft \? \(\) => onEditDraft\(email\) : undefined\}\s+onDiscard=\{onDiscardDraft \? \(\) => onDiscardDraft\(email\) : undefined\}/);
  });

  it('names the marker through the webmail catalog', () => {
    expect(read('components/email/DraftLabel.tsx')).toMatch(/t\('email_list\.draft', 'Draft'\)/);
    const banner = read('components/email/DraftBanner.tsx');
    expect(banner).toMatch(/t\('email_viewer\.draft_banner', 'This message is a draft'\)/);
    expect(banner).toMatch(/t\('email_viewer\.tooltips\.edit_draft', 'Edit draft'\)/);
    expect(banner).toMatch(/t\('email_composer\.discard', 'Discard'\)/);
  });
});

describe('drafts in the message list', () => {
  it('marks a row whose conversation holds a draft, outside the Drafts folder', () => {
    const src = read('screens/EmailListScreen.tsx');
    expect(src).toMatch(/draft: list\.some\(\(e\) => isDraftEmail\(e\) && !isOnlyInMailboxes\(e\.mailboxIds, trashIdsOf\(e\)\)\)/);
    expect(src).toMatch(/return \{ drafts: own\.find\(\(m\) => m\.role === 'drafts'\), trash: findTrashMailbox\(own\) \};/);
    expect(src).toMatch(/useDraftThreadIds\(\s+!disableThreading && !listSpansAccounts, draftFolders, currentOwnerAccountId,\s+\)/);
    expect(src).toMatch(/currentRole !== 'drafts' && \(\s+!!rowFlags\.get\(key\)\?\.draft \|\| \(!item\.jmapAccountId && !!item\.threadId && draftThreadIds\.has\(item\.threadId\)\)/);
    expect(src).toMatch(/draft=\{rowHasDraft\(item, key\)\}/);
    // Before the subject, as the webmail marks it.
    expect(src).toMatch(/<View style=\{styles\.subjectRow\}>\s+\{\/\*[^*]*\*\/\}\s+\{draft && <DraftLabel style=\{styles\.draftLabel\} \/>\}/);
  });

  it('lists every draft of the Drafts folder on its own row', () => {
    const list = read('screens/EmailListScreen.tsx');
    expect(list).toMatch(/const disableThreading = listThreadingDisabled\(threadingSetting, currentRole\);/);
    // The setting is read only through the Drafts-aware rule.
    expect(list.match(/s\.disableThreading/g)).toHaveLength(1);
    // The split view's row positions follow the same rows.
    expect(read('screens/MailTab.tsx')).toMatch(/collapseThreads\(emails, listThreadingDisabled\(useSettingsStore\.getState\(\)\.disableThreading, role\)\)/);
  });
});

describe('the conversation behind the composer', () => {
  // A reply sent, queued or discarded from the composer left its draft card,
  // now marked "Draft", in the conversation on screen.
  it('is read again once the draft is sent, queued or discarded', () => {
    const src = read('screens/ComposeScreen.tsx');
    expect(src).toMatch(/const rereadComposerThread = \(\) => \{\s+const thread = draftThreadOf\(\{ replyTo, draft \}\);\s+if \(thread\) void refreshDraftThread\(thread\);/);
    expect(src).toMatch(/destroyEmails\(\[id\], draftAccountRef\.current\)\s+\.then\(rereadComposerThread\)/);
    expect(src).toMatch(/if \(!queuedId\) return false;\s+draftIdRef\.current = null;\s+lastSavedRef\.current = null;\s+rereadComposerThread\(\);/);
    expect(src).toMatch(/toast\.success\(t\('notifications\.email_sent', 'Email sent successfully'\)\);\s+\}\s+rereadComposerThread\(\);\s+allowLeaveRef\.current = true;\s+navigation\.goBack\(\);/);
  });
});
