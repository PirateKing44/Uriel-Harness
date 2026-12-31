import CommandCenterCore
import SwiftUI

struct ActivityBoardCard: Identifiable {
  enum Kind {
    case conversation(ConversationSummary)
    case hermes(HermesThreadActivity)
  }
  let path: String
  let kind: Kind
  let state: ActivityBoardSourceState
  var id: String { path }
  var title: String {
    switch kind {
    case .conversation(let value):
      value.name.isEmpty ? "New chat" : ProductBranding.display(value.name)
    case .hermes(let value): value.title ?? "Hermes thread"
    }
  }
  var project: String = "Chats"
  var subtitle: String {
    switch kind {
    case .conversation: project
    case .hermes(let value): HermesNaming.prettify(value.profile)
    }
  }
  var icon: String {
    switch state {
    case .waiting: "hand.raised.fill"
    case .running: "circle.dotted"
    case .finished, .unread: "checkmark.circle"
    case .idle: "bubble.left"
    }
  }
}

struct ActivityBoardView: View {
  @Environment(ChatStore.self) private var store
  @Environment(Router.self) private var router

  let activity: ChatActivityStore
  let hermesActivity: HermesActivityStore?
  let placements: [String: String]
  let savePlacement: (String, ActivityBoardColumn?) -> Void

  private var cards: [ActivityBoardCard] {
    var seen = Set<String>()
    let chats = store.sections.flatMap { section in
      section.conversations.compactMap { conversation -> ActivityBoardCard? in
        guard seen.insert(conversation.id).inserted else { return nil }
        let state: ActivityBoardSourceState
        if activity.isWaiting(conversation.id) {
          state = .waiting
        } else if conversation.isRunning || activity.isGenerating(conversation.id) {
          state = .running
        } else if activity.hasCompletionUnread(conversation.id) {
          state = .unread
        } else if conversation.status.lowercased() == "finished" {
          state = .finished
        } else {
          state = .idle
        }
        return ActivityBoardCard(
          path: ActivityBoardPlacement.path(conversationID: conversation.id),
          kind: .conversation(conversation), state: state, project: section.title)
      }
    }
    let hermes = (hermesActivity?.activity?.threads ?? []).map { thread in
      let state: ActivityBoardSourceState =
        switch thread.state {
        case HermesThreadActivity.waiting: .waiting
        case HermesThreadActivity.working: .running
        case HermesThreadActivity.completed: .finished
        default: .idle
        }
      return ActivityBoardCard(
        path: ActivityBoardPlacement.path(profile: thread.profile, sessionID: thread.sessionId),
        kind: .hermes(thread), state: state)
    }
    return chats + hermes
  }

  var body: some View {
    let groups = Dictionary(grouping: cards) { card in
      ActivityBoardPlacement.column(for: card.path, state: card.state, placements: placements)
    }
    ScrollView(.horizontal, showsIndicators: false) {
      HStack(alignment: .top, spacing: 12) {
        ForEach(ActivityBoardColumn.allCases, id: \.self) { column in
          columnView(column, items: groups[column] ?? [])
        }
      }
      .padding(.horizontal, 16).padding(.bottom, 24)
    }
    .background(Color(.systemBackground))
    .accessibilityIdentifier("activity.board")
  }

  private func columnView(_ column: ActivityBoardColumn, items: [ActivityBoardCard]) -> some View {
    return VStack(alignment: .leading, spacing: 10) {
      HStack {
        Circle().fill(columnColor(column)).frame(width: 8, height: 8)
        Text(column.title).font(.headline.weight(.bold))
        Spacer()
        Text(items.count, format: .number).font(.caption.weight(.bold)).foregroundStyle(.secondary)
      }
      .padding(.horizontal, 12).padding(.top, 12)
      if items.isEmpty {
        Text("Drop work here")
          .font(.caption.weight(.medium)).foregroundStyle(.tertiary)
          .frame(maxWidth: .infinity, minHeight: 86)
          .accessibilityLabel("No work in \(column.title)")
        Spacer(minLength: 0)
      } else {
        ScrollView(.vertical, showsIndicators: false) {
          LazyVStack(spacing: 10) {
            ForEach(items) { card in cardView(card) }
          }
          .padding(.horizontal, 8)
        }

      }
    }
    .frame(width: 260, alignment: .topLeading)
    .padding(.bottom, 10)
    .background(
      Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 16, style: .continuous)
    )
    .contentShape(Rectangle())
    .dropDestination(for: String.self, isEnabled: true) { paths, _ in
      guard let path = paths.first, !items.contains(where: { $0.path == path }),
        cards.contains(where: { $0.path == path })
      else { return }
      savePlacement(path, column)
    }
    .accessibilityIdentifier("activity.board.column.\(column.rawValue)")
  }

  private func columnColor(_ column: ActivityBoardColumn) -> Color {
    switch column {
    case .queue: .secondary
    case .inProgress: .blue
    case .needsReview: .orange
    case .complete: .green
    }
  }

  private func cardView(_ card: ActivityBoardCard) -> some View {
    VStack(alignment: .leading, spacing: 8) {
      HStack(alignment: .top, spacing: 8) {
        Button {
          open(card)
        } label: {
          HStack(alignment: .top, spacing: 8) {
            Image(systemName: card.icon).foregroundStyle(
              card.state == .waiting
                ? Color.orange : card.state == .running ? Color.blue : Color.secondary)
            VStack(alignment: .leading, spacing: 3) {
              Text(card.title).font(.subheadline.weight(.semibold)).lineLimit(2)
              Text(card.subtitle).font(.caption).foregroundStyle(.secondary).lineLimit(1)
            }
            Spacer(minLength: 0)
          }.contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        Menu {
          ForEach(ActivityBoardColumn.allCases, id: \.self) { target in
            Button(target.title) { savePlacement(card.path, target) }
          }
          Divider()
          Button("Follow activity") { savePlacement(card.path, nil) }
        } label: {
          Image(systemName: "ellipsis.circle").foregroundStyle(.secondary).frame(
            width: 32, height: 32)
        }
        .accessibilityLabel("Move \(card.title)")
      }
      HStack {
        Text(statusText(card.state))
        Spacer()
        if placements[card.path] != nil {
          Image(systemName: "pin.fill").accessibilityLabel("Manually placed")
        }
      }.font(.caption.weight(.medium)).foregroundStyle(
        card.state == .waiting ? Color.orange : Color.secondary)
    }
    .padding(12)
    .background(
      Color(.systemBackground), in: RoundedRectangle(cornerRadius: 12, style: .continuous)
    )
    .overlay {
      RoundedRectangle(cornerRadius: 12, style: .continuous).stroke(
        card.state == .waiting ? Color.orange.opacity(0.45) : Color.clear)
    }
    .contentShape(Rectangle())
    .draggable(card.path)
  }

  private func statusText(_ state: ActivityBoardSourceState) -> String {
    switch state {
    case .waiting: "Needs your review"
    case .running: "In progress"
    case .finished: "Finished"
    case .unread: "Finished · unread"
    case .idle: "Idle"
    }
  }

  private func open(_ card: ActivityBoardCard) {
    switch card.kind {
    case .conversation(let value):
      router.open(
        .conversation(
          ChatReference(value, projectName: store.section(containing: value.id)?.title ?? "Chats")))
    case .hermes(let value):
      router.requestedHermesThread = value
      router.tab = .hermes
    }
  }
}
