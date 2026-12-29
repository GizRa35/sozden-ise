import ActivityKit
import ExpoModulesCore

// Widget eklentisindeki tanımla birebir aynı olmalı (scripts/SmiloWidgets.swift.txt)
struct SmiloAttributes: ActivityAttributes {
  public struct ContentState: Codable, Hashable {
    var since: Date
    var title: String
    var sub: String
    var warnAt: Date
    var wearing: Bool
  }
  var name: String
}

public class SmiloLiveModule: Module {
  public func definition() -> ModuleDefinition {
    Name("SmiloLive")

    Function("supported") { () -> Bool in
      ActivityAuthorizationInfo().areActivitiesEnabled
    }

    AsyncFunction("start") { (sinceMs: Double, title: String, sub: String, warnMs: Double, wearing: Bool) async in
      let state = SmiloAttributes.ContentState(
        since: Date(timeIntervalSince1970: sinceMs / 1000), title: title, sub: sub,
        warnAt: Date(timeIntervalSince1970: warnMs / 1000), wearing: wearing)
      let content = ActivityContent(state: state, staleDate: nil)
      let list = Activity<SmiloAttributes>.activities
      if let first = list.first {
        await first.update(content)
        for extra in list.dropFirst() { await extra.end(nil, dismissalPolicy: .immediate) }
      } else {
        _ = try? Activity<SmiloAttributes>.request(attributes: SmiloAttributes(name: "smilo"), content: content, pushType: nil)
      }
    }

    AsyncFunction("end") { () async in
      for a in Activity<SmiloAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) }
    }
  }
}
