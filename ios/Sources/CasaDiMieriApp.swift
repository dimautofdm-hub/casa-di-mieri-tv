import SwiftUI

@main
struct CasaDiMieriApp: App {
    var body: some Scene {
        WindowGroup {
            AppRootView()
                .preferredColorScheme(.dark)
        }
    }
}

struct HomeView: View {
    @AppStorage("cdm.entryURL") private var entryURL = ""
    @StateObject private var browser = CasaBrowser()
    @State private var showSettings = false

    private let navy = Color(red: 6/255, green: 21/255, blue: 47/255)

    var body: some View {
        VStack(spacing: 0) {
            if let url = CasaBrowser.validURL(entryURL) {
                HStack {
                    Text("Casa Di Mieri")
                        .font(.subheadline.weight(.semibold))
                        .accessibilityAddTraits(.isHeader)
                    Spacer()
                    Button { browser.retry() } label: {
                        Image(systemName: "arrow.clockwise")
                    }
                    .accessibilityLabel("Ricarica")
                    Button { showSettings = true } label: {
                        Image(systemName: "gearshape")
                    }
                    .accessibilityLabel("Impostazioni connessione")
                    .padding(.leading, 14)
                }
                .padding(.horizontal, 16)
                .frame(minHeight: 44)
                .background(navy)

                BrowserView(browser: browser)
                    .overlay {
                        if let failure = browser.failure {
                            VStack(spacing: 16) {
                                Image(systemName: "wifi.exclamationmark")
                                    .font(.system(size: 36))
                                Text("Casa non raggiungibile")
                                    .font(.title3.bold())
                                Text(failure)
                                    .font(.footnote)
                                    .multilineTextAlignment(.center)
                                Button("Riprova") { browser.retry() }
                                    .buttonStyle(.borderedProminent)
                                Button("Modifica collegamento") { showSettings = true }
                            }
                            .padding(24)
                            .frame(maxWidth: .infinity, maxHeight: .infinity)
                            .background(navy)
                        } else if browser.loading {
                            ProgressView()
                                .tint(.white)
                                .padding(12)
                                .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 12))
                                .frame(maxHeight: .infinity, alignment: .top)
                                .padding(.top, 8)
                                .allowsHitTesting(false)
                        }
                    }
                    .onAppear { browser.open(url) }
            } else {
                VStack(spacing: 20) {
                    Image("BrandMark")
                        .resizable()
                        .scaledToFit()
                        .frame(width: 110, height: 110)
                        .clipShape(RoundedRectangle(cornerRadius: 24))
                    Text("Casa Di Mieri")
                        .font(.largeTitle.weight(.semibold))
                    Text("Collega l'app alla tua installazione Home Assistant.")
                        .multilineTextAlignment(.center)
                        .foregroundStyle(.secondary)
                    Button("Configura collegamento") { showSettings = true }
                        .buttonStyle(.borderedProminent)
                }
                .padding(24)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
        }
        .background(navy.ignoresSafeArea())
        .sheet(isPresented: $showSettings) {
            ConnectionView(currentURL: entryURL) { newURL in
                entryURL = newURL.absoluteString
                browser.open(newURL)
                showSettings = false
            }
        }
    }
}

private struct ConnectionView: View {
    @Environment(\.dismiss) private var dismiss
    @State private var address: String
    let save: (URL) -> Void

    init(currentURL: String, save: @escaping (URL) -> Void) {
        _address = State(initialValue: currentURL)
        self.save = save
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("Collegamento Casa Di Mieri") {
                    TextField("https://…", text: $address)
                        .keyboardType(.URL)
                        .textContentType(.URL)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    Text("Usa l'indirizzo HTTPS completo della tua app Casa Di Mieri esistente, non quello della sola dashboard. Non inserire token o password nel link.")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
                Section {
                    Button("Connetti") {
                        if let url = CasaBrowser.validURL(address) {
                            save(url)
                        }
                    }
                    .disabled(CasaBrowser.validURL(address) == nil)
                }
            }
            .navigationTitle("Connessione")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Annulla") { dismiss() }
                }
            }
        }
    }
}
