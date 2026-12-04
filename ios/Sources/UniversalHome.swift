import SwiftUI

struct AppRootView: View {
    @AppStorage("cdm.mode") private var mode = ""
    var body: some View {
        if mode == "web" {
            VStack(spacing: 0) {
                Button("Modalità universale") { mode = "native" }
                    .font(.caption)
                    .padding(8)
                HomeView()
            }
        } else if mode == "native" {
            UniversalHome { mode = "" }
        } else {
            VStack(spacing: 18) {
                Image("BrandMark")
                    .resizable().scaledToFit()
                    .frame(width: 108, height: 108)
                Text("Casa Di Mieri").font(.largeTitle.bold())
                Text("La tua casa, un unico posto.")
                    .foregroundStyle(.secondary)
                Button("Collega Home Assistant") { mode = "native" }
                    .buttonStyle(.borderedProminent)
                Button("Apri interfaccia personalizzata") { mode = "web" }
                    .buttonStyle(.bordered)
            }
            .padding(24)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
    }
}

struct UniversalHome: View {
    @AppStorage("cdm.haServer") private var server = ""
    @AppStorage("cdm.homeName") private var homeName = "La mia casa"
    @AppStorage("cdm.agent") private var agent = ""
    @AppStorage("cdm.favorites") private var favorites = ""
    @State private var entities: [HAEntity] = []
    @State private var search = ""
    @State private var onlyFavorites = false
    @State private var selectedDomain = ""
    @State private var busy = false
    @State private var problem: String?
    @State private var connect = false
    @State private var pending: HAEntity?
    @State private var askText = ""
    @State private var answer = ""
    @State private var asking = false
    @State private var conversationID: String?
    @State private var disconnect = false
    let goBack: () -> Void

    private var client: HAClient? {
        guard let url = HAClient.normalized(server),
              let token = HAKeychain.read(url.absoluteString) else { return nil }
        return HAClient(server: url, token: token)
    }
    private var stars: Set<String> { Set(favorites.split(separator: "|").map(String.init)) }
    private var shown: [HAEntity] {
        entities.filter {
            (!onlyFavorites || stars.contains($0.id))
            && (selectedDomain.isEmpty || selectedDomain == $0.domain)
            && (search.isEmpty || $0.name.localizedCaseInsensitiveContains(search)
                || $0.id.localizedCaseInsensitiveContains(search))
        }.sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
    }
    private var domains: [String] {
        Array(Set(entities.map(\.domain))).sorted()
    }

    var body: some View {
        Group {
            if client == nil {
                VStack(spacing: 16) {
                    Image(systemName: "house").font(.system(size: 44))
                    Text("Collega la tua casa").font(.title2.bold())
                    Text("Funziona con un'installazione Home Assistant raggiungibile via HTTPS.")
                        .multilineTextAlignment(.center).foregroundStyle(.secondary)
                    Button("Configura Home Assistant") { connect = true }.buttonStyle(.borderedProminent)
                    Button("Altre modalità", action: goBack)
                }.padding(24)
            } else {
                TabView {
                    NavigationStack {
                        List {
                            if let problem { Text(problem).foregroundStyle(.orange) }
                            if busy { ProgressView("Aggiornamento…") }
                            Section {
                                Toggle("Solo preferiti", isOn: $onlyFavorites)
                                Picker("Categoria", selection: $selectedDomain) {
                                    Text("Tutte").tag("")
                                    ForEach(domains, id: \.self) { Text(label($0)).tag($0) }
                                }
                            }
                            if shown.isEmpty && !busy {
                                Text("Nessuna entità disponibile").foregroundStyle(.secondary)
                            }
                            ForEach(shown) { entity in
                                HStack {
                                    Image(systemName: symbol(entity.domain))
                                        .foregroundStyle(.tint)
                                        .frame(width: 26)
                                    VStack(alignment: .leading, spacing: 4) {
                                        Text(entity.name)
                                        Text(entity.state + (entity.attributes.unit_of_measurement.map { " " + $0 } ?? ""))
                                            .font(.caption).foregroundStyle(.secondary)
                                    }
                                    Spacer()
                                    if ["light", "switch"].contains(entity.domain),
                                       ["on", "off"].contains(entity.state) {
                                        Button { pending = entity } label: {
                                            Image(systemName: entity.state == "on" ? "power.circle.fill" : "power.circle")
                                        }
                                        .buttonStyle(.borderless)
                                        .disabled(busy)
                                        .accessibilityLabel(entity.state == "on" ? "Spegni" : "Accendi")
                                    }
                                    Button { toggleStar(entity.id) } label: {
                                        Image(systemName: stars.contains(entity.id) ? "star.fill" : "star")
                                    }
                                    .buttonStyle(.borderless)
                                    .accessibilityLabel("Preferito")
                                }
                            }
                        }
                        .navigationTitle(homeName)
                        .searchable(text: $search)
                        .refreshable { await refresh() }
                        .toolbar {
                            Button { Task { await refresh() } } label: { Image(systemName: "arrow.clockwise") }
                                .disabled(busy)
                        }
                    }.tabItem { Label("Casa", systemImage: "house") }

                    NavigationStack {
                        Form {
                            Section("Assistente Home Assistant") {
                                Picker("Agente", selection: $agent) {
                                    Text("Predefinito").tag("")
                                    if !agent.isEmpty && !entities.contains(where: { $0.domain == "conversation" && $0.id == agent }) {
                                        Text(agent).tag(agent)
                                    }
                                    ForEach(entities.filter { $0.domain == "conversation" }) { item in
                                        Text(item.name).tag(item.id)
                                    }
                                }
                                .onChange(of: agent) { _, _ in conversationID = nil; answer = "" }
                                .disabled(asking)
                                TextField("Scrivi una domanda", text: $askText, axis: .vertical)
                                Button("Invia") { Task { await ask() } }
                                    .disabled(asking || askText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                                if asking { ProgressView() }
                            }
                            if !answer.isEmpty { Section("Risposta") { Text(answer).textSelection(.enabled) } }
                            Button("Nuova conversazione") { conversationID = nil; answer = "" }
                                .disabled(asking)
                        }.navigationTitle("Assist")
                    }.tabItem { Label("Assist", systemImage: "bubble.left.and.bubble.right") }

                    NavigationStack {
                        Form {
                            Section("Personalizzazione") {
                                TextField("Nome della casa", text: $homeName)
                                NavigationLink("Trasferisci profilo") { ProfileTransferView() }
                                Text(server).font(.footnote).textSelection(.enabled)
                            }
                            Button("Scollega installazione", role: .destructive) { disconnect = true }
                                .disabled(busy || asking)
                            Button("Altre modalità", action: goBack)
                                .disabled(busy || asking)
                        }.navigationTitle("Impostazioni")
                    }.tabItem { Label("Impostazioni", systemImage: "gearshape") }
                }
                .task { await refresh() }
            }
        }
        .sheet(isPresented: $connect) {
            HAConnectView { url, token, name, discovered in
                if !server.isEmpty && server != url.absoluteString {
                    _ = HAKeychain.delete(server)
                }
                server = url.absoluteString
                homeName = name.isEmpty ? "La mia casa" : name
                entities = discovered
                favorites = ""
                agent = ""
                conversationID = nil
                answer = ""
                problem = nil
                connect = false
            }
        }
        .alert("Scollegare Home Assistant?", isPresented: $disconnect) {
            Button("Scollega", role: .destructive) {
                guard HAKeychain.delete(server) else {
                    problem = "Impossibile rimuovere le credenziali dal portachiavi."
                    return
                }
                server = ""; favorites = ""; agent = ""; entities = []; conversationID = nil; answer = ""
                selectedDomain = ""; search = ""; onlyFavorites = false
            }
            Button("Annulla", role: .cancel) {}
        } message: { Text("Il token viene eliminato dal dispositivo. Puoi revocarlo anche dal tuo profilo Home Assistant.") }
        .confirmationDialog("Conferma comando", isPresented: Binding(get: { pending != nil }, set: { if !$0 { pending = nil } }), titleVisibility: .visible, presenting: pending) { entity in
            Button((entity.state == "on" ? "Spegni " : "Accendi ") + entity.name) {
                pending = nil
                Task { await power(entity) }
            }
            Button("Annulla", role: .cancel) { pending = nil }
        } message: { entity in Text(entity.name) }
    }

    private func toggleStar(_ id: String) {
        var list = stars
        if list.contains(id) { list.remove(id) } else if list.count < 500 { list.insert(id) }
        favorites = list.sorted().joined(separator: "|")
    }

    @MainActor private func refresh() async {
        guard !busy, let client else { return }
        busy = true; defer { busy = false }
        do { entities = try await client.entities(); problem = nil }
        catch is CancellationError {}
        catch { problem = error.localizedDescription }
    }

    @MainActor private func power(_ entity: HAEntity) async {
        guard !busy, let client else { return }
        busy = true; defer { busy = false }
        do {
            try await client.setPower(entity, on: entity.state != "on")
            entities = try await client.entities()
            problem = nil
        } catch { problem = error.localizedDescription }
    }

    @MainActor private func ask() async {
        guard !asking, let client else { return }
        let text = askText.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return }
        asking = true; defer { asking = false }
        do {
            let result = try await client.ask(text, agent: agent, conversation: conversationID)
            conversationID = result.conversation_id
            answer = result.response.speech?.plain?.speech ?? "Nessuna risposta testuale."
            askText = ""
        } catch { answer = error.localizedDescription }
    }

    private func label(_ domain: String) -> String {
        ["light":"Luci", "switch":"Interruttori", "sensor":"Sensori", "binary_sensor":"Sensori binari",
         "climate":"Climatizzazione", "camera":"Telecamere", "cover":"Tapparelle e cancelli",
         "alarm_control_panel":"Allarme", "conversation":"Assistenti", "media_player":"Multimedia",
         "person":"Presenza", "vacuum":"Robot"][domain] ?? domain
    }
    private func symbol(_ domain: String) -> String {
        ["light":"lightbulb", "switch":"switch.2", "sensor":"gauge", "binary_sensor":"sensor",
         "climate":"thermometer", "camera":"video", "cover":"door.left.hand.closed",
         "alarm_control_panel":"shield", "conversation":"bubble.left", "media_player":"tv",
         "person":"person", "vacuum":"circle.dotted"][domain] ?? "circle"
    }
}

private struct HAConnectView: View {
    @Environment(\.dismiss) private var dismiss
    @State private var address = ""
    @State private var token = ""
    @State private var name = ""
    @State private var busy = false
    @State private var errorText: String?
    let save: (URL, String, String, [HAEntity]) -> Void

    var body: some View {
        NavigationStack {
            Form {
                Section("La tua installazione") {
                    TextField("Nome della casa", text: $name)
                    TextField("https://homeassistant.example", text: $address)
                        .keyboardType(.URL).textInputAutocapitalization(.never).autocorrectionDisabled()
                    SecureField("Token di accesso", text: $token)
                        .textInputAutocapitalization(.never).autocorrectionDisabled()
                }
                Section("Accesso per la versione di prova") {
                    Text("In Home Assistant apri il tuo profilo, sezione Sicurezza, e crea un token di accesso a lunga durata. Usa un token dedicato per questa app. Viene conservato nel portachiavi iOS, non nel repository.")
                        .font(.footnote)
                    Text("Usa solo HTTPS con certificato valido. La connessione HTTP locale non è ancora supportata.")
                        .font(.footnote).foregroundStyle(.secondary)
                }
                if let errorText { Text(errorText).foregroundStyle(.orange) }
                Button("Verifica e collega") { Task { await connect() } }
                    .disabled(busy || HAClient.normalized(address) == nil || token.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                if busy { ProgressView() }
            }
            .navigationTitle("Connessione")
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Annulla") { dismiss() }.disabled(busy) } }
            .interactiveDismissDisabled(busy)
        }
    }

    @MainActor private func connect() async {
        guard !busy, let url = HAClient.normalized(address) else { return }
        busy = true; defer { busy = false }
        let secret = token.trimmingCharacters(in: .whitespacesAndNewlines)
        do {
            let discovered = try await HAClient(server: url, token: secret).entities()
            try HAKeychain.save(secret, server: url.absoluteString)
            token = ""
            save(url, secret, name.trimmingCharacters(in: .whitespacesAndNewlines), discovered)
        } catch { errorText = error.localizedDescription }
    }
}
