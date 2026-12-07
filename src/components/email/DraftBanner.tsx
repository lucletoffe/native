import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { PenLine, Trash2 } from '../icons';
import { spacing, radius, typography, type ThemePalette } from '../../theme/tokens';
import { useColors } from '../../theme/colors';
import { useLocaleStore } from '../../stores/locale-store';

/**
 * Under the header of an open draft: it was saved, not sent, with Edit draft
 * and Discard (webmail #1798's draft bar, `email_viewer.draft_banner`).
 */
export function DraftBanner({ onEdit, onDiscard }: { onEdit?: () => void; onDiscard?: () => void }) {
  const c = useColors();
  const styles = React.useMemo(() => makeStyles(c), [c]);
  const t = useLocaleStore((s) => s.t);
  return (
    <View style={styles.banner} accessibilityRole="alert">
      <PenLine size={16} color={c.tags.red.text} />
      <Text style={styles.text}>{t('email_viewer.draft_banner', 'This message is a draft')}</Text>
      <View style={styles.actions}>
        {onEdit && (
          <Pressable onPress={onEdit} hitSlop={8} style={[styles.button, styles.edit]} accessibilityRole="button">
            <PenLine size={14} color={c.tags.red.text} />
            <Text style={styles.buttonText}>{t('email_viewer.tooltips.edit_draft', 'Edit draft')}</Text>
          </Pressable>
        )}
        {onDiscard && (
          <Pressable onPress={onDiscard} hitSlop={8} style={styles.button} accessibilityRole="button">
            <Trash2 size={14} color={c.textSecondary} />
            <Text style={styles.discardText}>{t('email_composer.discard', 'Discard')}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function makeStyles(c: ThemePalette) {
  return StyleSheet.create({
    banner: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      backgroundColor: c.tags.red.bg,
      borderBottomWidth: 1,
      borderBottomColor: c.errorBorder,
    },
    text: { ...typography.caption, color: c.tags.red.text, fontWeight: '600', flex: 1, minWidth: 160 },
    actions: { flexDirection: 'row', gap: spacing.sm },
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      paddingHorizontal: spacing.md,
      minHeight: 36,
      borderRadius: radius.sm,
    },
    edit: { borderWidth: 1, borderColor: c.tags.red.text },
    buttonText: { ...typography.caption, color: c.tags.red.text, fontWeight: '600' },
    discardText: { ...typography.caption, color: c.textSecondary, fontWeight: '600' },
  });
}
