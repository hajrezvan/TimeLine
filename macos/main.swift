import Cocoa
import WebKit

typealias Object = [String: Any]
let fm = FileManager.default
let testing = CommandLine.arguments.contains("--self-test")
let root = testing ? fm.temporaryDirectory.appendingPathComponent(UUID().uuidString) :
    fm.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Hamdore")
let catalog = root.appendingPathComponent("research.json")
enum Failure: Error { case invalid, conflict }

func read(_ url: URL) throws -> Object {
    guard let obj = try JSONSerialization.jsonObject(with: Data(contentsOf: url)) as? Object else { throw Failure.invalid }
    return obj
}
func encode(_ obj: Any) throws -> Data {
    try JSONSerialization.data(withJSONObject: obj, options: [.fragmentsAllowed])
}
func loadProjects() throws -> Any {
    guard fm.fileExists(atPath: catalog.path) else { return NSNull() }
    var db = try read(catalog)
    guard let list = db["projects"] as? [Object] else { throw Failure.invalid }
    db["projects"] = list.map { item -> Object in
        guard let path = item["external"] as? String else { return item }
        if var full = try? read(URL(fileURLWithPath: path)), let id = item["projectId"] as? String,
           full["projectId"] as? String == id, full["people"] is [Object], full["records"] is [Object] {
            full["external"] = path
            return full
        }
        var missing = item
        missing["offline"] = true
        missing["people"] = [Object]()
        missing["records"] = [Object]()
        return missing
    }
    return db
}
func saveProjects(_ body: String) throws -> Object {
    var old = Object()
    if fm.fileExists(atPath: catalog.path) { old = try read(catalog) }
    let previous = old["projects"] as? [Object] ?? []
    let revision = old["revision"] as? Int ?? 0
    guard var db = try JSONSerialization.jsonObject(with: Data(body.utf8)) as? Object,
          var list = db["projects"] as? [Object], list.count >= previous.count,
          let index = db["edited"] as? Int, list.indices.contains(index) else { throw Failure.invalid }
    guard (db["revision"] as? Int ?? 0) == revision else { throw Failure.conflict }
    var response: Object = ["revision": revision+1]
    for i in list.indices {
        var item = list[i]
        if i < previous.count, let path = previous[i]["external"] as? String {
            list[i] = previous[i]
            if i != index || item["offline"] as? Bool == true { continue }
            let file = URL(fileURLWithPath: path)
            let current = try read(file)
            guard let id = current["projectId"] as? String, id == previous[i]["projectId"] as? String,
                  id == item["projectId"] as? String else { throw Failure.invalid }
            item.removeValue(forKey: "external")
            try encode(item).write(to: file, options: .atomic)
            list[i]["name"] = item["name"]
        } else if item["external"] != nil { throw Failure.invalid }
        else if let folder = item["newFolder"] as? String {
            guard i == index, i >= previous.count, folder.hasPrefix("/"), let name = item["name"] as? String else { throw Failure.invalid }
            let id = UUID().uuidString
            let stem = String(name.prefix(50)).replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: ":", with: "_")
            let file = URL(fileURLWithPath: folder).appendingPathComponent(stem+"-"+String(id.prefix(8))+".hamdore.json")
            item.removeValue(forKey: "newFolder")
            item["projectId"] = id
            try encode(item).write(to: file, options: .withoutOverwriting)
            list[i] = ["name": name, "projectId": id, "external": file.path]
            response["created"] = list[i]
        }
    }
    db["projects"] = list
    db["revision"] = revision+1
    db.removeValue(forKey: "edited")
    if !old.isEmpty { try encode(old).write(to: root.appendingPathComponent("research.previous.json"), options: .atomic) }
    try encode(db).write(to: catalog, options: .atomic)
    return response
}

final class Desktop: NSObject, NSApplicationDelegate, WKScriptMessageHandlerWithReply, WKUIDelegate, WKNavigationDelegate {
    var window: NSWindow!
    var web: WKWebView!
    let page = Bundle.main.resourceURL!.appendingPathComponent("public/index.html")
    func applicationDidFinishLaunching(_ notification: Notification) {
        do { try fm.createDirectory(at: root, withIntermediateDirectories: true) }
        catch { NSAlert(error: error).runModal(); exit(1) }
        let menu = NSMenu()
        for (name, commands) in [("Hamdore",[("Quit Hamdore","terminate:","q")]),("Edit",[("Undo","undo:","z"),("Cut","cut:","x"),("Copy","copy:","c"),("Paste","paste:","v"),("Select All","selectAll:","a")]),("Window",[("Minimize","performMiniaturize:","m"),("Close","performClose:","w")])] {
            let item = menu.addItem(withTitle: name, action: nil, keyEquivalent: "")
            let sub = NSMenu(title: name)
            item.submenu = sub
            for (title,action,key) in commands { sub.addItem(withTitle: title, action: NSSelectorFromString(action), keyEquivalent: key) }
        }
        NSApp.mainMenu = menu
        let config = WKWebViewConfiguration()
        let controller = config.userContentController
        controller.addScriptMessageHandler(self, contentWorld: .page, name: "desktop")
        let bridge = try! String(contentsOf: Bundle.main.url(forResource: "bridge", withExtension: "js")!, encoding: .utf8)
        controller.addUserScript(WKUserScript(source: bridge, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let bounds = NSRect(x: 0, y: 0, width: 1200, height: 780)
        window = NSWindow(contentRect: bounds, styleMask: [.titled,.closable,.resizable,.miniaturizable], backing: .buffered, defer: false)
        window.title = "هم‌دوره"
        window.isReleasedWhenClosed = false
        web = WKWebView(frame: bounds, configuration: config)
        web.uiDelegate = self
        web.navigationDelegate = self
        window.contentView = web
        window.center()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        web.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        if testing {
            DispatchQueue.main.asyncAfter(deadline: .now()+30) { print("timeout"); exit(1) }
        }
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url?.standardizedFileURL == page.standardizedFileURL ? .allow : .cancel)
    }
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        completionHandler(panel.runModal() == .OK ? panel.urls : nil)
    }
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = NSAlert(); alert.messageText = message; alert.runModal(); completionHandler()
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = NSAlert(); alert.messageText = message
        alert.addButton(withTitle: "تأیید"); alert.addButton(withTitle: "انصراف")
        completionHandler(alert.runModal() == .alertFirstButtonReturn)
    }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, let args = message.body as? Object, let op = args["op"] as? String else { replyHandler(nil,"invalid"); return }
        do {
            var result: Any = NSNull()
            switch op {
            case "load": result = try loadProjects()
            case "save": result = try saveProjects(args["body"] as? String ?? "")
            case "folder":
                let panel = NSOpenPanel(); panel.canChooseDirectories = true; panel.canChooseFiles = false; panel.canCreateDirectories = true
                result = panel.runModal() == .OK ? (panel.url?.path ?? "") : ""
            case "export":
                let panel = NSSavePanel(); panel.nameFieldStringValue = args["name"] as? String ?? "Hamdore.json"
                if panel.runModal() == .OK, let url = panel.url, let content = args["body"] as? String {
                    try content.write(to: url, atomically: true, encoding: .utf8)
                }
            default: throw Failure.invalid
            }
            replyHandler(String(decoding: try encode(result), as: UTF8.self), nil)
        } catch Failure.conflict { replyHandler(nil,"conflict") }
        catch { replyHandler(nil,error.localizedDescription) }
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard testing else { return }
        let script = """
        for(let i=0;i<80&&!document.querySelector('.openProject');i++) await new Promise(r=>setTimeout(r,100));
        if(!document.querySelector('.openProject')) throw Error('home');
        const project={name:'آزمون',people:[{id:1,name:'نمونه',birth:1300}],records:[],newFolder:folder};
        const send=async data=>(await fetch('/data',{method:'POST',body:JSON.stringify(data)})).json();
        const result=await send({projects:[project],edited:0});
        if(!result.created) throw Error('create');
        const saved=await (await fetch('/data')).json();
        saved.projects[0].name='ویرایش'; saved.edited=0;
        await send(saved);
        const check=await (await fetch('/data')).json();
        return check.projects[0].name==='ویرایش' && check.projects[0].people[0].birth===1300 && check.revision===2;
        """
        webView.callAsyncJavaScript(script, arguments: ["folder":root.path], in: nil, in: .page) { result in
            print(result)
            if case .success(let value) = result, value as? Bool == true { exit(0) }
            exit(1)
        }
    }
}
let app = NSApplication.shared
let delegate = Desktop()
app.setActivationPolicy(.regular)
app.delegate = delegate
app.run()
