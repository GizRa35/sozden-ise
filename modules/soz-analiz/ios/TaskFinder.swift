#if canImport(FoundationModels)
import Foundation
import FoundationModels

@available(iOS 26.0, *)
@Generable
struct FoundTask {
  @Guide(description: "The exact words copied from the transcript where this task is said")
  var quote: String
  @Guide(description: "Short task in the language of the transcript, starting with what to do, without the person and the date")
  var title: String
  @Guide(description: "First name of the person who will do it, exactly as said. The word ME if the speaker will do it. Empty if nobody is named")
  var person: String
  @Guide(description: "The deadline words copied from the transcript, such as 'by Friday'. Empty if no time is said")
  var when: String
}

@available(iOS 26.0, *)
@Generable
struct FoundTasks {
  @Guide(description: "Every action item in the transcript. Empty if there is none", .maximumCount(15))
  var tasks: [FoundTask]
}

@available(iOS 26.0, *)
enum TaskFinder {
  static func state(_ loc: Locale) -> String {
    let model = SystemLanguageModel.default
    switch model.availability {
    case .available:
      return model.supportsLocale(loc) ? "ready" : "language"
    case .unavailable(let why):
      switch why {
      case .appleIntelligenceNotEnabled: return "off"
      case .modelNotReady: return "downloading"
      default: return "unsupported"
      }
    }
  }

  static func find(_ text: String, locale: Locale, language: String, people: [String]) async throws -> [[String: String]] {
    let session = LanguageModelSession(instructions: """
    You read a meeting transcript written in \(language) and list the action items.
    An action item is something a person agreed to do, was asked to do, or that must be done.
    Do not list opinions, facts, greetings, questions, or things already finished.
    Never invent a task, a person or a date. Copy the quote exactly from the transcript.
    Write titles in \(language).
    \(people.isEmpty ? "" : "People who may be mentioned: \(people.prefix(30).joined(separator: ", ")).")
    """)
    let r = try await session.respond(to: "Transcript:\n\(text)", generating: FoundTasks.self, options: GenerationOptions(temperature: 0.1))
    return r.content.tasks.map { ["title": $0.title, "person": $0.person, "when": $0.when, "quote": $0.quote] }
  }
}
#endif
