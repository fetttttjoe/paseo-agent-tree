import { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useRpc, type PluginScreenProps } from '@getpaseo/plugin/client';
import { Markdown } from '@getpaseo/plugin/client/ui';
import { useQuery } from '@tanstack/react-query';
import { EntryKind, subagentTranscriptRpc, type TranscriptEntry } from '../shared/subagents';
import { screenStyles } from './screen-styles';

const POLL_MS = 3000;

type Colors = PluginScreenProps['theme']['colors'];

function Entry({ entry, colors }: Readonly<{ entry: TranscriptEntry; colors: Colors }>) {
  if (entry.kind === EntryKind.Tool) {
    return (
      <Text numberOfLines={1} style={[screenStyles.tool, { color: colors.foregroundMuted }]}>
        {`› ${entry.text}`}
      </Text>
    );
  }
  if (entry.kind === EntryKind.Prompt) {
    return (
      <View style={[screenStyles.prompt, { backgroundColor: colors.surface1 }]}>
        <Text style={[screenStyles.body, { color: colors.foreground }]}>{entry.text}</Text>
      </View>
    );
  }
  return <Markdown>{entry.text}</Markdown>;
}

/** A Task subagent's conversation, read from Claude Code's transcript; live while it runs. */
export function SubagentScreen({ theme, layout, params }: Readonly<PluginScreenProps>) {
  const { colors } = theme;
  const agentId = params['agentId'] ?? '';
  const subagentId = params['subagentId'] ?? '';
  const read = useRpc(subagentTranscriptRpc);
  const query = useQuery({
    queryKey: ['subagent-transcript', agentId, subagentId],
    queryFn: () => read({ agentId, subagentId }),
    refetchInterval: (current) => (current.state.data?.finished === false ? POLL_MS : false),
  });
  const padding = useMemo(() => ({ padding: layout.compact ? 16 : 24 }), [layout.compact]);
  const status = query.data?.finished === false ? 'Running' : 'Done';
  return (
    <ScrollView style={{ backgroundColor: colors.surface0 }} contentContainerStyle={padding}>
      <Text style={[screenStyles.title, { color: colors.foreground }]}>{params['title']}</Text>
      <Text style={[screenStyles.meta, { color: colors.foregroundMuted }]}>
        {query.isError ? query.error.message : `Subagent · ${status}`}
      </Text>
      {query.data?.entries.map((entry, index) => (
        // Transcript entries have no ids and only ever append, so the index is stable.
        <Entry key={index} entry={entry} colors={colors} />
      ))}
    </ScrollView>
  );
}
