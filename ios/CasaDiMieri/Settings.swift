import Foundation

/// Impostazioni dell'app, salvate in UserDefaults.
enum AppSettings {
    private static let defaults = UserDefaults.standard

    static let defaultAgent = "conversation.google_ai_conversation"
    static let defaultPage = "/local/cdm-mobile/index.html"

    /// Origine di Home Assistant, es. https://casa.example.com (senza percorso).
    static var haOrigin: String? {
        get { defaults.string(forKey: "haOrigin") }
        set { defaults.set(newValue, forKey: "haOrigin") }
    }

    static var pagePath: String {
        get { defaults.string(forKey: "pagePath") ?? defaultPage }
        set { defaults.set(newValue, forKey: "pagePath") }
    }

    static var agentId: String {
        get { defaults.string(forKey: "agentId") ?? defaultAgent }
        set { defaults.set(newValue, forKey: "agentId") }
    }

    static var faceIDEnabled: Bool {
        get { defaults.object(forKey: "faceID") as? Bool ?? true }
        set { defaults.set(newValue, forKey: "faceID") }
    }

    /// Riduce un indirizzo qualsiasi alla sola origine (schema://host:porta).
    static func normalizeOrigin(_ raw: String) -> String? {
        var text = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        if text.isEmpty { return nil }
        if !text.lowercased().hasPrefix("http://") && !text.lowercased().hasPrefix("https://") {
            text = "https://" + text
        }
        guard let comps = URLComponents(string: text), let scheme = comps.scheme, let host = comps.host, !host.isEmpty else {
            return nil
        }
        var origin = "\(scheme.lowercased())://\(host.lowercased())"
        if let port = comps.port { origin += ":\(port)" }
        return origin
    }

    static var pageURL: URL? {
        guard let origin = haOrigin else { return nil }
        return URL(string: origin + pagePath)
    }
}
