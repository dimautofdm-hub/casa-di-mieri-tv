import Foundation
import SwiftUI
import UIKit
import WebKit

/// One persistent web view per app window. No credentials in the native source.
/// Web authentication and session management remain in the existing mobile app.
@MainActor
final class CasaBrowser: NSObject, ObservableObject, WKNavigationDelegate, WKUIDelegate {
    @Published private(set) var loading = false
    @Published private(set) var failure: String?
    private var entry: URL?
    private var currentNavigation: WKNavigation?

    lazy var webView: WKWebView = {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = .all
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = self
        view.uiDelegate = self
        view.allowsBackForwardNavigationGestures = true
        view.isOpaque = false
        view.backgroundColor = UIColor(red: 6/255, green: 21/255, blue: 47/255, alpha: 1)
        return view
    }()

    static func validURL(_ raw: String) -> URL? {
        let value = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let c = URLComponents(string: value),
              c.scheme?.lowercased() == "https",
              let host = c.host, !host.isEmpty,
              c.user == nil, c.password == nil, c.query == nil, c.fragment == nil
        else { return nil }
        return c.url
    }

    func open(_ url: URL) {
        guard url != entry else { return }
        entry = url
        loadEntry()
    }

    func retry() { loadEntry() }

    private func loadEntry() {
        guard let entry else { return }
        failure = nil
        loading = true
        webView.stopLoading()
        currentNavigation = webView.load(URLRequest(url: entry, timeoutInterval: 30))
    }

    private func sameOrigin(_ url: URL) -> Bool {
        guard let entry else { return false }
        return url.scheme?.lowercased() == "https"
            && url.host?.lowercased() == entry.host?.lowercased()
            && (url.port ?? 443) == (entry.port ?? 443)
            && url.user == nil && url.password == nil
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else {
            decisionHandler(.cancel)
            return
        }
        // Keep top-level navigation and authentication on the configured HTTPS origin.
        // User-initiated external HTTPS links open outside the authenticated web view.
        if action.targetFrame?.isMainFrame == false {
            decisionHandler(url.scheme == "https" || url.scheme == "about" || url.scheme == "blob" ? .allow : .cancel)
        } else if sameOrigin(url) {
            if action.targetFrame == nil {
                decisionHandler(.cancel)
                webView.load(action.request)
            } else {
                decisionHandler(.allow)
            }
        } else {
            decisionHandler(.cancel)
            if action.navigationType == .linkActivated, url.scheme == "https",
               url.user == nil, url.password == nil {
                UIApplication.shared.open(url)
            }
        }
    }

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        currentNavigation = navigation
        failure = nil
        loading = true
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard navigation === currentNavigation else { return }
        loading = false
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        report(navigation, error)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        report(navigation, error)
    }

    private func report(_ navigation: WKNavigation?, _ error: Error) {
        guard navigation === currentNavigation else { return }
        let ns = error as NSError
        if ns.domain == NSURLErrorDomain && ns.code == NSURLErrorCancelled { return }
        loading = false
        // Never display a URL containing authentication data in an error.
        failure = "Controlla la rete e l'indirizzo HTTPS configurato."
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        loading = false
        failure = "La sessione web è stata interrotta. Premi Riprova."
    }

    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                 initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType,
                 decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        guard let entry, frame.isMainFrame,
              origin.protocol.lowercased() == "https",
              origin.host.lowercased() == entry.host?.lowercased(),
              (origin.port == 0 ? 443 : origin.port) == (entry.port ?? 443)
        else {
            decisionHandler(.deny)
            return
        }
        // Ask the user; never silently grant microphone/camera permission.
        decisionHandler(.prompt)
    }

    // Without this delegate method WKWebView answers every JavaScript confirm()
    // with "cancel", so the commands of the web interface are silently dropped.
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo,
                 completionHandler: @escaping (Bool) -> Void) {
        var presenter = webView.window?.rootViewController
        while let next = presenter?.presentedViewController { presenter = next }
        guard frame.isMainFrame, let presenter, !presenter.isBeingDismissed else {
            completionHandler(false)
            return
        }
        let alert = UIAlertController(title: "Casa Di Mieri", message: message,
                                      preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Annulla", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "Conferma", style: .default) { _ in completionHandler(true) })
        presenter.present(alert, animated: true)
    }
}

struct BrowserView: UIViewRepresentable {
    let browser: CasaBrowser

    func makeUIView(context: Context) -> WKWebView { browser.webView }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
