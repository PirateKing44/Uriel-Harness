import Foundation
import CoreFoundation

/// Only the three literal calls shared with the desktop renderer. No expression evaluation.
public enum OpenUIVisual: Equatable, Sendable {
    case compare(title: String, options: [String], rows: [String], values: [[String]])
    case trend(title: String, labels: [String], values: [Double], unit: String)
    case steps(title: String, labels: [String], details: [String])

    public static func parse(_ payload: String) -> Self? {
        guard payload.utf8.count <= 16_384,
              let call = payload.wholeMatch(of: #/\s*root\s*=\s*(Compare|Trend|Steps)\s*\(([\s\S]*)\)\s*/#),
              let args = try? JSONSerialization.jsonObject(with: Data("[\(call.2)]".utf8)) as? [Any],
              args.count >= 3, let title = args[0] as? String, valid(title),
              let labels = args[1] as? [String], labels.allSatisfy({ valid($0) })
        else { return nil }

        switch call.1 {
        case "Compare":
            guard args.count == 4, (2...6).contains(labels.count),
                  let rows = args[2] as? [String], (1...20).contains(rows.count),
                  rows.allSatisfy({ valid($0) }), let cells = args[3] as? [[String]],
                  cells.count == rows.count, cells.allSatisfy({ row in
                      row.count == labels.count && row.allSatisfy { valid($0, limit: 500) }
                  }) else { return nil }
            return .compare(title: title, options: labels, rows: rows, values: cells)
        case "Trend":
            guard args.count == 4, (2...40).contains(labels.count),
                  let numbers = args[2] as? [NSNumber], numbers.count == labels.count,
                  numbers.allSatisfy({ CFGetTypeID($0) != CFBooleanGetTypeID() && abs($0.doubleValue) <= 1e12 }),
                  let unit = args[3] as? String, unit.utf16.count <= 32 else { return nil }
            return .trend(title: title, labels: labels, values: numbers.map(\.doubleValue), unit: unit)
        case "Steps":
            guard args.count == 3, (2...12).contains(labels.count),
                  let details = args[2] as? [String], details.count == labels.count,
                  details.allSatisfy({ valid($0, limit: 500) }) else { return nil }
            return .steps(title: title, labels: labels, details: details)
        default:
            return nil
        }
    }

    private static func valid(_ value: String, limit: Int = 120) -> Bool {
        value.utf16.count <= limit && !value.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }
}
