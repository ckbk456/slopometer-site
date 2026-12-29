import Foundation
// Testable, for the snapshot initializers the app keeps internal.
@testable import SlopometerCore

/// One silly sample history behind every picture, the same one as in the launch film: 96 days
/// ending on a Thursday with 42 contributions. About half of the last five weeks reach the
/// target of 69, and one Wednesday got to 420.
enum Sample {
    static let today = CalendarDay(year: 2026, month: 12, day: 17)!
    static let synced = today.start(in: .current).addingTimeInterval(9 * 3600 + 41 * 60)
    static let now = synced.addingTimeInterval(2 * 60)
    static let target = 69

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
            // The older weeks are on the same scale as the calendar's.
            return Int((4 + value * value * (quiet ? 50 : 230)).rounded())
        }
        days.replaceSubrange(63..<95, with: weeks)
        days[95] = 42
        return days
    }()

    /// The five weeks on the calendar, Sunday to Saturday, up to yesterday. The counts are
    /// spread over the app's four color levels, which it scales to the busiest day.
    private static let weeks = [
        0, 38, 74, 112, 51, 23, 0,
        12, 88, 146, 64, 173, 97, 0,
        0, 131, 218, 420, 264, 108, 31,
        19, 156, 92, 227, 47, 84, 17,
        0, 58, 76, 29,
    ]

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
                isIncomplete: day == today,
                achievement: counts[index] < target
                    ? nil
                    : .init(
                        day: day, target: target, count: counts[index], timeZoneID: "UTC",
                        metric: .contributions))
        }
    }

    static let quota = DashboardSnapshot.Quota(
        headline: "Daily slop target: 42 / 69 \(Metric.contributions.unit)", count: 42,
        target: target, unit: Metric.contributions.unit,
        scopeLabel: "\(CalendarSource.profilePage.label), account-wide", isReached: false,
        coverageComplete: true, evidence: [])

    static func widget(_ size: WidgetSize, days: Int) -> DashboardSnapshot.Widget {
        .init(
            size: size, headline: .quota, metric: .contributions, chartStyle: .grid,
            points: points(contributions, last: days), todayCount: contributions.last)
    }

    static func snapshot(widgets: [DashboardSnapshot.Widget], synced: Date = synced)
        -> DashboardSnapshot
    {
        .init(
            generatedAt: synced, login: "slopenjoyer", tier: .usernameOnly, metric: .contributions,
            chartStyle: .grid, rangeDays: 90, averageWindow: 7, sourceLabel: "",
            scopeLabel: "Account-wide", points: points(contributions, last: 90),
            widgets: widgets, todayCount: contributions.last, quota: quota,
            lastSuccessfulSync: synced, notices: [])
    }
}
