import { StyleSheet } from 'react-native';

// Values follow Paseo's own sidebar (theme spacing 2/4/8/12, radius lg 8, base font 14/20,
// 6px status dot). Rows are a little shorter than Paseo's 36px to keep long lists compact.
const DOT = 6;
const RING = DOT + 2;
const ROW_LEFT = 8;
const GAP = 8;

export const ICON_SIZE = 14;

export const styles = StyleSheet.create({
  list: { paddingHorizontal: 8, paddingTop: 2, paddingBottom: 8 },
  row: {
    minHeight: 28,
    paddingVertical: 4,
    paddingLeft: ROW_LEFT,
    paddingRight: 12,
    marginBottom: 2,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: GAP,
  },
  workspaceRow: { minHeight: 32 },
  // Guide lines run under the parent's dot, like a file tree.
  branch: { marginLeft: ROW_LEFT + DOT / 2, paddingLeft: 4, borderLeftWidth: 1 },
  grow: { flex: 1 },
  title: { fontSize: 14, lineHeight: 20 },
  label: { fontSize: 13, lineHeight: 18 },
  note: { fontSize: 12, lineHeight: 16 },
  badge: { fontSize: 12 },
  more: { fontSize: 13, lineHeight: 18, paddingLeft: DOT + GAP },
  heading: { fontSize: 14, lineHeight: 20 },
  section: { marginTop: 8 },
  sectionHeader: { minHeight: 28, paddingLeft: 8, justifyContent: 'center' },
  iconButton: {
    width: 20,
    height: 20,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
  ring: {
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    borderWidth: 1.5,
    marginHorizontal: -1,
  },
});
