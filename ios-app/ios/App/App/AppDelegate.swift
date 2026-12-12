import UIKit
import AVFoundation
import Capacitor

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Musikwerkzeug: metronome, reference tones and backing must sound even when the
        // ring/silent switch is on. The web app switches to play-and-record itself while
        // the microphone is open (navigator.audioSession).
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers])
        // Keep the screen on by default (the app's "Display bleibt an" setting can turn it off).
        application.isIdleTimerDisabled = true
        return true
    }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration",
                                          sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}

/// The app's web view. Registers the small native helpers the web app uses.
class MainViewController: CAPBridgeViewController {
    static var keepAwake = true

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(AwakePlugin())
    }
}

/// window.Capacitor.nativePromise('Awake', 'set', { on: true|false })
/// Native counterpart of the web app's wake lock (setting "Display bleibt an").
@objc(AwakePlugin)
public class AwakePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AwakePlugin"
    public let jsName = "Awake"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise)
    ]

    @objc func set(_ call: CAPPluginCall) {
        let on = call.getBool("on") ?? true
        DispatchQueue.main.async {
            MainViewController.keepAwake = on
            UIApplication.shared.isIdleTimerDisabled = on
            call.resolve()
        }
    }
}
