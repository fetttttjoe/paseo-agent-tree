import { defineRpc } from '@getpaseo/plugin';
import { z } from 'zod';

/** Opens a workspace folder in the system file manager on the daemon machine. */
export const openFolderRpc = defineRpc({
  name: 'folder.open',
  input: z.object({ path: z.string().min(1) }),
  output: z.object({ opened: z.boolean() }),
});
