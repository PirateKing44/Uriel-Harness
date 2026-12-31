// Pure, cross-project Activity grouping. The view supplies live confirmation
// and runtime state; this keeps category priority stable during a reconnect.
import Foundation

public struct ActivityOverview: Sendable, Equatable {
  public let waiting: [ConversationSummary]
  public let running: [ConversationSummary]
  public let completed: [ConversationSummary]

  public init(
    conversations: [ConversationSummary],
    pending: (String) -> Bool,
    generating: (String) -> Bool,
    unread: (String) -> Bool
  ) {
    var waiting: [ConversationSummary] = []
    var running: [ConversationSummary] = []
    var completed: [ConversationSummary] = []
    for conversation in conversations.sorted(by: {
      $0.modifiedAt == $1.modifiedAt ? $0.id < $1.id : $0.modifiedAt > $1.modifiedAt
    }) {
      // A chat appears once. A decision always wins, then live work,
      // then its completed history. The host supplies the durable conversation
      // list and the client caches it, so a completed row must not disappear
      // merely because the app was offline for an hour.
      if pending(conversation.id) {
        waiting.append(conversation)
      } else if conversation.isRunning || generating(conversation.id) {
        running.append(conversation)
      } else if unread(conversation.id) || conversation.status.lowercased() == "finished" {
        completed.append(conversation)
      }
    }
    self.waiting = waiting
    self.running = running
    self.completed = completed
  }
}

/// The completed section contains both durable conversation rows and Hermes
/// work. Equal timestamps use a stable source-qualified identifier, so refresh
/// and relaunch cannot reshuffle rows.
public enum ActivityHistoryEntry: Identifiable, Equatable, Sendable {
    case conversation(ConversationSummary)
    case hermes(HermesThreadActivity)

    public var id: String {
        switch self {
        case let .conversation(conversation): "chat/\(conversation.id)"
        case let .hermes(thread): "hermes/\(thread.activityID)"
        }
    }

    public var timestampMs: Int64 {
        switch self {
        case let .conversation(conversation): conversation.modifiedAt
        case let .hermes(thread): Int64(thread.atMs)
        }
    }

    public static func completed(
        conversations: [ConversationSummary], hermes: [HermesThreadActivity]
    ) -> [ActivityHistoryEntry] {
        let all = conversations.map(Self.conversation) + hermes
            .filter { $0.state == HermesThreadActivity.completed }
            .map(Self.hermes)
        var byID: [String: ActivityHistoryEntry] = [:]
        for entry in all {
            if let current = byID[entry.id], current.timestampMs > entry.timestampMs { continue }
            byID[entry.id] = entry
        }
        return byID.values.sorted { left, right in
            left.timestampMs == right.timestampMs ? left.id < right.id : left.timestampMs > right.timestampMs
        }
    }
}
