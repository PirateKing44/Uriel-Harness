import CommandCenterCore
import Testing

@Suite("Activity board placement")
struct ActivityBoardTests {
  @Test func defaultsFollowLiveState() {
    #expect(ActivityBoardPlacement.defaultColumn(for: .waiting) == .needsReview)
    #expect(ActivityBoardPlacement.defaultColumn(for: .running) == .inProgress)
    #expect(ActivityBoardPlacement.defaultColumn(for: .finished) == .needsReview)
    #expect(ActivityBoardPlacement.defaultColumn(for: .unread) == .needsReview)
    #expect(ActivityBoardPlacement.defaultColumn(for: .idle) == .queue)
  }

  @Test func completionAppliesToOneRunUntilReset() {
    let path = ActivityBoardPlacement.path(conversationID: "chat/1")
    let saved = ActivityBoardPlacement.merged(
      latest: .object(["other": .string("keep")]), path: path, state: .unread, at: 13, column: .complete)
    let pins = saved.objectValue?.compactMapValues { $0.stringValue } ?? [:]
    #expect(pins[path] == "complete")
    #expect(pins["@activity:" + path] == "completed:13")
    func manual(_ state: ActivityBoardSourceState, _ at: Int64) -> ActivityBoardColumn? {
      ActivityBoardPlacement.manualColumn(for: path, state: state, at: at, placements: pins)
    }
    #expect(manual(.unread, 13) == .complete)
    #expect(manual(.finished, 13) == .complete)
    #expect(manual(.unread, 17) == nil)
    #expect(manual(.finished, 17) == nil)
    #expect(manual(.waiting, 13) == nil)
    #expect(manual(.running, 14) == nil)
    let reset = ActivityBoardPlacement.merged(
      latest: saved, path: path, state: .finished, at: 13, column: nil)
    #expect(reset.objectValue == ["other": .string("keep")])
  }

  @Test func oldPlacementsDoNotHideDecisionsOrReplies() {
    let path = "/conversation/1"
    func legacy(_ state: ActivityBoardSourceState, _ column: String) -> ActivityBoardColumn? {
      ActivityBoardPlacement.manualColumn(for: path, state: state, at: 7, placements: [path: column])
    }
    #expect(legacy(.unread, "complete") == nil)
    #expect(legacy(.waiting, "queue") == nil)
    #expect(legacy(.finished, "inProgress") == nil)
    #expect(legacy(.finished, "complete") == .complete)
    #expect(legacy(.finished, "invalid") == nil)
  }

  @Test func pathsAreEncoded() {
    #expect(
      ActivityBoardPlacement.path(conversationID: "!'()*+?#") == "/conversation/!'()*%2B%3F%23")
    #expect(ActivityBoardPlacement.path(conversationID: "a/b") == "/conversation/a%2Fb")
    #expect(ActivityBoardPlacement.path(profile: "a b", sessionID: "x/y") == "/hermes/a%20b/x%2Fy")
    #expect(ActivityBoardPlacement.path(conversationID: "café") == "/conversation/caf%C3%A9")
  }
}
