import Foundation

public enum ActivityBoardColumn: String, CaseIterable, Codable, Sendable {
  case queue, inProgress, needsReview, complete

  public var title: String {
    switch self {
    case .queue: "Queue"
    case .inProgress: "In Progress"
    case .needsReview: "Needs Review"
    case .complete: "Complete"
    }
  }
}

public enum ActivityBoardSourceState: Sendable, Equatable {
  case idle, running, waiting, finished, unread
}

public enum ActivityBoardPlacement {
  public static let settingKey = "workspace.activityBoard"

  public static func defaultColumn(for state: ActivityBoardSourceState) -> ActivityBoardColumn {
    switch state {
    case .waiting: .needsReview
    case .running: .inProgress
    case .finished, .unread: .complete
    case .idle: .queue
    }
  }

  /// Returns the explicitly placed column, or the source-derived default.
  public static func column(
    for path: String, state: ActivityBoardSourceState, placements: [String: String]
  ) -> ActivityBoardColumn {
    if let raw = placements[path], let value = ActivityBoardColumn(rawValue: raw) { return value }
    return defaultColumn(for: state)
  }

  /// Read-merge-write helper: unrelated settings are preserved. A nil column
  /// removes the path, returning that card to automatic placement.
  public static func merged(
    latest: JSONValue?, path: String, column: ActivityBoardColumn?
  ) -> JSONValue {
    var values: [String: JSONValue] = latest?.objectValue ?? [:]
    if let column {
      values[path] = .string(column.rawValue)
    } else {
      values.removeValue(forKey: path)
    }
    return .object(values)
  }

  public static func path(conversationID: String) -> String {
    "/conversation/\(encodeComponent(conversationID))"
  }

  public static func path(profile: String, sessionID: String) -> String {
    let p = encodeComponent(profile)
    let s = encodeComponent(sessionID)
    return "/hermes/\(p)/\(s)"
  }

  private static func encodeComponent(_ value: String) -> String {
    let allowed = Set(
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.!~*'()".utf8)
    return value.utf8.map { byte in
      allowed.contains(byte) ? String(UnicodeScalar(byte)) : String(format: "%%%02X", byte)
    }.joined()
  }
}
