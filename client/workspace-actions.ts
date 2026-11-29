import { usePaseo, useRpc, type WorkspaceRef } from '@getpaseo/plugin/client';
import { copyText, useToast } from '@getpaseo/plugin/client/ui';
import { useMutation } from '@tanstack/react-query';
import { openFolderRpc } from '../shared/folder';

interface Action {
  run: () => Promise<unknown>;
  done: string;
  /** Keep the menu open, e.g. while toggling labels. */
  stay?: boolean;
}

/** Every workspace action the plugin API offers, each confirmed or reported by a toast. */
export function useWorkspaceActions(reference: WorkspaceRef, close: () => void) {
  const workspace = usePaseo().workspaces.ref(reference);
  const openFolder = useRpc(openFolderRpc);
  const toast = useToast();
  const action = useMutation({
    mutationFn: ({ run }: Action) => run(),
    onSuccess: (_result, { done, stay }) => {
      toast.show(done, { variant: 'success' });
      if (stay !== true) close();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });
  const run = (input: Action) => {
    action.mutate(input);
  };
  return {
    busy: action.isPending,
    copy: (text: string, what: string) => {
      run({ run: () => copyText(text), done: `Copied ${what}` });
    },
    rename: (name: string) => {
      run({ run: () => workspace.setTitle(name.trim() || null), done: 'Renamed' });
    },
    setPinned: (pinned: boolean) => {
      run({ run: () => workspace.setPinned(pinned), done: pinned ? 'Pinned' : 'Unpinned' });
    },
    setLabel: (label: string, assigned: boolean) => {
      const done = assigned ? `Added ${label}` : `Removed ${label}`;
      run({ run: () => workspace.setLabel(label, { assigned }), done, stay: true });
    },
    openFolder: (path: string) => {
      run({ run: () => openFolder({ path }), done: 'Opened folder' });
    },
    archive: () => {
      run({ run: () => workspace.archive(), done: 'Archived' });
    },
  };
}
