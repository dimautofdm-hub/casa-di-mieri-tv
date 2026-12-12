import Foundation
import LocalAuthentication

/// Blocco con Face ID all'apertura e dopo un po' che l'app è in background.
@MainActor
final class AppLock: ObservableObject {
    @Published var locked: Bool
    @Published var message: String?
    private var backgroundSince: Date?
    private var evaluating = false

    /// Dopo quanti secondi in background serve di nuovo Face ID.
    let graceSeconds: TimeInterval = 60

    init() {
        locked = AppSettings.faceIDEnabled
    }

    func didEnterBackground() {
        backgroundSince = Date()
    }

    func didBecomeActive() {
        guard AppSettings.faceIDEnabled else { locked = false; return }
        if let since = backgroundSince, Date().timeIntervalSince(since) > graceSeconds {
            locked = true
        }
        backgroundSince = nil
        if locked { unlock() }
    }

    func unlock() {
        guard locked, !evaluating else { return }
        let context = LAContext()
        context.localizedCancelTitle = "Annulla"
        var err: NSError?
        guard context.canEvaluatePolicy(.deviceOwnerAuthentication, error: &err) else {
            // Nessun codice o Face ID impostato sul telefono: non bloccare.
            locked = false
            return
        }
        evaluating = true
        context.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: "Sblocca Casa Di Mieri") { ok, error in
            Task { @MainActor in
                self.evaluating = false
                if ok {
                    self.locked = false
                    self.message = nil
                } else {
                    self.message = "Sblocco non riuscito. Tocca per riprovare."
                }
            }
        }
    }
}
