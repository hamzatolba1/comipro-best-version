export type ConversationMessage = {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read: boolean;
};
export function mergeMessages(
  current: ConversationMessage[],
  incoming: ConversationMessage[],
) {
  const map = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) map.set(message.id, message);
  return [...map.values()].sort(
    (a, b) =>
      a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id),
  );
}
