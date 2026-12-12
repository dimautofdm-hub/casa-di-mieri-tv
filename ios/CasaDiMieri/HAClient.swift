import Foundation
import Security

/// Sessione Home Assistant ricevuta dalla web app (stessa forma di cdm_mobile_session_320).
struct HASession: Codable {
    var access: String?
    var refresh: String?
    /// Millisecondi dall'epoch, come in JavaScript.
    var expires: Double?
}

enum HAError: Error, CustomLocalizedStringResourceConvertible {
    case notConfigured
    case notLoggedIn
    case network(String)
    case server(Int)
    case emptyAnswer

    var localizedStringResource: LocalizedStringResource {
        switch self {
        case .notConfigured: return "Apri prima l'app Casa Di Mieri e inserisci l'indirizzo di Home Assistant."
        case .notLoggedIn: return "Apri l'app Casa Di Mieri e accedi a Home Assistant."
        case .network(let m): return "Non riesco a raggiungere Home Assistant: \(m)"
        case .server(let c): return "Home Assistant ha risposto con errore \(c)."
        case .emptyAnswer: return "L'assistente non ha dato una risposta."
        }
    }
}

/// Salvataggio della sessione nel Portachiavi.
enum SessionStore {
    private static let service = "it.dimieri.casa.session"
    private static let account = "ha"

    static func load() -> HASession? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        var item: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess, let data = item as? Data else { return nil }
        return try? JSONDecoder().decode(HASession.self, from: data)
    }

    static func save(_ session: HASession) {
        guard let data = try? JSONEncoder().encode(session) else { return }
        let base: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account
        ]
        let attrs: [String: Any] = [
            kSecValueData as String: data,
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlock
        ]
        if SecItemUpdate(base as CFDictionary, attrs as CFDictionary) == errSecItemNotFound {
            SecItemAdd(base.merging(attrs) { $1 } as CFDictionary, nil)
        }
    }

    static func clear() {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account
        ]
        SecItemDelete(query as CFDictionary)
    }

    /// Riceve il JSON grezzo letto da localStorage nella web app.
    static func ingest(rawJSON: String) {
        guard !rawJSON.isEmpty, let data = rawJSON.data(using: .utf8),
              let session = try? JSONDecoder().decode(HASession.self, from: data),
              session.refresh != nil || session.access != nil else { return }
        save(session)
    }
}

/// Client minimo per Home Assistant, usato da Siri e Comandi.
actor HAClient {
    static let shared = HAClient()

    private let urlSession: URLSession = {
        let c = URLSessionConfiguration.ephemeral
        c.timeoutIntervalForRequest = 25
        return URLSession(configuration: c)
    }()

    private func origin() throws -> String {
        guard let o = AppSettings.haOrigin else { throw HAError.notConfigured }
        return o
    }

    func validToken() async throws -> String {
        guard var session = SessionStore.load() else { throw HAError.notLoggedIn }
        let nowMs = Date().timeIntervalSince1970 * 1000
        if let access = session.access, let exp = session.expires, exp > nowMs + 60_000 {
            return access
        }
        guard let refresh = session.refresh else { throw HAError.notLoggedIn }
        let base = try origin()
        var req = URLRequest(url: URL(string: base + "/auth/token")!)
        req.httpMethod = "POST"
        req.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        var form = URLComponents()
        form.queryItems = [
            URLQueryItem(name: "grant_type", value: "refresh_token"),
            URLQueryItem(name: "client_id", value: base + "/"),
            URLQueryItem(name: "refresh_token", value: refresh)
        ]
        req.httpBody = form.percentEncodedQuery?.data(using: .utf8)
        let (data, resp) = try await send(req)
        let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
        if code == 400 || code == 401 || code == 403 { throw HAError.notLoggedIn }
        guard code == 200 else { throw HAError.server(code) }
        struct TokenResponse: Decodable { let access_token: String; let expires_in: Double }
        guard let t = try? JSONDecoder().decode(TokenResponse.self, from: data) else { throw HAError.server(code) }
        session.access = t.access_token
        session.expires = nowMs + t.expires_in * 1000
        SessionStore.save(session)
        return t.access_token
    }

    /// Invia una domanda all'agente conversazionale, come fa la barra dell'assistente.
    func ask(_ text: String) async throws -> String {
        let base = try origin()
        let token = try await validToken()
        var req = URLRequest(url: URL(string: base + "/api/conversation/process")!)
        req.httpMethod = "POST"
        req.timeoutInterval = 60
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        let body: [String: Any] = ["text": text, "language": "it", "agent_id": AppSettings.agentId]
        req.httpBody = try JSONSerialization.data(withJSONObject: body)
        let (data, resp) = try await send(req)
        let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
        if code == 401 { throw HAError.notLoggedIn }
        guard code == 200 else { throw HAError.server(code) }
        guard let json = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let response = json["response"] as? [String: Any],
              let speech = response["speech"] as? [String: Any],
              let plain = speech["plain"] as? [String: Any],
              let answer = plain["speech"] as? String,
              !answer.isEmpty else { throw HAError.emptyAnswer }
        return answer
    }

    private func send(_ req: URLRequest) async throws -> (Data, URLResponse) {
        do {
            return try await urlSession.data(for: req)
        } catch {
            throw HAError.network(error.localizedDescription)
        }
    }
}
