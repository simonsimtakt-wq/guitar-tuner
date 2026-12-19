package de.dsolutions.musikwerkzeug;

import android.media.AudioDeviceCallback;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.media.midi.*;
import android.os.Handler;
import android.os.Looper;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.util.*;

@CapacitorPlugin(name = "MusicMidi")
public class MusicMidiPlugin extends Plugin {
    private final Handler main = new Handler(Looper.getMainLooper());
    private MidiManager manager;
    private AudioManager audio;
    private boolean listening;
    private final Map<Integer, Object> pending = new HashMap<>();
    private final Map<Integer, MidiDevice> devices = new HashMap<>();
    private final Map<String, MidiOutputPort> ports = new HashMap<>();
    private final Map<String, String> names = new HashMap<>();

    private final AudioDeviceCallback routes = new AudioDeviceCallback() {
        private boolean initial = true;
        public void onAudioDevicesAdded(AudioDeviceInfo[] infos) {
            if (!initial) changed(infos);
            initial = false;
        }
        public void onAudioDevicesRemoved(AudioDeviceInfo[] infos) { changed(infos); }
        private void changed(AudioDeviceInfo[] infos) {
            for (AudioDeviceInfo info : infos) if (info.isSink()) {
                JSObject event = new JSObject();
                event.put("route", true);
                notifyListeners("pause", event);
                return;
            }
        }
    };

    @Override public void load() {
        manager = getContext().getSystemService(MidiManager.class);
        audio = getContext().getSystemService(AudioManager.class);
        if (audio != null) audio.registerAudioDeviceCallback(routes, main);
    }

    private final MidiManager.DeviceCallback changes = new MidiManager.DeviceCallback() {
        public void onDeviceAdded(MidiDeviceInfo info) { open(info); }
        public void onDeviceRemoved(MidiDeviceInfo info) {
            int id = info.getId();
            pending.remove(id);
            for (String key : new ArrayList<>(ports.keySet())) {
                if (!key.startsWith(id + "/")) continue;
                try { ports.remove(key).close(); } catch (IOException ignored) {}
                names.remove(key);
            }
            MidiDevice device = devices.remove(id);
            if (device != null) try { device.close(); } catch (IOException ignored) {}
            notifyListeners("devices", list());
        }
    };

    private JSObject list() {
        JSArray items = new JSArray();
        for (String key : names.keySet()) {
            JSObject item = new JSObject();
            item.put("id", key);
            item.put("name", names.get(key));
            items.put(item);
        }
        JSObject data = new JSObject();
        data.put("devices", items);
        return data;
    }

    private void open(MidiDeviceInfo info) {
        int id = info.getId();
        if (!listening || info.getOutputPortCount() == 0 || info.getType() == MidiDeviceInfo.TYPE_BLUETOOTH
                || devices.containsKey(id) || pending.containsKey(id)) return;
        Object token = new Object();
        pending.put(id, token);
        try {
            manager.openDevice(info, device -> {
                if (pending.get(id) != token) {
                    if (device != null) try { device.close(); } catch (IOException ignored) {}
                    return;
                }
                pending.remove(id);
                if (device == null) return;
                devices.put(id, device);
                for (int i = 0; i < info.getOutputPortCount(); i++) {
                    MidiOutputPort port = device.openOutputPort(i);
                    if (port == null) continue;
                    String key = id + "/" + i;
                    ports.put(key, port);
                    names.put(key, info.getProperties().getString(MidiDeviceInfo.PROPERTY_NAME, "Keyboard"));
                    port.connect(new MidiReceiver() {
                        @Override public void onSend(byte[] bytes, int offset, int count, long timestamp) {
                            byte[] copy = Arrays.copyOfRange(bytes, offset, offset + count);
                            main.post(() -> {
                                if (ports.get(key) != port) return;
                                JSArray data = new JSArray();
                                for (byte b : copy) data.put(b & 255);
                                JSObject event = new JSObject();
                                event.put("id", key);
                                event.put("data", data);
                                // MidiReceiver timestamps use the System.nanoTime clock.
                                event.put("age", timestamp == 0 ? -1 : (System.nanoTime()-timestamp)/1e6);
                                notifyListeners("packet", event);
                            });
                        }
                    });
                }
                notifyListeners("devices", list());
            }, main);
        } catch (SecurityException unavailable) { pending.remove(id); }
    }

    @PluginMethod public void connect(PluginCall call) {
        main.post(() -> {
            if (manager == null) { call.reject("MIDI unavailable"); return; }
            if (!listening) {
                manager.registerDeviceCallback(changes, main);
                listening = true;
                for (MidiDeviceInfo info : manager.getDevices()) open(info);
            }
            call.resolve(list());
        });
    }

    private void close() {
        if (listening) manager.unregisterDeviceCallback(changes);
        listening = false;
        pending.clear();
        for (MidiOutputPort port : ports.values()) try { port.close(); } catch (IOException ignored) {}
        for (MidiDevice device : devices.values()) try { device.close(); } catch (IOException ignored) {}
        ports.clear(); devices.clear(); names.clear();
    }
    @PluginMethod public void disconnect(PluginCall call) {
        main.post(() -> { close(); call.resolve(); });
    }
    @Override protected void handleOnStop() { JSObject e = new JSObject(); e.put("background", true); notifyListeners("pause", e); }
    @Override protected void handleOnDestroy() {
        if (audio != null) audio.unregisterAudioDeviceCallback(routes);
        main.post(this::close);
    }
}
