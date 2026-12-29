import AppKit
import SlopometerCore
import SwiftUI

// Renders the app's own SwiftUI views to see-through PNGs, one folder per theme preset. The
// page puts its glass behind them, as macOS does on a real desktop.
// Run through capture.sh; the only argument is the output folder.

/// What every picture shares: the preset's colors in the dark appearance, on nothing.
private struct Stage<Content: View>: View {
    let preset: ThemePreset
    @ViewBuilder let content: Content

    var body: some View {
        content
            // Softer text is as light as macOS makes it on glass.
            .foregroundStyle(.white.opacity(0.92), .white.opacity(0.58), .white.opacity(0.36))
            .slopTheme(preset.theme.resolved())
            .environment(\.colorScheme, .dark)
            .environment(\.locale, Locale(identifier: "en_US"))
    }
}

/// A widget at the desktop's own size and margins. macOS leaves slightly taller lines in
/// widgets than an offscreen render does; asking for Thai typesetting gives the same ones.
private struct WidgetFace: View {
    let size: WidgetSize
    let snapshot: DashboardSnapshot

    var body: some View {
        WidgetContent(snapshot: snapshot, size: size, now: Sample.now)
            .padding(18)
            .typesettingLanguage(.init(identifier: "th"))
            .frame(width: size == .small ? 164 : 344, height: size == .large ? 344 : 164)
    }
}

/// Stands in for the system's glass button, which can't be drawn offscreen.
struct PanelButton: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .padding(.horizontal, 11).padding(.vertical, 4)
            .background(.white.opacity(0.13), in: RoundedRectangle(cornerRadius: 6))
    }
}

/// The right end of the menu bar. The status item is the app's; the rest is set dressing.
private struct BarEnd: View {
    var body: some View {
        HStack(spacing: 14) {
            MenuBarLabel()
                .padding(.horizontal, 9).padding(.vertical, 3)
                .background(.white.opacity(0.2), in: Capsule())
            Image(systemName: "wifi")
            Image(systemName: "magnifyingglass")
            Image(systemName: "switch.2")
            Text("Thu Dec 17  9:43 AM").monospacedDigit()
        }
        .font(.system(size: 13, weight: .medium))
        .padding(.horizontal, 12)
        .frame(width: 360, height: 30, alignment: .trailing)
    }
}

@MainActor
private func captureAll(to folder: URL) throws {
    let widgets = [
        ("widget-large", WidgetSize.large, WidgetSettings.calendarDays(through: Sample.today, firstWeekday: 1)),
        ("widget-medium", .medium, 7), ("widget-small", .small, 0),
    ]
    let grid = Sample.points(Sample.contributions, last: 90)
    let month = Sample.points(Sample.contributions, last: 30, average: 7)
    // Just wide enough for the grid's legend to stay on one line.
    let chart = CGSize(width: 460, height: 264)

    for preset in ThemePreset.all {
        let output = folder.appendingPathComponent(preset.id)
        try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        func shoot(_ name: String, scale: CGFloat = 2, _ view: some View) throws {
            let renderer = ImageRenderer(content: Stage(preset: preset) { view })
            renderer.scale = scale
            renderer.isOpaque = false
            let bitmap = NSBitmapImageRep(cgImage: renderer.cgImage!)
                .converting(to: .sRGB, renderingIntent: .relativeColorimetric)!
            try bitmap.representation(using: .png, properties: [:])!
                .write(to: output.appendingPathComponent("\(name).png"))
        }

        for (name, size, days) in widgets {
            let snapshot = Sample.snapshot(widgets: [Sample.widget(size, days: days)])
            // Shown larger than life on wide screens.
            try shoot(name, scale: 2.5, WidgetFace(size: size, snapshot: snapshot))
        }
        for (name, style, points) in [
            ("grid", ChartStyle.grid, grid), ("columns", .columns, month), ("line", .line, month),
        ] {
            try shoot(
                name,
                SlopChart(
                    points: points, style: style, unit: Metric.contributions.unit,
                    showsAverage: style == .line, averageLabel: "7-day average"
                )
                .frame(width: chart.width, height: chart.height))
        }
        try shoot(
            "quota", QuotaCard(quota: Sample.quota, metric: .contributions).frame(width: chart.width)
        )

        let model = AppModel()
        model.snapshot = Sample.snapshot(widgets: [], synced: Date().addingTimeInterval(-125))
        try shoot("menu", MenuPanel().environment(model).environment(Updater()))
        try shoot("bar", BarEnd().environment(model))
    }
}

NSApplication.shared.setActivationPolicy(.prohibited)
NSApplication.shared.appearance = NSAppearance(named: .darkAqua)
try MainActor.assumeIsolated {
    try captureAll(to: URL(fileURLWithPath: CommandLine.arguments[1]))
}
