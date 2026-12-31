// What the app does with links and images that arrive inside message Markdown written by an
// agent, a bot or a Telegram sender: all of it is untrusted, and one tap or one render must not
// hand it to another app, a phone call or a tracking pixel.
import Foundation

public enum LinkPolicy {
    public enum Action: Equatable, Sendable {
        /// http or https: opens in the in-app browser.
        case openWeb(URL)
        /// A file on the host, opened through the authenticated download.
        case openHostFile(String)
        /// Any other scheme (`tel:`, `sms:`, `shortcuts:`, another app's deep link): not opened
        /// until the user has seen the real URL and agreed.
        case confirm(URL)
    }

    /// `hostFile` resolves a tapped URL to a host path, or nil when it is not a host-file link;
    /// pass nil where host-file links are not offered.
    public static func decide(_ url: URL, hostFile: ((URL) -> String?)?) -> Action {
        if let scheme = url.scheme?.lowercased(), scheme == "http" || scheme == "https" {
            return .openWeb(url)
        }
        if let hostFile, let path = hostFile(url) { return .openHostFile(path) }
        return .confirm(url)
    }

    /// Recognise links produced by the host's media/review UI. The reference
    /// is returned only for the exact configured origin, so bearer auth is
    /// never applied to an arbitrary website.
    public static func authenticatedHostFileReference(_ url: URL, hostURL: URL) -> ChatFileReference? {
        guard HostCredential.hostKey(url) == HostCredential.hostKey(hostURL),
              url.user == nil, url.password == nil,
              let parts = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return nil }
        let query: String
        if parts.path == "/api/fs/stream", let encoded = parts.percentEncodedQuery {
            query = encoded
        } else if parts.path == "/", let fragment = parts.percentEncodedFragment, fragment.hasPrefix("/review?") {
            query = String(fragment.dropFirst("/review?".count))
        } else {
            return nil
        }

        // The host uses form encoding. Decode '+' as a space but preserve literal %2B.
        var values = [String: String]()
        for pair in query.split(separator: "&") {
            let fields = pair.split(separator: "=", maxSplits: 1, omittingEmptySubsequences: false)
            guard fields.count == 2, let value = fields[1].replacingOccurrences(of: "+", with: " ").removingPercentEncoding,
                  values.updateValue(value, forKey: String(fields[0])) == nil else { return nil }
        }
        guard let kind = values["kind"],
              let path = values[kind == "project" ? "relative_path" : "path"],
              !path.contains("\0"), !path.split(separator: "/").contains(".."),
              AttachmentKind(name: path) != .file || ["avif", "ico"].contains((path as NSString).pathExtension.lowercased())
        else { return nil }
        switch kind {
        case "local" where path.hasPrefix("/"): return .local(path: path)
        case "upload" where path.hasPrefix("/"): return .upload(path: path)
        case "project" where !path.hasPrefix("/"):
            guard let peID = values["pe_id"], !peID.isEmpty else { return nil }
            return .project(peID: peID, relativePath: path)
        default: return nil
        }
    }
}

public enum RemoteImagePolicy {
    public enum Decision: Equatable, Sendable {
        /// Served by the host (a file on the host Mac): loads on its own.
        case autoLoad
        /// A web image: shows a placeholder naming the host and loads on tap.
        case tapToLoad(host: String)
        /// Not an image URL the app will fetch at all.
        case refuse
    }

    /// Byte cap for a tapped web image.
    public static let maxBytes = 15 * 1024 * 1024

    public static func decide(source: String, isHostPath: Bool) -> Decision {
        if isHostPath { return .autoLoad }
        guard let url = URL(string: source), let scheme = url.scheme?.lowercased() else { return .refuse }
        guard scheme == "http" || scheme == "https", let host = url.host, !host.isEmpty else { return .refuse }
        return .tapToLoad(host: host)
    }

    /// Whether a response of `declaredLength` bytes (-1 or nil when unknown) may be read.
    public static func withinCap(declaredLength: Int64?) -> Bool {
        guard let declaredLength, declaredLength >= 0 else { return true }
        return declaredLength <= Int64(maxBytes)
    }

    /// Whether `received` bytes are still under the cap.
    public static func withinCap(received: Int) -> Bool { received <= maxBytes }
}

/// Whether a merge approval may go ahead: it applies the commit the review captured, so that is
/// the commit the user must have been shown.
public enum ReviewGate {
    /// `displayedHead` is the branch head the screen last loaded; `reviewedHead` is the commit the
    /// review captured. When they differ the user must first acknowledge the reviewed commit.
    public static func canApprove(reviewedHead: String, displayedHead: String?, acknowledged: Bool) -> Bool {
        if displayedHead == reviewedHead { return true }
        return acknowledged
    }

    public static func short(_ commit: String) -> String { String(commit.prefix(8)) }
}
