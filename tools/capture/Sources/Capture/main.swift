import AppKit
import SlopometerCore
import SwiftUI

// Renders the app's own SwiftUI views to PNGs, one folder per theme preset.
// Run through capture.sh; the only argument is the output folder.

private let scale: CGFloat = 2

/// What every picture shares: the preset's colors in the light appearance.
private struct Stage<Content: View>: View {
    let preset: ThemePreset
    @ViewBuilder let content: Content

    var body: some View {
        content
            .slopTheme(preset.theme.resolved())
            .environment(\.colorScheme, .light)
            .environment(\.locale, Locale(identifier: "en_US"))
    }
}

/// A widget at its macOS size and margins, on the background the widget extension uses for
/// the light appearance. The page rounds the corners, as the desktop does.
private struct WidgetFace: View {
    let size: WidgetSize
    let snapshot: DashboardSnapshot

    var body: some View {
        WidgetContent(snapshot: snapshot, size: size, now: Sample.now)
            .padding(16)
            .frame(width: size == .small ? 170 : 364, height: size == .large ? 382 : 170)
            .background(Color(SlopTheme.lightBackground))
    }
}

/// The panel hanging from the menu bar over a wallpaper in the preset's colors. The status
/// item and the panel are the app's; the bar, clock and wallpaper around them are set dressing.
private struct MenuScene: View {
    let preset: ThemePreset
    static let size = CGSize(width: 432, height: 270)

    var body: some View {
        let colors = SlopColors(appearance: preset.theme.resolved().light)
        let panel = RoundedRectangle(cornerRadius: 12, style: .continuous)
        ZStack(alignment: .top) {
            LinearGradient(
                gradient: colors.gradient, startPoint: .topLeading, endPoint: .bottomTrailing)
            Color.white.opacity(0.35)
            HStack(spacing: 14) {
                Spacer()
                MenuBarLabel()
                    .padding(.horizontal, 7).padding(.vertical, 2)
                    .background(.black.opacity(0.14), in: RoundedRectangle(cornerRadius: 5))
                Image(systemName: "wifi")
                Image(systemName: "battery.75percent")
                Text("Thu Dec 17  9:43 AM").monospacedDigit()
            }
            .font(.system(size: 13, weight: .medium))
            .padding(.horizontal, 12)
            .frame(height: 26)
            .background(.white.opacity(0.5))
            MenuPanel()
                // Opaque, because a window's shadow never shows through the window.
                .background(.white)
                .clipShape(panel)
                .overlay(panel.strokeBorder(.black.opacity(0.12), lineWidth: 0.5))
                .compositingGroup()
                .shadow(color: .black.opacity(0.28), radius: 14, y: 8)
                .fixedSize()
                .padding(.top, 32)
        }
        .frame(width: Self.size.width, height: Self.size.height, alignment: .top)
        .clipped()
    }
}

@MainActor
private func save(_ image: CGImage, to url: URL) throws {
    let bitmap = NSBitmapImageRep(cgImage: image)
    try bitmap.representation(using: .png, properties: [:])!.write(to: url)
}

@MainActor
private func capture(_ view: some View, preset: ThemePreset, to url: URL) throws {
    let renderer = ImageRenderer(content: Stage(preset: preset) { view })
    renderer.scale = scale
    try save(renderer.cgImage!, to: url)
}

/// For views with AppKit-backed buttons, which ImageRenderer replaces with a placeholder:
/// lays the view out in a window that is never shown and copies its pixels.
@MainActor
private func captureHosted(_ view: some View, preset: ThemePreset, to url: URL) throws {
    let host = NSHostingView(rootView: Stage(preset: preset) { view })
    host.frame = CGRect(origin: .zero, size: host.fittingSize)
    let window = NSWindow(
        contentRect: host.frame, styleMask: .borderless, backing: .buffered, defer: false)
    window.isOpaque = false
    window.backgroundColor = .clear
    window.contentView = host
    host.layoutSubtreeIfNeeded()
    let bitmap = NSBitmapImageRep(
        bitmapDataPlanes: nil, pixelsWide: Int(host.bounds.width * scale),
        pixelsHigh: Int(host.bounds.height * scale), bitsPerSample: 8, samplesPerPixel: 4,
        hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0,
        bitsPerPixel: 0)!
    bitmap.size = host.bounds.size
    host.cacheDisplay(in: host.bounds, to: bitmap)
    try bitmap.representation(using: .png, properties: [:])!.write(to: url)
}

@MainActor
private func captureAll(to folder: URL) throws {
    let calendar = Sample.widget(
        .large, .today, .contributions, Sample.contributions,
        days: WidgetSettings.calendarDays(through: Sample.today, firstWeekday: 1))
    let strip = Sample.widget(.medium, .today, .contributions, Sample.contributions, days: 7)
    let small = Sample.widget(.small, .quota, .contributions, Sample.contributions, days: 0)
    // Just wide enough for the grid's legend to stay on one line.
    let chart = CGSize(width: 460, height: 264)

    for preset in ThemePreset.all {
        let output = folder.appendingPathComponent(preset.id)
        try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        func shoot(_ name: String, _ view: some View) throws {
            try capture(view, preset: preset, to: output.appendingPathComponent("\(name).png"))
        }

        for (name, widget) in [
            ("widget-large", calendar), ("widget-medium", strip),
            ("widget-small", small),
        ] {
            try shoot(
                name, WidgetFace(size: widget.size, snapshot: Sample.snapshot(widgets: [widget])))
        }

        let grid = Sample.points(Sample.contributions, last: 90)
        let month = Sample.points(Sample.contributions, last: 30, average: 7)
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
        try captureHosted(
            QuotaCard(quota: Sample.quota, metric: .contributions).frame(width: chart.width),
            preset: preset, to: output.appendingPathComponent("quota.png"))

        let model = AppModel()
        model.snapshot = Sample.snapshot(
            widgets: [], quota: nil, synced: Date().addingTimeInterval(-125))
        try shoot(
            "menu", MenuScene(preset: preset).environment(model).environment(Updater()))
    }
}

NSApplication.shared.setActivationPolicy(.prohibited)
NSApplication.shared.appearance = NSAppearance(named: .aqua)
try MainActor.assumeIsolated {
    try captureAll(to: URL(fileURLWithPath: CommandLine.arguments[1]))
}
