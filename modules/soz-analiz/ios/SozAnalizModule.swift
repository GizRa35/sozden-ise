import AVFoundation
import ExpoModulesCore
import Speech

final class SozException: GenericException<String> {
  override var reason: String { param }
}

/// Ses yalnızca telefonda işlenir. Sunucu gerektiren tanıma hiçbir zaman kullanılmaz.
public class SozAnalizModule: Module {
  private var work: Task<Void, Never>?
  private var oldTask: SFSpeechRecognitionTask?

  public func definition() -> ModuleDefinition {
    Name("SozAnaliz")
    Events("onProgress")

    AsyncFunction("status") { (locale: String) async -> [String: String] in
      let loc = Locale(identifier: locale)
      return ["speech": await self.speechState(loc), "ai": self.aiState(loc)]
    }

    AsyncFunction("transcribe") { (uri: URL, locale: String, promise: Promise) in
      self.work?.cancel()
      self.work = Task {
        do {
          let r = try await self.transcribe(uri, Locale(identifier: locale))
          promise.resolve(r.map { $0.dict })
        } catch {
          // Neden kaybolmasın: kendi hatamızın metni ya da Apple'ın hata kodu
          let n = error as NSError
          let why = (error as? SozException)?.reason ?? "\(n.domain) \(n.code): \(n.localizedDescription)"
          promise.reject(SozException(Task.isCancelled || error is CancellationError ? "iptal" : why))
        }
      }
    }

    Function("cancel") {
      self.work?.cancel()
      self.oldTask?.cancel()
    }

    // Görüntü dosyasından (Zoom kaydı gibi) yalnızca sesi çıkarır
    AsyncFunction("toAudio") { (uri: URL) async throws -> String in
      guard let x = AVAssetExportSession(asset: AVURLAsset(url: uri), presetName: AVAssetExportPresetAppleM4A) else { throw SozException("ses yok") }
      let out = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + ".m4a")
      x.outputURL = out
      x.outputFileType = .m4a
      await x.export()
      guard x.status == .completed else { throw SozException(x.error?.localizedDescription ?? "ses yok") }
      return out.absoluteString
    }

    AsyncFunction("extract") { (text: String, locale: String, language: String, people: [String]) async throws -> [[String: String]] in
      #if canImport(FoundationModels)
      if #available(iOS 26.0, *) {
        return try await TaskFinder.find(text, locale: Locale(identifier: locale), language: language, people: people)
      }
      #endif
      throw SozException("desteklenmiyor")
    }
  }

  private func aiState(_ loc: Locale) -> String {
    #if canImport(FoundationModels)
    if #available(iOS 26.0, *) { return TaskFinder.state(loc) }
    #endif
    return "unsupported"
  }

  private func speechState(_ loc: Locale) async -> String {
    if #available(iOS 26.0, *), await NewSpeech.supports(loc) { return "ready" }
    if let r = SFSpeechRecognizer(locale: loc), r.supportsOnDeviceRecognition { return "ready" }
    return "none"
  }

  private func progress(_ p: Double, _ stage: String) {
    sendEvent("onProgress", ["progress": max(0, min(1, p)), "stage": stage])
  }

  private func transcribe(_ url: URL, _ loc: Locale) async throws -> [Seg] {
    var first: Error?
    if #available(iOS 26.0, *), await NewSpeech.supports(loc) {
      do {
        let r = try await NewSpeech.run(url, loc) { p, s in self.progress(p, s) }
        if !r.isEmpty { return r }
      } catch {
        if Task.isCancelled { throw CancellationError() }
        // Yeni yöntem çalışmazsa eski cihaz içi tanımaya geç
        first = error
      }
    }
    do { return try await transcribeOld(url, loc) } catch { throw first ?? error }
  }

  private func transcribeOld(_ url: URL, _ loc: Locale) async throws -> [Seg] {
    // Önce dil: cihazda çalışmayacaksa kullanıcıya boşuna izin sorulmaz
    guard let rec = SFSpeechRecognizer(locale: loc), rec.supportsOnDeviceRecognition else { throw SozException("dil") }
    let ok: Bool = await withCheckedContinuation { c in
      SFSpeechRecognizer.requestAuthorization { c.resume(returning: $0 == .authorized) }
    }
    guard ok else { throw SozException("izin") }
    let total = try await AVURLAsset(url: url).load(.duration).seconds
    let req = SFSpeechURLRecognitionRequest(url: url)
    req.requiresOnDeviceRecognition = true
    req.shouldReportPartialResults = true
    req.addsPunctuation = true
    req.taskHint = .dictation
    let box = OldBox()
    return try await withTaskCancellationHandler {
      try await withCheckedThrowingContinuation { (c: CheckedContinuation<[Seg], Error>) in
        self.oldTask = rec.recognitionTask(with: req) { result, error in
          if let result {
            let segs = result.bestTranscription.segments.map { Seg(text: $0.substring, start: $0.timestamp, end: $0.timestamp + $0.duration) }
            box.take(segs, commit: result.speechRecognitionMetadata != nil || result.isFinal)
            if total > 0 { self.progress(box.end / total, "text") }
            if result.isFinal { box.finish { c.resume(returning: $0) } }
          } else if let error {
            // Konuşma bulunamadıysa o ana kadarki metinle bitir
            box.finish { $0.isEmpty ? c.resume(throwing: error) : c.resume(returning: $0) }
          }
        }
      }
    } onCancel: {
      self.oldTask?.cancel()
    }
  }
}

struct Seg {
  var text: String
  var start: Double
  var end: Double
  var dict: [String: Any] { ["text": text, "start": start, "end": end] }
}

/// Uzun kayıtlarda eski tanıma, her duraklamadan sonra metni baştan başlatır; parçaları birleştirir.
private final class OldBox: @unchecked Sendable {
  private let lock = NSLock()
  private var done: [Seg] = []
  private var live: [Seg] = []
  private var ended = false
  var end: Double {
    lock.lock(); defer { lock.unlock() }
    return live.last?.end ?? done.last?.end ?? 0
  }
  func take(_ segs: [Seg], commit: Bool) {
    lock.lock(); defer { lock.unlock() }
    let from = done.last?.end ?? -1
    let fresh = segs.filter { $0.start >= from - 0.05 && $0.end > from }
    if let a = live.first, let b = fresh.first, b.start > (live.last?.start ?? a.start) + 0.05, !live.isEmpty {
      done += live
      live = []
    }
    if !fresh.isEmpty { live = fresh }
    if commit { done += live; live = [] }
  }
  func finish(_ cb: ([Seg]) -> Void) {
    lock.lock()
    if ended { lock.unlock(); return }
    ended = true
    let all = done + live
    lock.unlock()
    cb(all)
  }
}

@available(iOS 26.0, *)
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
