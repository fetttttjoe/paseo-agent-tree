import { StyleSheet } from 'react-native';

export const filterStyles = StyleSheet.create({
  // Same left edge as the rows below.
  bar: {
    minHeight: 28,
    paddingLeft: 8,
    paddingRight: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: { flex: 1, fontSize: 13, lineHeight: 18, paddingVertical: 4 },
});
