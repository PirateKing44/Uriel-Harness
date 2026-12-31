// The scrolling transcript every chat surface uses: the rows in a readable
// column, an invisible end row, the pin to the end (`ChatScrollPin`) and the
// "jump to latest" button while unpinned. The caller wraps it in a
// `ScrollViewReader` and puts its composer in the bottom safe-area inset.
import CommandCenterCore
import SwiftUI
import UIKit

/// One observation for both the end and the usable viewport. Installing
/// separate geometry observers on the same scroll view can lose end changes.
private struct TranscriptViewport: Equatable {
    let atEnd: Bool
    let size: CGSize

    init(_ geometry: ScrollGeometry, bottomPadding: CGFloat) {
        size = CGSize(width: geometry.containerSize.width,
                      height: geometry.containerSize.height - geometry.contentInsets.bottom)
        atEnd = ChatScrollPin.isAtEnd(
            contentOffsetY: geometry.contentOffset.y,
            containerHeight: geometry.containerSize.height,
            bottomInset: geometry.contentInsets.bottom,
            contentHeight: max(0, geometry.contentSize.height - bottomPadding)
        )
    }
}

/// Only materialized rows contribute bounds. The end marker is deliberately
/// excluded: its estimated position doesn't establish that a message is visible.
struct TranscriptRowBounds: PreferenceKey {
    static var defaultValue: [Anchor<CGRect>] { [] }

    static func reduce(value: inout [Anchor<CGRect>], nextValue: () -> [Anchor<CGRect>]) {
        value.append(contentsOf: nextValue())
    }
}

struct ChatTranscriptView<Rows: View, Empty: View>: View {
    let style: ChatSurfaceStyle
    @Binding var pin: ChatScrollPin
    let proxy: ScrollViewProxy
    /// Changes whenever rows are added or a streaming reply grows.
    let signature: Int
    /// The jump button shows only over a transcript that has rows.
    let hasContent: Bool
    /// Projects reveal bounded pages of measured rows. Bot timelines
    /// arrive as one list and still need lazy loading.
    var measureRows = false
    @ViewBuilder var rows: () -> Rows
    /// Loading and empty states, centred over the transcript.
    @ViewBuilder var empty: () -> Empty

    @State private var layoutGeneration = 0
    @Environment(\.scenePhase) private var scenePhase
    @State private var phase: ScrollPhase = .idle
    /// The `UIScrollView` under the `ScrollView`, to stop a flick's momentum.
    @State private var scroller = ChatScroller()
    @State private var fold = ChatFoldAction()
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private var motion: ChatScrollPin.Motion { ChatScroll.motion(phase) }

    @ViewBuilder private var contents: some View {
        rows()
        Color.clear
            .frame(height: 1)
            .id(style.bottomID)
            .onScrollVisibilityChange { visible in
                // A fast flick can move the marker out of the lazy
                // stack before the next geometry sample arrives.
                if visible {
                    // A lazy stack can finish measuring after the last
                    // geometry event. Confirm the marker clears the inset.
                    if let view = scroller.scrollView, view.window != nil,
                       !ChatScrollPin.isAtEnd(contentOffsetY: view.contentOffset.y,
                                              containerHeight: view.bounds.height,
                                              bottomInset: view.adjustedContentInset.bottom,
                                              contentHeight: view.contentSize.height - style.bottomPadding) {
                        return
                    }
                    pin.geometryChanged(atBottom: true, motion: .programmatic)
                    if pin.jumping { pin.jumpLanded() }
                } else if phase == .interacting || phase == .decelerating {
                    pin.geometryChanged(atBottom: false, motion: motion)
                }
            }
    }

    @ViewBuilder private var stack: some View {
        if measureRows {
            VStack(alignment: .leading, spacing: style.rowSpacing) { contents }
        } else {
            LazyVStack(alignment: .leading, spacing: style.rowSpacing) { contents }
        }
    }

    var body: some View {
        ScrollView {
            stack
                .id(layoutGeneration)
                .padding(.horizontal, style.horizontalPadding)
                .padding(.top, style.topPadding)
                // The end marker already contributes one row of spacing.
                .padding(.bottom, max(0, style.bottomPadding - style.rowSpacing))
                .frame(maxWidth: style.column ?? .infinity)
                .frame(maxWidth: .infinity)
                .background { ScrollViewFinder(scroller: scroller) }
        }
        .modifier(BottomAnchor(shortContentAtBottom: style.shortContentAtBottom, following: pin.pinned))
        .scrollDismissesKeyboard(.interactively)
        .onScrollPhaseChange { _, newPhase, context in
            if newPhase == .interacting { scroller.jump?.cancel() }
            phase = newPhase
            let nextMotion = ChatScroll.motion(newPhase)
            let viewport = TranscriptViewport(context.geometry, bottomPadding: style.bottomPadding)
            pin.geometryChanged(atBottom: viewport.atEnd, motion: nextMotion)
            pin.scrollPhaseChanged(motion: nextMotion)
        }
        .onScrollGeometryChange(for: TranscriptViewport.self) {
            TranscriptViewport($0, bottomPadding: style.bottomPadding)
        } action: { previous, current in
            // The marker can be onscreen behind the composer. Use the same
            // inset-aware measurement for landing and button visibility.
            pin.geometryChanged(atBottom: current.atEnd, motion: motion)
            if current.atEnd, pin.jumping { pin.jumpLanded() }
            guard pin.pinned, !pin.jumping else { return }
            let resized = previous.size != current.size
            if resized || (!current.atEnd && phase == .idle) {
                ChatScroll.scrollToEnd(proxy, style: style, scroller: scroller, pin: $pin,
                                       animated: false, afterResize: true)
            }
        }
        // No scroll on every content-height change: in a lazy stack the height
        // keeps changing as rows replace estimates, and scrolling on each change
        // looped. The `.sizeChanges` anchor keeps the end in view instead.
        .onChange(of: signature) {
            guard !pin.jumping, pin.shouldScroll(on: .content) else { return }
            ChatScroll.scrollToEnd(
                proxy,
                style: style,
                scroller: scroller,
                pin: $pin,
                animated: false
            )
        }
        // Every scroll to the end the user asks for (Send, jump to latest, Ask
        // Again, a thread opening): `ChatScrollPin.requestEnd`.
        .onChange(of: pin.endRequest, initial: true) { _, request in
            guard pin.jumping, let request else { return }
            ChatScroll.scrollToEnd(
                proxy,
                style: style,
                scroller: scroller,
                pin: $pin,
                animated: request.animated && !reduceMotion
            )
        }
        .environment(\.chatFold, fold.performing { id, startHidden, toggle in
            ChatScroll.fold(proxy, id: id, startHidden: startHidden, pin: $pin, isIdle: { phase == .idle }, toggle: toggle)
        })
        .onDisappear { scroller.jump?.cancel() }
        .overlayPreferenceValue(TranscriptRowBounds.self) { bounds in
            GeometryReader { geometry in
                let insets = geometry.safeAreaInsets
                let viewport = CGRect(x: 0, y: insets.top, width: geometry.size.width,
                                      height: max(0, geometry.size.height - insets.top - insets.bottom))
                if hasContent, phase == .idle, scenePhase == .active, !pin.holding,
                   !viewport.isEmpty, !bounds.contains(where: { !geometry[$0].intersection(viewport).isEmpty }) {
                    TranscriptLayoutRecovery {
                        guard !scroller.isTouched, scroller.scrollView?.window != nil else { return }
                        scroller.jump?.cancel()
                        layoutGeneration &+= 1
                        pin.requestEnd()
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                }
            }
        }
        .overlay { empty() }
        // An overlay, not part of the bottom inset: growing the inset would
        // itself move the view off the end and keep the button showing.
        .overlay(alignment: .bottom) {
            ZStack {
                if pin.showsJumpToLatest, hasContent {
                    Button {
                        Haptics.tap()
                        pin.jumpToLatest()
                    } label: {
                        Image(systemName: "arrow.down")
                            .font(.body.weight(.semibold))
                            .frame(width: 44, height: 44)
                            .background(Color(uiColor: .label), in: Circle())
                            .foregroundStyle(Brand.paper)
                            .shadow(color: .black.opacity(0.18), radius: 4, y: 2)
                    }
                    .buttonStyle(.plain)
                    .padding(.bottom, 8)
                    .accessibilityLabel("Scroll to bottom")
                    .accessibilityIdentifier(style.jumpID)
                    .transition(.opacity.combined(with: .scale(scale: 0.8)))
                }
            }
            // On the button only: on the whole scroll view this implicit
            // animation also animated the scroll that changed the pin.
            .animation(.easeInOut(duration: 0.15), value: pin.showsJumpToLatest)
        }
    }
}

/// A large streaming reply or a group of collapsing tool calls can invalidate
/// lazy height estimates. Wait through transient layout passes, then rebuild
/// only the row stack once. A visible row or a new drag cancels this task.
private struct TranscriptLayoutRecovery: View {
    let recover: () -> Void
    @State private var needsRetry = false

    var body: some View {
        ZStack {
            if needsRetry {
                Button("Show latest messages", systemImage: "arrow.down", action: recover)
                    .buttonStyle(.bordered)
            }
        }
        .task {
            do {
                try await Task.sleep(for: .milliseconds(450))
                recover()
                try await Task.sleep(for: .milliseconds(750))
                needsRetry = true
            } catch { return }
        }
    }
}

/// Follow size changes only while pinned. A streaming reply growing below
/// the viewport must not drag a reader out of history.
private struct BottomAnchor: ViewModifier {
    let shortContentAtBottom: Bool
    let following: Bool

    func body(content: Content) -> some View {
        if shortContentAtBottom {
            content
                .defaultScrollAnchor(.bottom)
                .defaultScrollAnchor(following ? .bottom : nil, for: .sizeChanges)
        } else {
            content
                .defaultScrollAnchor(.bottom, for: .initialOffset)
                .defaultScrollAnchor(following ? .bottom : nil, for: .sizeChanges)
        }
    }
}

/// Show more and Show less on a long bubble: keeps the bubble's start in place
/// while it changes size, so neither the text nor a reply arriving at that
/// moment carries the reader away. Every transcript provides one.
///
/// A plain reference, so handing it down again never redraws the bubbles.
@MainActor
final class ChatFoldAction {
    /// The row, whether the bubble's start is above what is on screen, and the change itself.
    typealias Perform = @MainActor (_ id: String, _ startHidden: Bool, _ toggle: @escaping @MainActor () -> Void) -> Void

    private(set) var perform: Perform = { _, _, toggle in toggle() }

    nonisolated init() {}

    func performing(_ perform: @escaping Perform) -> ChatFoldAction {
        self.perform = perform
        return self
    }
}

extension EnvironmentValues {
    @Entry var chatFold: ChatFoldAction?
}

enum ChatScroll {
    /// Stop following the end, change the bubble, and leave its start where it
    /// is. Show less far down a long message has its start above the screen;
    /// only then does the transcript scroll, to bring the start back.
    @MainActor
    static func fold(
        _ proxy: ScrollViewProxy,
        id: String,
        startHidden: Bool,
        pin: Binding<ChatScrollPin>,
        isIdle: @escaping @MainActor () -> Bool,
        toggle: @escaping @MainActor () -> Void
    ) {
        pin.wrappedValue.beginFold()
        withAnimation(.snappy) {
            toggle()
            if startHidden { proxy.scrollTo(id, anchor: .top) }
        }
        Task { @MainActor in
            // `.snappy` runs about half a second; then lazy rows have settled.
            try? await Task.sleep(for: .milliseconds(550))
            guard pin.wrappedValue.holding else { return }
            // Not while the reader is already scrolling somewhere else.
            if startHidden, isIdle() { proxy.scrollTo(id, anchor: .top) }
            pin.wrappedValue.foldSettled()
        }
    }

    /// SwiftUI's scroll phase as the pin's `Motion`.
    static func motion(_ phase: ScrollPhase) -> ChatScrollPin.Motion {
        switch phase {
        case .interacting: .dragging
        case .decelerating: .decelerating
        case .animating: .programmatic
        default: .idle
        }
    }

    /// A scroll to the end the user asked for (`ChatScrollPin.requestEnd`):
    /// stop whatever is still moving the list and scroll to the end. One
    /// cancellable path serves new rows, Send, "jump to latest", Ask Again
    /// and a thread opening. Geometry, rather than a delayed correction,
    /// decides whether the end actually landed.
    ///
    /// Build 31 lost taps that came while a flick was still decelerating: the
    /// momentum kept setting the offset and overrode `scrollTo`, the button
    /// hid (the pin said "following") and the list stopped short of the end.
    /// Stopping the momentum first, as a finger on the list would, makes every
    /// tap land. The task yields through SwiftUI's layout passes and is
    /// replaced by any new content, keyboard resize, drag, or end request.
    @MainActor
    static func scrollToEnd(
        _ proxy: ScrollViewProxy,
        style: ChatSurfaceStyle,
        scroller: ChatScroller,
        pin: Binding<ChatScrollPin>,
        animated: Bool,
        afterResize: Bool = false
    ) {
        if !afterResize { scroller.stopMomentum() }
        let bottomID = style.bottomID
        scroller.jump?.cancel()
        scroller.jump = Task { @MainActor in
            // Only correct a measured gap. Keep a single task while estimates
            // settle and never interrupt the animation with an immediate snap.
            if afterResize {
                // Keyboard animations can report a new inset every frame.
                // Let the built-in anchor lay out the lazy stack first. A
                // drag, explicit jump, or newer resize cancels this check.
                do { try await Task.sleep(for: .milliseconds(100)) }
                catch { return }
                guard !pin.wrappedValue.jumping, pin.wrappedValue.pinned, !scroller.isTouched else { return }
                if let view = scroller.scrollView, view.window != nil {
                    let end = view.contentSize.height + view.adjustedContentInset.bottom - view.bounds.height
                    if end - view.contentOffset.y <= style.bottomPadding + 2 {
                        pin.wrappedValue.geometryChanged(atBottom: true, motion: .programmatic)
                        return
                    }
                } else if pin.wrappedValue.atBottom {
                    return
                }
            } else {
                await Task.yield()
            }
            guard !Task.isCancelled, pin.wrappedValue.pinned, !scroller.isTouched else { return }
            if animated {
                withAnimation(.easeOut(duration: 0.24)) { proxy.scrollTo(bottomID, anchor: .bottom) }
                try? await Task.sleep(for: .milliseconds(250))
            } else {
                proxy.scrollTo(bottomID, anchor: .bottom)
            }
            for pass in 0...3 {
                try? await Task.sleep(for: .milliseconds(32 << pass))
                guard !Task.isCancelled, pin.wrappedValue.pinned, !scroller.isTouched else { return }
                if let view = scroller.scrollView, view.window != nil {
                    let end = view.contentSize.height + view.adjustedContentInset.bottom - view.bounds.height
                    if end - view.contentOffset.y <= style.bottomPadding + 2 {
                        pin.wrappedValue.geometryChanged(atBottom: true, motion: .programmatic)
                        if pin.wrappedValue.jumping { pin.wrappedValue.jumpLanded() }
                        return
                    }
                    if pass >= 2 {
                        view.setContentOffset(CGPoint(x: view.contentOffset.x, y: end), animated: false)
                    } else {
                        proxy.scrollTo(bottomID, anchor: .bottom)
                    }
                } else if !pin.wrappedValue.atBottom {
                    proxy.scrollTo(bottomID, anchor: .bottom)
                }
            }
            guard !Task.isCancelled else { return }
            if pin.wrappedValue.jumping {
                // The final UIKit correction may finish before SwiftUI has
                // delivered its next geometry callback.
                if let view = scroller.scrollView,
                   view.contentOffset.y + view.bounds.height - view.adjustedContentInset.bottom >= view.contentSize.height - style.bottomPadding - 2 {
                    pin.wrappedValue.geometryChanged(atBottom: true, motion: .programmatic)
                }
                pin.wrappedValue.jumpLanded()
            }
        }
    }
}

/// The `UIScrollView` behind a SwiftUI `ScrollView`, found by
/// `ScrollViewFinder`. SwiftUI has no call that stops momentum.
@MainActor
final class ChatScroller {
    weak var scrollView: UIScrollView?
    /// The jump's settle passes, replaced by the next tap.
    var jump: Task<Void, Never>?

    /// A finger is on the list.
    var isTouched: Bool { scrollView.map { $0.isTracking || $0.isDragging } ?? false }

    /// Stop a deceleration or bounce where it is. Setting the current offset
    /// without animation is UIKit's way to cancel momentum.
    func stopMomentum() {
        guard let scrollView, scrollView.isDecelerating else { return }
        scrollView.setContentOffset(scrollView.contentOffset, animated: false)
    }
}

/// An empty view in the scroll content that hands its enclosing
/// `UIScrollView` to a `ChatScroller`.
private struct ScrollViewFinder: UIViewRepresentable {
    let scroller: ChatScroller

    func makeUIView(context: Context) -> FinderView {
        let view = FinderView()
        view.isUserInteractionEnabled = false
        view.isAccessibilityElement = false
        view.scroller = scroller
        return view
    }

    func updateUIView(_ view: FinderView, context: Context) {
        view.scroller = scroller
        view.attach()
    }

    final class FinderView: UIView {
        weak var scroller: ChatScroller?

        override func didMoveToWindow() {
            super.didMoveToWindow()
            attach()
        }

        func attach() {
            guard let scroller, scroller.scrollView == nil || scroller.scrollView?.window == nil else { return }
            var view = superview
            while let current = view {
                if let scrollView = current as? UIScrollView {
                    scroller.scrollView = scrollView
                    return
                }
                view = current.superview
            }
        }
    }
}
