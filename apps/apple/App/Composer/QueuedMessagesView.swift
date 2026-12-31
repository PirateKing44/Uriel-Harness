// Messages waiting for the running turn to end, above the composer. Each can be
// edited, removed (with Undo) or sent now. The queue lives on the phone, like the
// web's (useConversationCommandQueue); it is not on the host.
import CommandCenterCore
import SwiftUI

@MainActor
@Observable
final class ComposerQueueStore {
    static let shared = ComposerQueueStore()
    private var queues: [String: CommandQueue] = [:]

    func queue(for conversationID: String) -> CommandQueue { queues[conversationID] ?? CommandQueue() }

    func mutate<T>(_ conversationID: String, _ change: (inout CommandQueue) throws -> T) rethrows -> T {
        var queue = queues[conversationID] ?? CommandQueue()
        defer { queues[conversationID] = queue.isEmpty ? nil : queue }
        return try change(&queue)
    }
}

struct QueuedMessagesView: View {
    let items: [QueuedCommand]
    let quickActionID: UUID?
    @Binding var editingID: UUID?
    let isRunning: Bool
    let onSendNow: (QueuedCommand) -> Void
    let onRemove: (QueuedCommand) -> Void
    let onSave: (QueuedCommand, String) -> String?

    @ScaledMetric(relativeTo: .body) private var queueHeight = 146.0
    @FocusState private var editingFocused: Bool
    @State private var editText = ""
    @State private var editError: String?

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Label(isRunning ? "Queued, sends when the agent finishes" : "Queued", systemImage: "tray.full")
                .font(.caption.weight(.semibold))
                .foregroundStyle(.secondary)
                .padding(.horizontal, 12)
                .padding(.top, 8)
                .padding(.bottom, 4)
            if items.count > 2 {
                ScrollView { rows }
                    .frame(maxHeight: queueHeight)
                    .scrollBounceBehavior(.basedOnSize)
                    .defaultScrollAnchor(.bottom)
            } else {
                rows
            }
        }
        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("composer.queue")
        .onChange(of: items) {
            if let editingID, !items.contains(where: { $0.id == editingID }) { self.editingID = nil }
        }
        .onChange(of: editingID, initial: true) {
            guard let item = items.first(where: { $0.id == editingID }) else { return }
            editText = item.input
            editError = nil
        }
        .onDisappear { editingID = nil }
    }

    private var rows: some View {
        VStack(spacing: 0) {
            ForEach(items) { item in
                if editingID == item.id {
                    editor(item)
                } else {
                    row(item)
                }
                if item.id != items.last?.id { Divider().padding(.leading, 12) }
            }
        }
    }

    private func row(_ item: QueuedCommand) -> some View {
        HStack(spacing: 8) {
            Text(item.input)
                .font(.body)
                .lineLimit(2)
                .frame(maxWidth: .infinity, alignment: .leading)
            if !item.files.isEmpty {
                Label("\(item.files.count)", systemImage: "paperclip")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            if item.id != quickActionID {
                Menu {
                    Button { editingID = item.id } label: { Label("Edit", systemImage: "pencil") }
                    Button { onSendNow(item) } label: {
                        Label(isRunning ? "Send now" : "Send", systemImage: "paperplane")
                    }
                    Button(role: .destructive) { onRemove(item) } label: { Label("Remove", systemImage: "trash") }
                } label: {
                    Image(systemName: "ellipsis.circle")
                        .font(.title3)
                        .frame(width: 44, height: 44)
                        .contentShape(Rectangle())
                }
                .accessibilityLabel("Queued message actions")
            }
        }
        .padding(.leading, 12)
        .padding(.trailing, item.id == quickActionID ? 12 : 4)
        .frame(minHeight: 44)
    }

    private func editor(_ item: QueuedCommand) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            TextField("Message", text: $editText, axis: .vertical)
                .lineLimit(1 ... 6)
                .textFieldStyle(.roundedBorder)
                .accessibilityIdentifier("composer.queuedEditor")
                .focused($editingFocused)
                .onAppear { editingFocused = true }
            if let editError {
                Text(editError).font(.caption).foregroundStyle(.red)
            }
            HStack {
                Button("Cancel") { editingID = nil }
                Spacer()
                Button("Save") {
                    if let failure = onSave(item, editText) {
                        editError = failure
                    } else {
                        editingID = nil
                    }
                }
                .buttonStyle(.borderedProminent)
                .disabled(editText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
            }
            .font(.subheadline)
        }
        .padding(12)
    }
}

/// A system Menu can flip or shift to avoid the keyboard. Anchor the last
/// action to the actual button so a second tap at the same point sends now.
struct QueueButtonAnchor: PreferenceKey {
    static var defaultValue: Anchor<CGRect>? { nil }

    static func reduce(value: inout Anchor<CGRect>?, nextValue: () -> Anchor<CGRect>?) {
        value = nextValue() ?? value
    }
}

struct QueueActionMenu: View {
    @Environment(\.layoutDirection) private var direction
    private let side: CGFloat = 44
    private let inset: CGFloat = 4

    let anchor: Anchor<CGRect>
    let dismiss: () -> Void
    let edit: () -> Void
    let remove: () -> Void
    let sendNow: () -> Void

    var body: some View {
        GeometryReader { proxy in
            let shape = RoundedRectangle(cornerRadius: 24, style: .continuous)
            let button = proxy[anchor]
            let trailing = direction == .rightToLeft ? button.midX : proxy.size.width - button.midX
            let centerInset = side / 2 + inset
            Color.clear
                .contentShape(Rectangle())
                .onTapGesture(perform: dismiss)
                .accessibilityHidden(true)
            VStack(spacing: 0) {
                Button(role: .destructive) { dismiss(); remove() } label: {
                    row("Remove", icon: "trash").foregroundStyle(.red)
                }
                .accessibilityIdentifier("composer.queueRemove")
                Divider()
                Button { dismiss(); edit() } label: {
                    row("Edit", icon: "pencil")
                }
                .accessibilityIdentifier("composer.queueEdit")
                Divider()
                Button { dismiss(); Haptics.play(.send); sendNow() } label: {
                    row("Send now", icon: "paperplane.fill").fontWeight(.semibold)
                }
                .accessibilityIdentifier("composer.queueSendNow")
            }
            .buttonStyle(.plain)
            .frame(width: min(224, max(0, proxy.size.width - 32)))
            .fixedSize(horizontal: false, vertical: true)
            .padding(inset)
            .background(Brand.paper.opacity(0.85), in: shape)
            .glassEffect(.regular, in: shape)
            .shadow(color: .black.opacity(0.12), radius: 16, y: 5)
            .accessibilityElement(children: .contain)
            .accessibilityAddTraits(.isModal)
            .accessibilityAction(.escape, dismiss)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomTrailing)
            .padding(.trailing, trailing - centerInset)
            .padding(.bottom, proxy.size.height - button.midY - centerInset)
        }
    }

    private func row(_ title: LocalizedStringKey, icon: String) -> some View {
        HStack(spacing: 8) {
            Text(title)
            Spacer(minLength: 0)
            Image(systemName: icon).frame(width: side)
        }
        .padding(.leading, 14)
        .frame(minHeight: side)
        .contentShape(Rectangle())
    }
}
