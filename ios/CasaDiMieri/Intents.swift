import AppIntents

/// "Ehi Siri, chiedi a Casa Di Mieri" → Siri chiede la domanda e legge la risposta dell'agente.
struct ChiediACasaIntent: AppIntent {
    static var title: LocalizedStringResource = "Chiedi a Casa Di Mieri"
    static var description = IntentDescription("Fa una domanda all'assistente di Casa Di Mieri in Home Assistant.")
    static var openAppWhenRun: Bool = false

    @Parameter(title: "Domanda", requestValueDialog: "Cosa vuoi chiedere?")
    var domanda: String

    static var parameterSummary: some ParameterSummary {
        Summary("Chiedi a Casa Di Mieri: \(\.$domanda)")
    }

    func perform() async throws -> some IntentResult & ReturnsValue<String> & ProvidesDialog {
        let answer = try await HAClient.shared.ask(domanda)
        return .result(value: answer, dialog: IntentDialog(stringLiteral: answer))
    }
}

struct CasaShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: ChiediACasaIntent(),
            phrases: [
                "Chiedi a \(.applicationName)",
                "Domanda a \(.applicationName)",
                "Parla con \(.applicationName)"
            ],
            shortTitle: "Chiedi alla casa",
            systemImageName: "house.fill"
        )
    }
}
