import SwiftUI

let brandBackground = Color(red: 6/255, green: 21/255, blue: 47/255)
let brandGold = Color(red: 231/255, green: 199/255, blue: 134/255)

@main
struct CasaDiMieriApp: App {
    @StateObject private var lock = AppLock()
    @Environment(\.scenePhase) private var phase

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(lock)
                .preferredColorScheme(.dark)
        }
        .onChange(of: phase) { _, newPhase in
            switch newPhase {
            case .background: lock.didEnterBackground()
            case .active: lock.didBecomeActive()
            default: break
            }
        }
    }
}

struct RootView: View {
    @EnvironmentObject var lock: AppLock
    @State private var pageURL: URL? = AppSettings.pageURL
    @State private var showSettings = AppSettings.pageURL == nil
    @State private var loadError: String?

    var body: some View {
        ZStack {
            brandBackground.ignoresSafeArea()

            if let url = pageURL {
                WebView(url: url,
                        onOpenSettings: { showSettings = true },
                        onLoadError: { loadError = $0 })
                    .ignoresSafeArea()
            }

            if let err = loadError {
                VStack(spacing: 12) {
                    Image(systemName: "wifi.exclamationmark").font(.largeTitle).foregroundStyle(brandGold)
                    Text("Home Assistant non raggiungibile").font(.headline)
                    Text(err).font(.footnote).foregroundStyle(.secondary).multilineTextAlignment(.center)
                    HStack {
                        Button("Riprova") {
                            loadError = nil
                            let u = pageURL
                            pageURL = nil
                            DispatchQueue.main.async { pageURL = u }
                        }
                        Button("Impostazioni") { showSettings = true }
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(brandGold.opacity(0.35))
                }
                .padding(24)
                .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 20))
                .padding()
            }

            if lock.locked {
                LockView()
            }
        }
        .sheet(isPresented: $showSettings) {
            SettingsView { pageURL = AppSettings.pageURL; loadError = nil }
                .interactiveDismissDisabled(AppSettings.pageURL == nil)
        }
    }
}

struct LockView: View {
    @EnvironmentObject var lock: AppLock

    var body: some View {
        ZStack {
            brandBackground.ignoresSafeArea()
            VStack(spacing: 18) {
                Image(systemName: "house.lodge.fill").font(.system(size: 54)).foregroundStyle(brandGold)
                Text("Casa Di Mieri").font(.system(size: 34, weight: .semibold)).foregroundStyle(Color(red: 1, green: 0.96, blue: 0.86))
                Button {
                    lock.unlock()
                } label: {
                    Label("Sblocca", systemImage: "faceid").padding(.horizontal, 12)
                }
                .buttonStyle(.borderedProminent)
                .tint(brandGold.opacity(0.35))
                if let m = lock.message {
                    Text(m).font(.footnote).foregroundStyle(.secondary)
                }
            }
        }
        .onAppear { lock.unlock() }
        .onTapGesture { lock.unlock() }
    }
}

struct SettingsView: View {
    var onSave: () -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var address = AppSettings.haOrigin ?? ""
    @State private var page = AppSettings.pagePath
    @State private var agent = AppSettings.agentId
    @State private var faceID = AppSettings.faceIDEnabled
    @State private var error: String?
    @State private var testResult: String?
    @State private var testing = false

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("https://casa.esempio.it", text: $address)
                        .keyboardType(.URL)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                } header: {
                    Text("Indirizzo di Home Assistant")
                } footer: {
                    Text("Usa l'indirizzo https che usi fuori casa. Il login di Home Assistant richiede https.")
                }

                Section("Sicurezza") {
                    Toggle("Sblocco con Face ID", isOn: $faceID)
                }

                Section {
                    TextField("Pagina", text: $page)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    TextField("Agente conversazione", text: $agent)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    Button(testing ? "Prova in corso…" : "Prova Siri: \"Che ore sono?\"") {
                        Task { await testAgent() }
                    }
                    .disabled(testing)
                    if let t = testResult { Text(t).font(.footnote) }
                } header: {
                    Text("Avanzate")
                } footer: {
                    Text("Per riaprire queste impostazioni: tieni premuto con due dita sulla schermata dell'app.")
                }

                if let e = error {
                    Text(e).foregroundStyle(.red)
                }

                Section {
                    Button("Esci da Home Assistant nell'app", role: .destructive) {
                        SessionStore.clear()
                        testResult = "Sessione nativa cancellata. Si ricrea al prossimo accesso nella pagina."
                    }
                }
            }
            .navigationTitle("Impostazioni")
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Salva") { save() }
                }
                if AppSettings.pageURL != nil {
                    ToolbarItem(placement: .cancellationAction) {
                        Button("Chiudi") { dismiss() }
                    }
                }
            }
        }
    }

    private func save() {
        guard let origin = AppSettings.normalizeOrigin(address) else {
            error = "Indirizzo non valido."
            return
        }
        AppSettings.haOrigin = origin
        let p = page.trimmingCharacters(in: .whitespaces)
        AppSettings.pagePath = p.isEmpty ? AppSettings.defaultPage : (p.hasPrefix("/") ? p : "/" + p)
        let a = agent.trimmingCharacters(in: .whitespaces)
        AppSettings.agentId = a.isEmpty ? AppSettings.defaultAgent : a
        AppSettings.faceIDEnabled = faceID
        onSave()
        dismiss()
    }

    private func testAgent() async {
        testing = true
        defer { testing = false }
        do {
            testResult = try await HAClient.shared.ask("Che ore sono?")
        } catch let e as HAError {
            testResult = String(localized: e.localizedStringResource)
        } catch {
            testResult = error.localizedDescription
        }
    }
}
