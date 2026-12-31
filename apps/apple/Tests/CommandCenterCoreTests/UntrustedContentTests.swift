import Foundation
import Testing
@testable import CommandCenterCore

@Suite("Untrusted content")
struct UntrustedContentTests {
    private func decide(_ text: String, host: Bool = true) -> LinkPolicy.Action {
        LinkPolicy.decide(URL(string: text)!, hostFile: host ? { HostFileLinks.path(from: $0) } : nil)
    }

    @Test func webLinksOpenInTheBrowser() {
        #expect(decide("https://example.com/a") == .openWeb(URL(string: "https://example.com/a")!))
        #expect(decide("HTTP://example.com") == .openWeb(URL(string: "HTTP://example.com")!))
    }

    @Test func hostMediaLinksRequireExactOriginAndParseLocalAndProjectReferences() throws {
        let host = try #require(URL(string: "https://mini.tailnet.ts.net:8443"))
        let local = try #require(URL(string: "https://mini.tailnet.ts.net:8443/api/fs/stream?kind=local&path=%2Ftmp%2Freview.png"))
        #expect(LinkPolicy.authenticatedHostFileReference(local, hostURL: host) == .local(path: "/tmp/review.png"))
        let project = try #require(URL(string: "https://mini.tailnet.ts.net:8443/#/review?kind=project&pe_id=p1&relative_path=dist/index.html"))
        #expect(LinkPolicy.authenticatedHostFileReference(project, hostURL: host) == nil)
        let projectImage = try #require(URL(string: "https://mini.tailnet.ts.net:8443/#/review?kind=project&pe_id=p1&relative_path=dist/shot.png"))
        #expect(LinkPolicy.authenticatedHostFileReference(projectImage, hostURL: host) == .project(peID: "p1", relativePath: "dist/shot.png"))
        let foreign = try #require(URL(string: "https://evil.example:8443/api/fs/stream?kind=local&path=%2Ftmp%2Freview.png"))
        #expect(LinkPolicy.authenticatedHostFileReference(foreign, hostURL: host) == nil)
    }

    @Test func privateReviewLinkPreservesEncodedNamesAndRejectsOtherOrigins() async throws {
        let host = try #require(URL(string: "https://mini.tailnet.ts.net:8443"))
        let suffix = "/#/review?kind=upload&path=%2Ftmp%2Fcut+%2B%20%232.mp4"
        let url = try #require(URL(string: host.absoluteString + suffix))
        let file = try #require(LinkPolicy.authenticatedHostFileReference(url, hostURL: host))
        #expect(file == .upload(path: "/tmp/cut + #2.mp4"))
        let client = CommandCenterAPIClient(baseURL: host)
        let request = try await client.streamRequest(file: file)
        let stream = try #require(request.url)
        #expect(stream.absoluteString.contains("%2B"))
        #expect(LinkPolicy.authenticatedHostFileReference(stream, hostURL: host) == file)
        for other in ["http://mini.tailnet.ts.net:8443", "https://mini.tailnet.ts.net", "https://user@mini.tailnet.ts.net:8443"] {
            let foreign = try #require(URL(string: other + suffix))
            #expect(LinkPolicy.authenticatedHostFileReference(foreign, hostURL: host) == nil)
        }
    }

    @Test func hostFileLinksOpenAsFilesOnlyWhereOffered() {
        #expect(decide("/Users/me/report.md") == .openHostFile("/Users/me/report.md"))
        #expect(decide("file:///tmp/a.png") == .openHostFile("/tmp/a.png"))
        #expect(decide("/Users/me/report.md", host: false) == .confirm(URL(string: "/Users/me/report.md")!))
    }

    @Test func otherSchemesNeedConfirmation() {
        for text in ["tel:+15555550100", "sms:+15555550100", "facetime://a@b.c", "shortcuts://run-shortcut?name=x",
                     "itms-services://?action=download-manifest&url=https://x", "venmo://paycharge", "javascript:alert(1)"] {
            #expect(decide(text) == .confirm(URL(string: text)!), "\(text)")
        }
    }

    @Test func webImagesWaitForATapAndHostFilesLoad() {
        #expect(RemoteImagePolicy.decide(source: "https://tracker.example/p.png?u=1", isHostPath: false) == .tapToLoad(host: "tracker.example"))
        #expect(RemoteImagePolicy.decide(source: "/Users/me/shot.png", isHostPath: true) == .autoLoad)
        #expect(RemoteImagePolicy.decide(source: "data:image/png;base64,AAAA", isHostPath: false) == .refuse)
        #expect(RemoteImagePolicy.decide(source: "ftp://x/y.png", isHostPath: false) == .refuse)
        #expect(RemoteImagePolicy.decide(source: "https:///nohost.png", isHostPath: false) == .refuse)
    }

    @Test func imageByteCap() {
        #expect(RemoteImagePolicy.withinCap(declaredLength: nil))
        #expect(RemoteImagePolicy.withinCap(declaredLength: -1))
        #expect(RemoteImagePolicy.withinCap(declaredLength: Int64(RemoteImagePolicy.maxBytes)))
        #expect(!RemoteImagePolicy.withinCap(declaredLength: Int64(RemoteImagePolicy.maxBytes) + 1))
        #expect(RemoteImagePolicy.withinCap(received: RemoteImagePolicy.maxBytes))
        #expect(!RemoteImagePolicy.withinCap(received: RemoteImagePolicy.maxBytes + 1))
    }
}

@Test func approvalNeedsTheReviewedCommitToBeTheOneShown() {
    #expect(ReviewGate.canApprove(reviewedHead: "abc", displayedHead: "abc", acknowledged: false))
    #expect(!ReviewGate.canApprove(reviewedHead: "abc", displayedHead: "def", acknowledged: false))
    #expect(!ReviewGate.canApprove(reviewedHead: "abc", displayedHead: nil, acknowledged: false))
    #expect(ReviewGate.canApprove(reviewedHead: "abc", displayedHead: "def", acknowledged: true))
    #expect(ReviewGate.short("0123456789abcdef") == "01234567")
}
