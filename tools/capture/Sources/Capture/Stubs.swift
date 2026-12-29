import SlopometerCore
import SwiftUI

// The app's MenuPanel reads its model and updater from the environment. The real ones open
// the Keychain, the cache and the widget's shared file, so sample data stands in for them:
// capturing never touches the installed app's data. The views themselves are the app's own.

@MainActor @Observable
final class AppModel {
    var settings = DashboardSettings()
    var snapshot = DashboardSnapshot.placeholder
    var menuBarMetric = Metric.contributions
    var accountLogin: String { snapshot.login }
    var tokenUsable: Bool { snapshot.tier == .token }
    var isSyncing: Bool { false }
    var syncStage: SyncStage? { nil }
    var widgetProblem: String? { nil }
    var connectionLabel: String { ConnectionLabel.describe(fineGrained: 0, classic: 0) }
    var refreshLabel: String { "Refresh Now" }
    var menuBarTitle: String { snapshot.todayCount.map(String.init) ?? "–" }
    var menuBarDescription: String { menuBarTitle }
    var openWindowAction: OpenWindowAction?
    func refresh() async {}
    func openMainWindow() {}
}

@MainActor @Observable
final class Updater {
    var pendingVersion: String? { nil }
    func checkForUpdates() {}
}

struct ConfigurationMenu: View {
    var manages = true
    var body: some View { EmptyView() }
}

enum BuildInfo {
    static let commit = ProcessInfo.processInfo.environment["CAPTURE_COMMIT"] ?? "unknown"
    static let summary = ProcessInfo.processInfo.environment["CAPTURE_VERSION"] ?? "unknown"
}
