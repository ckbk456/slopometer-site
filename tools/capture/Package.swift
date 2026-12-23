// swift-tools-version: 6.1
import PackageDescription

// Built by capture.sh in a scratch folder, where `app` is the Slopometer source it exported.
let package = Package(
    name: "Capture",
    platforms: [.macOS(.v15)],
    dependencies: [.package(path: "app")],
    targets: [
        .executableTarget(
            name: "Capture", dependencies: [.product(name: "SlopometerCore", package: "app")])
    ],
    swiftLanguageModes: [.v5]
)
