import AVFoundation
import Speech
import Foundation
setvbuf(stdout, nil, _IONBF, 0)
@available(macOS 26.0, *)
func go() async {
  print("OS", ProcessInfo.processInfo.operatingSystemVersionString)
  print("SpeechTranscriber.isAvailable", SpeechTranscriber.isAvailable)
  print("ST diller", await SpeechTranscriber.supportedLocales.map { $0.identifier }.sorted())
  print("DT diller", await DictationTranscriber.supportedLocales.map { $0.identifier }.sorted())
  for id in ["tr-TR", "en-US", "de-DE", "es-ES", "fr-FR"] {
    let l = Locale(identifier: id)
    print(id, "ST", await SpeechTranscriber.supportedLocale(equivalentTo: l)?.identifier ?? "-", "DT", await DictationTranscriber.supportedLocale(equivalentTo: l)?.identifier ?? "-", "eski cihaz içi", SFSpeechRecognizer(locale: l)?.supportsOnDeviceRecognition ?? false)
  }
  for (id, path) in [("tr-TR", "tr.m4a"), ("en-US", "en.m4a")] {
    for mode in ["dosya", "donustur"] {
      do {
        guard let l = await DictationTranscriber.supportedLocale(equivalentTo: Locale(identifier: id)) else { print(id, "DT yok"); continue }
        let t = DictationTranscriber(locale: l, contentHints: [], transcriptionOptions: [.punctuation], reportingOptions: [], attributeOptions: [.audioTimeRange])
        print(id, mode, "durum", await AssetInventory.status(forModules: [t]))
        if let r = try await AssetInventory.assetInstallationRequest(supporting: [t]) { print("indiriliyor"); try await r.downloadAndInstall(); print("indi") }
        var file = try AVAudioFile(forReading: URL(fileURLWithPath: path))
        let best = await SpeechAnalyzer.bestAvailableAudioFormat(compatibleWith: [t])
        print("dosya biçimi", file.processingFormat, "uygun", best as Any)
        if mode == "donustur", let best {
          let out = URL(fileURLWithPath: "tmp-\(id).caf"); try? FileManager.default.removeItem(at: out)
          do {
            let w = try AVAudioFile(forWriting: out, settings: best.settings, commonFormat: best.commonFormat, interleaved: best.isInterleaved)
            let c = AVAudioConverter(from: file.processingFormat, to: best)!
            var end = false
            while true {
              let o = AVAudioPCMBuffer(pcmFormat: best, frameCapacity: 16000)!
              var e: NSError?
              let s = c.convert(to: o, error: &e) { _, st in
                let b = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: 8192)!
                if end || (try? file.read(into: b)) == nil || b.frameLength == 0 { end = true; st.pointee = .endOfStream; return nil }
                st.pointee = .haveData; return b
              }
              if let e { throw e }
              if o.frameLength > 0 { try w.write(from: o) }
              if s == .endOfStream { break }
            }
          }
          file = try AVAudioFile(forReading: out, commonFormat: best.commonFormat, interleaved: best.isInterleaved)
        }
        let reader = Task { var s = ""; for try await r in t.results { s += String(r.text.characters) }; return s }
        let a = SpeechAnalyzer(modules: [t])
        if let last = try await a.analyzeSequence(from: file) { try await a.finalizeAndFinish(through: last) } else { await a.cancelAndFinishNow() }
        print("SONUÇ", id, mode, try await reader.value)
      } catch { print("HATA", id, mode, String(reflecting: error)) }
    }
  }
}
if #available(macOS 26.0, *) { await go() } else { print("macOS eski") }
