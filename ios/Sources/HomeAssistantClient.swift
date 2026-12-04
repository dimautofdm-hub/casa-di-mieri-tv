import Foundation
import Security
import SwiftUI

struct HAEntity: Codable, Identifiable {
    let entity_id: String
    let state: String
    let attributes: Attributes
    var id: String { entity_id }
    var domain: String { entity_id.components(separatedBy: ".").first ?? "" }
    var name: String { attributes.friendly_name ?? entity_id }
    struct Attributes: Codable {
        let friendly_name: String?
        let unit_of_measurement: String?
    }
}

enum HAError: LocalizedError {
    case address, unauthorized, network, invalidResponse, keychain
    var errorDescription: String? {
        switch self {
        case .address: return "Inserisci l'indirizzo HTTPS del tuo Home Assistant."
        case .unauthorized: return "Accesso negato. Verifica il token o i permessi."
        case .network: return "Server non raggiungibile. Verifica rete, indirizzo e certificato."
        case .invalidResponse: return "Risposta di Home Assistant non valida o azione non disponibile."
        case .keychain: return "Impossibile salvare le credenziali nel portachiavi."
        }
    }
}

enum HAKeychain {
    private static let service = "it.casadimieri.app.homeassistant"
    private static func query(_ server: String) -> [String: Any] {
        [kSecClass as String: kSecClassGenericPassword,
         kSecAttrService as String: service,
         kSecAttrAccount as String: server]
    }
    static func read(_ server: String) -> String? {
        var q = query(server)
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &item) == errSecSuccess,
              let data = item as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }
    static func save(_ token: String, server: String) throws {
        let q = query(server)
        let data = Data(token.utf8)
        let updates = [kSecValueData as String: data]
        let status = SecItemUpdate(q as CFDictionary, updates as CFDictionary)
        if status == errSecItemNotFound {
            var insert = q
            insert[kSecValueData as String] = data
            insert[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
            guard SecItemAdd(insert as CFDictionary, nil) == errSecSuccess else { throw HAError.keychain }
        } else if status != errSecSuccess { throw HAError.keychain }
    }
    @discardableResult
    static func delete(_ server: String) -> Bool {
        let status = SecItemDelete(query(server) as CFDictionary)
        return status == errSecSuccess || status == errSecItemNotFound
    }
}

// Authentication must never follow a redirect to another origin.
final class NoRedirectDelegate: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest,
                    completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}

struct HAClient {
    let server: URL
    let token: String
    private static let session: URLSession = {
        let config = URLSessionConfiguration.ephemeral
        config.urlCache = nil
        config.httpCookieStorage = nil
        config.timeoutIntervalForRequest = 25
        return URLSession(configuration: config, delegate: NoRedirectDelegate(), delegateQueue: nil)
    }()

    static func normalized(_ raw: String) -> URL? {
        guard var c = URLComponents(string: raw.trimmingCharacters(in: .whitespacesAndNewlines)),
              c.scheme?.lowercased() == "https",
              let host = c.host, !host.isEmpty,
              c.user == nil, c.password == nil, c.query == nil, c.fragment == nil,
              c.path.isEmpty || c.path == "/"
        else { return nil }
        c.scheme = "https"
        c.host = host.lowercased()
        c.path = ""
        if c.port == 443 { c.port = nil }
        return c.url
    }
    func request(_ path: [String], body: [String: String]? = nil) async throws -> Data {
        let url = path.reduce(server) { $0.appendingPathComponent($1) }
        var req = URLRequest(url: url)
        req.setValue("Bearer " + token, forHTTPHeaderField: "Authorization")
        req.setValue("application/json", forHTTPHeaderField: "Accept")
        if let body {
            req.httpMethod = "POST"
            req.setValue("application/json", forHTTPHeaderField: "Content-Type")
            req.httpBody = try JSONSerialization.data(withJSONObject: body)
        }
        let data: Data
        let response: URLResponse
        do { (data, response) = try await Self.session.data(for: req) }
        catch is CancellationError { throw CancellationError() }
        catch { throw HAError.network }
        guard let status = (response as? HTTPURLResponse)?.statusCode else { throw HAError.invalidResponse }
        if status == 401 || status == 403 { throw HAError.unauthorized }
        guard (200...299).contains(status) else { throw HAError.invalidResponse }
        return data
    }
    func entities() async throws -> [HAEntity] {
        let data = try await request(["api", "states"])
        do { return try JSONDecoder().decode([HAEntity].self, from: data) }
        catch { throw HAError.invalidResponse }
    }
    func setPower(_ entity: HAEntity, on: Bool) async throws {
        guard ["light", "switch"].contains(entity.domain),
              ["on", "off"].contains(entity.state) else { throw HAError.invalidResponse }
        _ = try await request(["api", "services", entity.domain, on ? "turn_on" : "turn_off"],
                              body: ["entity_id": entity.id])
    }
    struct Answer: Decodable {
        let conversation_id: String?
        let response: Response
        struct Response: Decodable {
            let speech: Speech?
            struct Speech: Decodable {
                let plain: Plain?
                struct Plain: Decodable { let speech: String }
            }
        }
    }
    func ask(_ text: String, agent: String, conversation: String?) async throws -> Answer {
        var body = ["text": text]
        if !agent.isEmpty { body["agent_id"] = agent }
        if let conversation { body["conversation_id"] = conversation }
        let data = try await request(["api", "conversation", "process"], body: body)
        do { return try JSONDecoder().decode(Answer.self, from: data) }
        catch { throw HAError.invalidResponse }
    }
}
