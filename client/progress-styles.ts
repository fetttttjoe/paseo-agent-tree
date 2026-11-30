import { StyleSheet } from 'react-native';

export const progressStyles = StyleSheet.create({
  // Inside the row's padding, so it lines up with the dot and the trailing icons.
  track: {
    position: 'absolute',
    left: 8,
    right: 12,
    bottom: 2,
    height: 3,
    flexDirection: 'row',
    gap: 2,
  },
  // Tiny steps stay visible as a sliver.
  segment: { minWidth: 2, borderRadius: 1.5, overflow: 'hidden', flexDirection: 'row' },
  // The running step reads lighter than finished work, its unfilled part lighter still.
  running: { opacity: 0.6 },
  runningRest: { opacity: 0.25 },
  // Not started: visible on the sidebar background and on a selected row alike.
  open: { opacity: 0.3 },
});
