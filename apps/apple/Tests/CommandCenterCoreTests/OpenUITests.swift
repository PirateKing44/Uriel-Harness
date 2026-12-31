import Testing
@testable import CommandCenterCore

@Suite struct OpenUITests {
    @Test func completeAssistantBlock() {
        let source = #"root = Compare("Plan", ["A","B"], ["Cost"], [["$1","$2"]])"#
        let blocks = MarkdownParser.parse("Before\n```openui\n" + source + "\n```\nAfter")
        #expect(blocks == [.paragraph("Before"), .code(language: "openui", code: source, isComplete: true), .paragraph("After")])
        #expect(OpenUIVisual.parse(source) == .compare(title: "Plan", options: ["A", "B"], rows: ["Cost"], values: [["$1", "$2"]]))
        #expect(MarkdownParser.parse("```openui\n" + source) == [.code(language: "openui", code: source, isComplete: false)])
        #expect(MarkdownParser.parse("````md\n```openui\n" + source + "\n```\n````").count == 1)
    }

    @Test func literalCalls() {
        #expect(OpenUIVisual.parse(#"root = Trend( "Q", ["Jan","Feb"], [-12,14], "ms")"#)
                == .trend(title: "Q", labels: ["Jan", "Feb"], values: [-12, 14], unit: "ms"))
        #expect(OpenUIVisual.parse(#"root=Steps("Ship",["Build","Test"],["Code","Verify"])"#)
                == .steps(title: "Ship", labels: ["Build", "Test"], details: ["Code", "Verify"]))
    }

    @Test func rejectsInvalidCalls() {
        for input in [
            #"root = Trend("Q", ["A","B"], [true,2], "")"#,
            #"root = Trend("Q", ["A","B"], [1e999,2], "")"#,
            #"root = Compare("Q", ["A","B"], ["R"], [["a"]])"#,
            #"root = Steps("Q", ["A","B"], ["one"])"#,
            #"root = Steps("Q", ["A","B"], ["one",Query("data")])"#,
            #"root = Query("data")"#,
            String(repeating: " ", count: 16_385) + #"root = Trend("Q", ["A","B"], [1,2], "")"#
        ] { #expect(OpenUIVisual.parse(input) == nil) }
    }
}
