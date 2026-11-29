import { usePaseo, type AgentRef } from '@getpaseo/plugin/client';
import { useToast } from '@getpaseo/plugin/client/ui';
import { useMutation, useQuery } from '@tanstack/react-query';
import { z } from 'zod';

/** Only plain tool calls get inline Allow/Deny; plans, questions and modes need the chat. */
const INLINE_KIND = 'tool';
const DETAIL_KEYS = ['command', 'description', 'file_path', 'url', 'pattern'];

const permissionSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.string(),
  title: z.string().optional(),
  input: z.record(z.string(), z.unknown()).optional(),
});

export type Permission = z.infer<typeof permissionSchema>;

export function summary(permission: Permission): string {
  const input = permission.input ?? {};
  const detail = DETAIL_KEYS.map((key) => input[key]).find((value) => typeof value === 'string');
  if (typeof detail === 'string') return `${permission.name} · ${detail}`;
  return permission.title ?? permission.name;
}

export function canAnswerInline(permission: Permission): boolean {
  return permission.kind === INLINE_KIND;
}

/** The first pending permission request of an agent waiting on one; re-read when it changes. */
export function usePendingPermission(reference: AgentRef, version: string, waiting: boolean) {
  const agent = usePaseo().agents.ref(reference);
  const query = useQuery({
    queryKey: ['pending-permission', reference.key, version],
    enabled: waiting,
    queryFn: async () => {
      await agent.refresh();
      const [first] = z.array(permissionSchema).parse(agent.pendingPermissions ?? []);
      return first ?? null;
    },
  });
  return query.data ?? null;
}

export function useAnswerPermission(reference: AgentRef) {
  const agent = usePaseo().agents.ref(reference);
  const toast = useToast();
  return useMutation({
    mutationFn: ({ requestId, allow }: { requestId: string; allow: boolean }) =>
      agent.respondToPermission({
        requestId,
        response: allow ? { behavior: 'allow' } : { behavior: 'deny' },
      }),
    onError: (error) => {
      toast.error(error.message);
    },
  });
}
