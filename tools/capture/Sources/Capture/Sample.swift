import Foundation
// Testable, for the snapshot initializers the app keeps internal.
@testable import SlopometerCore

/// One silly sample history behind every picture: 96 days ending on a Thursday with 42
/// contributions, quieter on weekends, where nothing beats today.
enum Sample {
    static let today = CalendarDay(year: 2026, month: 12, day: 17)!
    static let synced = today.start(in: .current).addingTimeInterval(9 * 3600 + 41 * 60)
    static let now = synced.addingTimeInterval(2 * 60)

    static let contributions: [Int] = {
        var seed = 7
        func random() -> Double {
            seed = seed * 48271 % 2_147_483_647
            return Double(seed) / 2_147_483_647
        }
        var days = (0..<96).map { index in
            let value = random()
            let quiet = [1, 7].contains(today.adding(days: index - 95).weekday)
            if value < (quiet ? 0.45 : 0.1) { return 0 }
            return min(40, Int((1 + value * value * (quiet ? 16 : 40)).rounded()))
        }
        days[95] = 42
        return days
    }()
    static let opened = [14, 5, 2, 20, 28, 25, 69]

    static func points(_ counts: [Int], last length: Int, average window: Int = 0)
        -> [DashboardSnapshot.Point]
    {
        let completed = counts.dropLast().map(Optional.init) + [nil]
        let averages =
            window > 0
            ? (try? MovingAverage.trailing(completed, window: window)) ?? []
            : Array(repeating: nil, count: counts.count)
        return counts.indices.suffix(length).map { index in
            let day = today.adding(days: index - counts.count + 1)
            return .init(
                day: day, count: counts[index], average: averages[index],
                isIncomplete: day == today)
        }
    }

    static let quota = DashboardSnapshot.Quota(
        headline: "Daily slop quota: 67 / 69 \(Metric.prsMerged.unit)", count: 67, target: 69,
        unit: Metric.prsMerged.unit, scopeLabel: Goal.scopeLabel(for: []), isReached: false,
        coverageComplete: true, evidence: [])

    static func widget(
        _ size: WidgetSize, _ headline: WidgetHeadline, _ metric: Metric, _ counts: [Int],
        days: Int
    ) -> DashboardSnapshot.Widget {
        .init(
            size: size, headline: headline, metric: metric, chartStyle: .grid,
            points: points(counts, last: days), todayCount: counts.last)
    }

    static func snapshot(
        widgets: [DashboardSnapshot.Widget], quota: DashboardSnapshot.Quota? = quota,
        synced: Date = synced
    ) -> DashboardSnapshot {
        .init(
            generatedAt: synced, login: "slopenjoyer", tier: .token, metric: .contributions,
            chartStyle: .grid, rangeDays: 90, averageWindow: 7, sourceLabel: "",
            scopeLabel: "Account-wide", points: points(contributions, last: 90),
            widgets: widgets, todayCount: contributions.last, quota: quota,
            lastSuccessfulSync: synced, notices: [])
    }
}
