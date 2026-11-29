import { Pressable, Text, View } from 'react-native';
import type { PluginAgentSnapshot, PluginTheme } from '@getpaseo/plugin';
import {
  useAgent,
  useAgents,
  type AgentRef,
  type PluginButtonContentProps,
} from '@getpaseo/plugin/client';
import { inboxStyles } from './inbox-styles';
import { openAgent } from './navigation';
import {
  canAnswerInline,
  summary,
  type Permission,
  useAnswerPermission,
  usePendingPermission,
} from './permissions';
import { Row } from './row';
import { agentDotColor, needsYou } from './status';
import { styles } from './styles';

/** The attention reason whose request can be read and answered. */
const PERMISSION = 'permission';

const reasonLabel: Record<NonNullable<PluginAgentSnapshot['attentionReason']>, string> = {
  finished: 'Finished',
  error: 'Failed',
  permission: 'Waiting for permission',
};

function detailText(permission: Permission | null, reason: PluginAgentSnapshot['attentionReason']) {
  if (permission) return summary(permission);
  return reason === null ? '' : reasonLabel[reason];
}

function Answer(props: Readonly<{ reference: AgentRef; requestId: string; theme: PluginTheme }>) {
  const answer = useAnswerPermission(props.reference);
  const { colors } = props.theme;
  const reply = (allow: boolean) => () => {
    answer.mutate({ requestId: props.requestId, allow });
  };
  return (
    <View style={inboxStyles.answers}>
      <Pressable
        accessibilityRole="button"
        disabled={answer.isPending}
        onPress={reply(true)}
        hitSlop={4}
      >
        <Text style={[inboxStyles.answer, { color: colors.accent }]}>Allow</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        disabled={answer.isPending}
        onPress={reply(false)}
        hitSlop={4}
      >
        <Text style={[inboxStyles.answer, { color: colors.foregroundMuted }]}>Deny</Text>
      </Pressable>
    </View>
  );
}

interface RowProps {
  reference: AgentRef;
  theme: PluginTheme;
  close: () => void;
}

function WaitingRow({ reference, theme, close }: Readonly<RowProps>) {
  const agent = useAgent(reference);
  const waiting = agent?.attentionReason === PERMISSION;
  const permission = usePendingPermission(reference, agent?.updatedAt ?? '', waiting);
  if (!agent) return null;
  const name = agent.title ?? agent.provider;
  const open = openAgent();
  const press = () => {
    open?.(reference);
    close();
  };
  return (
    <Row
      theme={theme}
      accessibilityRole="button"
      accessibilityLabel={`Open ${name}`}
      onPress={press}
    >
      <View style={[styles.dot, { backgroundColor: agentDotColor(agent, theme.colors) }]} />
      <View style={styles.grow}>
        <Text numberOfLines={1} style={[styles.label, { color: theme.colors.foreground }]}>
          {name}
        </Text>
        <Text
          numberOfLines={1}
          style={[inboxStyles.detail, { color: theme.colors.foregroundMuted }]}
        >
          {detailText(permission, agent.attentionReason)}
        </Text>
      </View>
      {permission && canAnswerInline(permission) && (
        <Answer reference={reference} requestId={permission.id} theme={theme} />
      )}
    </Row>
  );
}

/** Popover of the "need you" pill: every other agent blocked on you, live. */
export function NeedsYouPopover(props: Readonly<PluginButtonContentProps>) {
  const self = props.context === 'agent' ? props.agentId : null;
  const waiting = useAgents({
    where: (item) => needsYou(item) && item.id !== self,
    orderBy: ['lastActivityAt', 'desc'],
  });
  return (
    <View style={inboxStyles.popover}>
      {waiting.length === 0 && (
        <Text style={[styles.label, { color: props.theme.colors.foregroundMuted }]}>
          Nobody is waiting on you.
        </Text>
      )}
      {waiting.map((reference) => (
        <WaitingRow
          key={reference.key}
          reference={reference}
          theme={props.theme}
          close={props.close}
        />
      ))}
    </View>
  );
}
