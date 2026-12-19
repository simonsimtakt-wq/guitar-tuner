import UIKit
import CoreMIDI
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
        bridge?.registerPluginInstance(MusicMidiPlugin())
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

/// MIDI 1.0 bytes. Core MIDI timestamps are mach_absolute_time ticks.
/// Only elapsed milliseconds are passed to JavaScript, never wall time.
@objc(MusicMidiPlugin)
public final class MusicMidiPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "MusicMidiPlugin"
    public let jsName = "MusicMidi"
    public let pluginMethods: [CAPPluginMethod] = ["connect", "disconnect"].compactMap {
        CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise)
    }
    private var client = MIDIClientRef()
    private var port = MIDIPortRef()
    private var sources = Set<MIDIEndpointRef>()
    private var generation = 0

    public override func load() {
        let center = NotificationCenter.default
        for name in [AVAudioSession.interruptionNotification, AVAudioSession.routeChangeNotification,
                     UIApplication.didEnterBackgroundNotification] {
            center.addObserver(self, selector: #selector(audioEvent(_:)), name: name, object: nil)
        }
    }

    @objc private func audioEvent(_ notification: Notification) {
        let route = notification.name == AVAudioSession.routeChangeNotification
        if route {
            let code = notification.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt
            guard code == AVAudioSession.RouteChangeReason.oldDeviceUnavailable.rawValue ||
                  code == AVAudioSession.RouteChangeReason.newDeviceAvailable.rawValue else { return }
        } else if notification.name == AVAudioSession.interruptionNotification {
            guard notification.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt ==
                    AVAudioSession.InterruptionType.began.rawValue else { return }
        }
        let background = notification.name == UIApplication.didEnterBackgroundNotification
        DispatchQueue.main.async { self.notifyListeners("pause", data: ["route": route, "background": background]) }
    }

    @objc func connect(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.close()
            let session = self.generation
            let err = MIDIClientCreateWithBlock("Musikwerkzeug" as CFString, &self.client) { [weak self] event in
                let type = event.pointee.messageID
                guard type == .msgObjectAdded || type == .msgObjectRemoved || type == .msgSetupChanged else { return }
                DispatchQueue.main.async {
                    guard let self, self.port != 0, self.generation == session else { return }
                    self.notifyListeners("devices", data: self.refresh())
                }
            }
            guard err == noErr else { call.reject("Core MIDI unavailable"); return }
            var scale = mach_timebase_info_data_t()
            mach_timebase_info(&scale)
            let ms = Double(scale.numer) / Double(scale.denom) / 1_000_000
            let result = MIDIInputPortCreateWithBlock(self.client, "Keyboard" as CFString, &self.port) { [weak self] list, ref in
                guard let ref else { return }
                let source = MIDIEndpointRef(UInt(bitPattern: ref))
                let raw = UnsafeRawPointer(list)
                var packet = raw.advanced(by: MemoryLayout<MIDIPacketList>.offset(of: \.packet)!)
                    .assumingMemoryBound(to: MIDIPacket.self)
                for _ in 0..<list.pointee.numPackets {
                    let time = packet.pointee.timeStamp
                    let count = Int(packet.pointee.length)
                    let data = UnsafeRawPointer(packet).advanced(by: MemoryLayout<MIDIPacket>.offset(of: \.data)!)
                    let bytes = Array(UnsafeRawBufferPointer(start: data, count: count))
                    DispatchQueue.main.async {
                        guard let self, self.generation == session, self.sources.contains(source) else { return }
                        let now = mach_absolute_time()
                        let age = time > 0 && time <= now ? Double(now - time) * ms : -1
                        self.notifyListeners("packet", data: ["id": String(source), "data": bytes, "age": age])
                    }
                    packet = UnsafePointer(MIDIPacketNext(packet))
                }
            }
            guard result == noErr else { self.close(); call.reject("MIDI input unavailable"); return }
            call.resolve(self.refresh())
        }
    }

    private func refresh() -> JSObject {
        let available = Set((0..<MIDIGetNumberOfSources()).map { MIDIGetSource($0) }.filter { $0 != 0 })
        for source in sources.subtracting(available) {
            MIDIPortDisconnectSource(port, source)
            sources.remove(source)
        }
        for source in available.subtracting(sources) {
            if MIDIPortConnectSource(port, source, UnsafeMutableRawPointer(bitPattern: UInt(source))) == noErr {
                sources.insert(source)
            }
        }
        let devices: [JSObject] = sources.sorted().map { source in
            var name: Unmanaged<CFString>?
            MIDIObjectGetStringProperty(source, kMIDIPropertyDisplayName, &name)
            return ["id": String(source), "name": (name?.takeRetainedValue() as String?) ?? "Keyboard"]
        }
        return ["devices": devices]
    }

    @objc func disconnect(_ call: CAPPluginCall) {
        DispatchQueue.main.async { self.close(); call.resolve() }
    }

    private func close() {
        generation += 1
        if port != 0 { MIDIPortDispose(port); port = 0 }
        if client != 0 { MIDIClientDispose(client); client = 0 }
        sources.removeAll()
    }
    deinit { close() }
}
