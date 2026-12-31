import CommandCenterCore
import Testing

@Suite("Activity board placement")
struct ActivityBoardTests {
  @Test func defaultsFollowLiveState() {
    #expect(ActivityBoardPlacement.defaultColumn(for: .waiting) == .needsReview)
    #expect(ActivityBoardPlacement.defaultColumn(for: .running) == .inProgress)
    #expect(ActivityBoardPlacement.defaultColumn(for: .finished) == .complete)
    #expect(ActivityBoardPlacement.defaultColumn(for: .unread) == .complete)
    #expect(ActivityBoardPlacement.defaultColumn(for: .idle) == .queue)
  }

  @Test func explicitPlacementWinsAndCanReturnToAutomatic() {
    let path = ActivityBoardPlacement.path(conversationID: "chat/1")
    let placed = [path: ActivityBoardColumn.queue.rawValue]
    #expect(ActivityBoardPlacement.column(for: path, state: .waiting, placements: placed) == .queue)
    let saved = ActivityBoardPlacement.merged(
      latest: .object(["other": .string("keep")]), path: path, column: .queue)
    #expect(saved.objectValue?[path] == .string("queue"))
    let reset = ActivityBoardPlacement.merged(latest: saved, path: path, column: nil)
    #expect(reset.objectValue?["other"] == .string("keep"))
    #expect(reset.objectValue?[path] == nil)
  }

  @Test func pathsAreEncoded() {
    #expect(
      ActivityBoardPlacement.path(conversationID: "!'()*+?#") == "/conversation/!'()*%2B%3F%23")
    #expect(ActivityBoardPlacement.path(conversationID: "a/b") == "/conversation/a%2Fb")
    #expect(ActivityBoardPlacement.path(profile: "a b", sessionID: "x/y") == "/hermes/a%20b/x%2Fy")
    #expect(ActivityBoardPlacement.path(conversationID: "café") == "/conversation/caf%C3%A9")
  }
}
