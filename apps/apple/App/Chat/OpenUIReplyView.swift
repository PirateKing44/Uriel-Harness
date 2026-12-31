import Charts
import CommandCenterCore
import SwiftUI

/// Only top-level assistant blocks opt in. Nested quotes and source examples stay Markdown.
struct OpenUIReplyView: View {
    let text: String

    var body: some View {
        if text.contains("```openui") {
            VStack(alignment: .leading, spacing: 12) {
                ForEach(Array(MarkdownCache.blocks(for: text).enumerated()), id: \.offset) { _, block in
                    if case let .code("openui", code, complete) = block {
                        if complete {
                            if let visual = OpenUIVisual.parse(code) {
                                VisualCard(visual: visual).id(code)
                            } else {
                                Text("This visual is unavailable.").font(.caption).foregroundStyle(.secondary)
                            }
                        }
                    } else {
                        MarkdownBlockView(block: block)
                    }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        } else {
            MarkdownView(text)
        }
    }
}

private struct VisualCard: View {
    let visual: OpenUIVisual
    @State private var selected = 0

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            switch visual {
            case let .compare(title, options, rows, values):
                Text(title).font(.headline)
                Picker("Compare by", selection: $selected) {
                    ForEach(rows.indices, id: \.self) { i in Text(rows[i]).tag(i) }
                }
                .pickerStyle(.menu)
                ForEach(options.indices, id: \.self) { i in
                    Divider()
                    LabeledContent {
                        Text(values[selected][i]).monospacedDigit()
                    } label: {
                        Text(options[i])
                    }
                }
            case let .trend(title, labels, values, unit):
                Text(title).font(.headline)
                Chart(values.indices, id: \.self) { i in
                    LineMark(x: .value("Position", i), y: .value(title, values[i]))
                        .accessibilityLabel(Text(labels[i]))
                        .accessibilityValue(Text(amount(values[i], unit)))
                    if selected == i {
                        PointMark(x: .value("Position", i), y: .value(title, values[i]))
                    }
                }
                .chartXAxis(.hidden)
                .frame(height: 136)
                HStack {
                    Text(labels[0])
                    Spacer()
                    Text(labels[labels.count - 1])
                }
                .font(.caption).foregroundStyle(.secondary)
                Picker("Data point", selection: $selected) {
                    ForEach(labels.indices, id: \.self) { i in
                        Text(labels[i] + " · " + amount(values[i], unit)).tag(i)
                    }
                }
                .pickerStyle(.menu)
            case let .steps(title, labels, details):
                Text(title).font(.headline)
                ForEach(labels.indices, id: \.self) { i in
                    DisclosureGroup {
                        Text(details[i]).frame(maxWidth: .infinity, alignment: .leading)
                            .foregroundStyle(.secondary).padding(.vertical, 4)
                    } label: {
                        Text("\(i + 1) · \(labels[i])").font(.subheadline.weight(.semibold))
                    }
                }
            }
        }
        .padding(14)
        .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
        .accessibilityElement(children: .contain)
    }

    private func amount(_ value: Double, _ unit: String) -> String {
        let number = String(value)
        return (number.hasSuffix(".0") ? String(number.dropLast(2)) : number) + (unit.isEmpty ? "" : " " + unit)
    }
}
