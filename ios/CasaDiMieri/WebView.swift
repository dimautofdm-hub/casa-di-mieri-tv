import SwiftUI
import WebKit

/// Contenitore della web app Casa Di Mieri.
struct WebView: UIViewRepresentable {
    let url: URL
    var onOpenSettings: () -> Void
    var onLoadError: (String?) -> Void

    func makeCoordinator() -> Coordinator { Coordinator(self) }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []

        // Copia la sessione di Home Assistant dalla web app al Portachiavi,
        // così Siri e i widget possono usarla.
        let script = """
        (function(){
          var last = null;
          function sync(){
            try {
              var v = localStorage.getItem('cdm_mobile_session_320') || sessionStorage.getItem('cdm_mobile_session_320') || '';
              if (v !== last) { last = v; window.webkit.messageHandlers.cdmSession.postMessage(v); }
            } catch(e) {}
          }
          sync();
          setInterval(sync, 3000);
          document.addEventListener('visibilitychange', sync);
        })();
        """
        config.userContentController.addUserScript(
            WKUserScript(source: script, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        config.userContentController.add(WeakHandler(context.coordinator), name: "cdmSession")

        let web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = context.coordinator
        web.uiDelegate = context.coordinator
        web.allowsBackForwardNavigationGestures = true
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 6/255, green: 21/255, blue: 47/255, alpha: 1)
        web.scrollView.backgroundColor = web.backgroundColor
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.customUserAgent = nil

        let refresh = UIRefreshControl()
        refresh.addTarget(context.coordinator, action: #selector(Coordinator.reload(_:)), for: .valueChanged)
        web.scrollView.refreshControl = refresh

        // Tieni premuto con due dita per aprire le impostazioni dell'app.
        let press = UILongPressGestureRecognizer(target: context.coordinator, action: #selector(Coordinator.longPress(_:)))
        press.numberOfTouchesRequired = 2
        press.minimumPressDuration = 1.0
        press.delegate = context.coordinator
        web.addGestureRecognizer(press)

        context.coordinator.webView = web
        web.load(URLRequest(url: url))
        return web
    }

    func updateUIView(_ web: WKWebView, context: Context) {
        context.coordinator.parent = self
        if context.coordinator.loadedURL != url {
            context.coordinator.loadedURL = url
            web.load(URLRequest(url: url))
        }
    }

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, UIGestureRecognizerDelegate {
        var parent: WebView
        weak var webView: WKWebView?
        var loadedURL: URL?

        init(_ parent: WebView) {
            self.parent = parent
            self.loadedURL = parent.url
        }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.name == "cdmSession", let raw = message.body as? String else { return }
            SessionStore.ingest(rawJSON: raw)
        }

        @objc func reload(_ sender: UIRefreshControl) {
            webView?.reload()
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { sender.endRefreshing() }
        }

        @objc func longPress(_ g: UILongPressGestureRecognizer) {
            if g.state == .began { parent.onOpenSettings() }
        }

        func gestureRecognizer(_ g: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool { true }

        // Link esterni (fuori da Home Assistant) si aprono in Safari.
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let target = action.request.url else { return decisionHandler(.allow) }
            let scheme = target.scheme?.lowercased() ?? ""
            if scheme != "http" && scheme != "https" && scheme != "about" && scheme != "blob" && scheme != "data" {
                UIApplication.shared.open(target)
                return decisionHandler(.cancel)
            }
            if action.navigationType == .linkActivated,
               let home = AppSettings.haOrigin, let host = URL(string: home)?.host,
               target.host != host {
                UIApplication.shared.open(target)
                return decisionHandler(.cancel)
            }
            decisionHandler(.allow)
        }

        // Finestre aperte con target=_blank: caricale nella stessa vista.
        func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if action.targetFrame == nil { webView.load(action.request) }
            return nil
        }

        func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
            decisionHandler(.grant)
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            parent.onLoadError(nil)
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            let ns = error as NSError
            if ns.code == NSURLErrorCancelled { return }
            parent.onLoadError(error.localizedDescription)
        }

        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            webView.reload()
        }

        // alert(), confirm() e prompt() della web app.
        func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
            present(UIAlertController(title: nil, message: message, preferredStyle: .alert), actions: [("OK", { completionHandler() })])
        }

        func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
            present(UIAlertController(title: nil, message: message, preferredStyle: .alert),
                    actions: [("Annulla", { completionHandler(false) }), ("OK", { completionHandler(true) })])
        }

        private func present(_ alert: UIAlertController, actions: [(String, () -> Void)]) {
            for (title, run) in actions {
                alert.addAction(UIAlertAction(title: title, style: title == "Annulla" ? .cancel : .default) { _ in run() })
            }
            guard let root = UIApplication.shared.connectedScenes
                .compactMap({ ($0 as? UIWindowScene)?.keyWindow?.rootViewController }).first else {
                actions.last?.1()
                return
            }
            var top = root
            while let next = top.presentedViewController { top = next }
            top.present(alert, animated: true)
        }
    }
}

/// Evita il ciclo di riferimenti tra WKUserContentController e il coordinator.
private final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        target?.userContentController(c, didReceive: m)
    }
}
