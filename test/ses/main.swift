// Uygulamadaki NewSpeech kodunun aynısı (scripts ile kopyalanır), Mac'te gerçek sesle çalıştırılır
import AVFoundation
import Foundation
import Speech

struct SozException: Error { let reason: String; init(_ r: String) { reason = r } }
struct Seg {
  var text: String
  var start: Double
  var end: Double
  var dict: [String: Any] { ["text": text, "start": start, "end": end] }
}

@available(macOS 26.0, *)
enum NewSpeech {
  /// supportedLocale(equivalentTo:) listede olmayan diller için de değer döndürebiliyor; asıl liste supportedLocales'tir.
  private static func match(_ loc: Locale, _ list: [Locale]) -> Locale? {
    let id = loc.identifier(.bcp47)
    return list.first { $0.identifier(.bcp47) == id }
      ?? list.first { $0.language.languageCode == loc.language.languageCode }
  }

  static func supports(_ loc: Locale) async -> Bool {
    if SpeechTranscriber.isAvailable, match(loc, await SpeechTranscriber.supportedLocales) != nil { return true }
    return match(loc, await DictationTranscriber.supportedLocales) != nil
  }

  static func run(_ url: URL, _ loc: Locale, progress: @escaping @Sendable (Double, String) -> Void) async throws -> [Seg] {
    let info = try AVAudioFile(forReading: url)
    let total = Double(info.length) / info.processingFormat.sampleRate
    var first: Error?
    if SpeechTranscriber.isAvailable, let l = match(loc, await SpeechTranscriber.supportedLocales) {
      do {
        let t = SpeechTranscriber(locale: l, transcriptionOptions: [], reportingOptions: [], attributeOptions: [.audioTimeRange])
        try await install([t], progress)
        let reader = Task {
          var out: [Seg] = []
          for try await r in t.results {
            out += split(r.text, r.range)
            progress((out.last?.end ?? 0) / max(total, 1), "text")
          }
          return out
        }
        let r = try await analyze(try AVAudioFile(forReading: url), [t], reader)
        if !r.isEmpty { return r }
      } catch {
        if Task.isCancelled { throw CancellationError() }
        first = error
      }
    }
    // Türkçe dahil çoğu dil: klavye diktesinin kullandığı motor
    guard let l = match(loc, await DictationTranscriber.supportedLocales) else { throw first ?? SozException("dil") }
    let t = DictationTranscriber(locale: l, contentHints: [], transcriptionOptions: [.punctuation], reportingOptions: [], attributeOptions: [.audioTimeRange])
    try await install([t], progress)
    let reader = Task {
      var out: [Seg] = []
      for try await r in t.results {
        out += split(r.text, r.range)
        progress((out.last?.end ?? 0) / max(total, 1), "text")
      }
      return out
    }
    return try await analyze(try AVAudioFile(forReading: url), [t], reader)
  }

  private static func install(_ m: [any SpeechModule], _ progress: @escaping @Sendable (Double, String) -> Void) async throws {
    // Dil dosyası ilk kullanımda Apple'dan iner; ses gönderilmez
    guard let req = try await AssetInventory.assetInstallationRequest(supporting: m) else { return }
    progress(0, "model")
    let watch = Task {
      while !Task.isCancelled {
        progress(req.progress.fractionCompleted, "model")
        try? await Task.sleep(nanoseconds: 400_000_000)
      }
    }
    defer { watch.cancel() }
    try await req.downloadAndInstall()
  }

  private static func analyze(_ file: AVAudioFile, _ m: [any SpeechModule], _ reader: Task<[Seg], Error>) async throws -> [Seg] {
    let analyzer = SpeechAnalyzer(modules: m)
    return try await withTaskCancellationHandler {
      do {
        if let last = try await analyzer.analyzeSequence(from: file) {
          try await analyzer.finalizeAndFinish(through: last)
        } else {
          await analyzer.cancelAndFinishNow()
        }
      } catch {
        reader.cancel()
        throw error
      }
      return try await reader.value
    } onCancel: {
      reader.cancel()
      Task { await analyzer.cancelAndFinishNow() }
    }
  }

  private static func split(_ text: AttributedString, _ range: CMTimeRange) -> [Seg] {
    var out: [Seg] = []
    for run in text.runs {
      let s = String(text[run.range].characters)
      if let r = run.audioTimeRange {
        out.append(Seg(text: s, start: r.start.seconds, end: r.end.seconds))
      } else if out.isEmpty {
        out.append(Seg(text: s, start: range.start.seconds, end: range.start.seconds))
      } else {
        out[out.count - 1].text += s
      }
    }
    return out
  }
}

setvbuf(stdout, nil, _IONBF, 0)
if #available(macOS 26.0, *) {
  for (id, f) in [("tr-TR", "tr.m4a"), ("tr-TR", "tr.m4a"), ("en-US", "en.m4a")] {
    let l = Locale(identifier: id)
    print("destek", id, await NewSpeech.supports(l))
    do {
      let r = try await NewSpeech.run(URL(fileURLWithPath: f), l) { _, _ in }
      print("SEG", id, String(data: try JSONSerialization.data(withJSONObject: r.map { $0.dict }), encoding: .utf8)!)
    } catch { print("HATA", id, String(reflecting: error)) }
  }
}
