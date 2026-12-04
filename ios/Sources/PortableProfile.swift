import SwiftUI

struct PortableProfile: Codable {
    let version: Int
    let homeName: String
    let favorites: [String]
    let agent: String

    var isValid: Bool {
        version == 1 && !homeName.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        && homeName.count <= 80 && favorites.count <= 500
        && Set(favorites).count == favorites.count
        && favorites.allSatisfy { $0.count <= 255 && $0.range(of: "^[a-z0-9_]+\\.[a-z0-9_]+$", options: .regularExpression) != nil }
        && agent.count <= 255 && agent.range(of: "^(conversation\\.[a-z0-9_]+)?$", options: .regularExpression) != nil
    }
}

struct ProfileTransferView: View {
    @AppStorage("cdm.homeName") private var homeName = "La mia casa"
    @AppStorage("cdm.favorites") private var favorites = ""
    @AppStorage("cdm.agent") private var agent = ""
    @State private var content = ""
    @State private var message = ""
    @State private var confirmImport = false
    var body: some View {
        Form {
            Section("Profilo JSON") {
                Text("Trasferisci il profilo soltanto tra dispositivi collegati alla stessa abitazione. Non contiene indirizzi o credenziali.")
                    .font(.footnote)
                TextEditor(text: $content).frame(minHeight: 180)
                    .autocorrectionDisabled().textInputAutocapitalization(.never)
                Button("Esporta") {
                    let profile = PortableProfile(version: 1, homeName: homeName, favorites: favorites.split(separator: "|").map(String.init), agent: agent)
                    guard profile.isValid, let data = try? JSONEncoder().encode(profile) else { message = "Profilo non valido."; return }
                    content = String(decoding: data, as: UTF8.self)
                    message = "Profilo pronto."
                }
                if !content.isEmpty { ShareLink(item: content) { Label("Condividi JSON", systemImage: "square.and.arrow.up") } }
                Button("Importa") { confirmImport = true }.disabled(content.isEmpty)
                if !message.isEmpty { Text(message).font(.footnote) }
            }
        }
        .navigationTitle("Trasferisci profilo")
        .confirmationDialog("Sostituire nome, preferiti e agente?", isPresented: $confirmImport) {
            Button("Importa") {
                guard content.utf8.count <= 150000,
                      let profile = try? JSONDecoder().decode(PortableProfile.self, from: Data(content.utf8)), profile.isValid
                else { message = "Profilo non valido."; return }
                homeName = profile.homeName.trimmingCharacters(in: .whitespacesAndNewlines)
                favorites = profile.favorites.joined(separator: "|")
                agent = profile.agent
                message = "Profilo importato."
            }
            Button("Annulla", role: .cancel) {}
        }
    }
}
