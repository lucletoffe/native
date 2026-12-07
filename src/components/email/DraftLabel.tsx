import React from 'react';
import { View, Text, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { PenLine } from '../icons';
import { spacing, radius, typography, type ThemePalette } from '../../theme/tokens';
import { useColors } from '../../theme/colors';
import { useLocaleStore } from '../../stores/locale-store';

/**
 * The red "Draft" pill of an unsent message: on a list row whose
 * conversation holds a draft, and on a draft's card and header in the
 * conversation, so a saved draft never reads as a sent message.
 */
export function DraftLabel({ style }: { style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const styles = React.useMemo(() => makeStyles(c), [c]);
  const t = useLocaleStore((s) => s.t);
  return (
    <View style={[styles.pill, style]} testID="draft-label">
      <PenLine size={11} color={c.tags.red.text} />
      <Text style={styles.text} numberOfLines={1}>{t('email_list.draft', 'Draft')}</Text>
    </View>
  );
}

function makeStyles(c: ThemePalette) {
  return StyleSheet.create({
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: radius.full,
      backgroundColor: c.tags.red.bg,
      flexShrink: 0,
    },
    text: { ...typography.small, fontWeight: '700', color: c.tags.red.text },
  });
}
