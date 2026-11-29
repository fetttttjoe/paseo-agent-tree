import { StyleSheet } from 'react-native';

export const menuStyles = StyleSheet.create({
  renameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1 },
  button: { paddingVertical: 8 },
  buttonText: { fontSize: 14 },
  section: { gap: 8, paddingVertical: 4 },
  sectionTitle: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  divider: { height: 1, marginVertical: 4 },
});
