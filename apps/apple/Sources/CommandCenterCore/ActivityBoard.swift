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
    case .waiting, .finished, .unread: .needsReview
    case .running: .inProgress
    case .idle: .queue
    }
  }

  // Shared with the web board. Reading a reply changes its badge, not its run.
  private static func stamp(_ state: ActivityBoardSourceState, _ at: Int64) -> String {
    let name = switch state {
    case .finished, .unread: "completed"
    case .waiting: "waiting"
    case .running: "running"
    case .idle: "pending"
    }
    return "\(name):\(at)"
  }

  public static func manualColumn(
    for path: String, state: ActivityBoardSourceState, at: Int64, placements: [String: String]
  ) -> ActivityBoardColumn? {
    guard let raw = placements[path], let column = ActivityBoardColumn(rawValue: raw) else { return nil }
    if let saved = placements["@activity:" + path] {
      return saved == stamp(state, at) ? column : nil
    }
    // A move saved by an older client must not hide an unread result or decision.
    if state == .waiting || state == .unread || (state == .finished && column != .complete) { return nil }
    return column
  }

  public static func merged(
    latest: JSONValue?, path: String, state: ActivityBoardSourceState, at: Int64, column: ActivityBoardColumn?
  ) -> JSONValue {
    var values = latest?.objectValue ?? [:]
    values[path] = column.map { .string($0.rawValue) }
    values["@activity:" + path] = column.map { _ in .string(stamp(state, at)) }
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
