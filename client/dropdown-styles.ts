import { StyleSheet } from 'react-native';

export const dropdownStyles = StyleSheet.create({
  card: {
    position: 'absolute',
    top: '100%',
    left: 8,
    right: 8,
    zIndex: 10,
    padding: 4,
    borderRadius: 8,
    borderWidth: 1,
    // Paseo's dark "md" shadow.
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  item: { minHeight: 30, paddingLeft: 8, paddingRight: 8, marginBottom: 0, borderRadius: 6 },
  itemText: { flex: 1, fontSize: 14, lineHeight: 20 },
  divider: { height: 1, marginVertical: 4, marginHorizontal: 4 },
  page: { padding: 4, gap: 8 },
  backdrop: { zIndex: 5 },
  menuRoom: { paddingBottom: 280 },
});
