import UIKit

/// The message screen (autobyteus-279 REQ-001; a port of Android's `CantReachScreen`): why a node did not open, or what to
/// do with a WireGuard code (autobyteus-951). A badge, a title and a plain text, at most one link and two buttons, and ←
/// back to the node list. What it says is `ConnectionAdvice`'s.
final class CantReachViewController: UIViewController {
    struct Action {
        let title: String
        /// Its accessibility identifier, after "cantReach.".
        let id: String
        /// It leaves the app, so an arrow follows the title.
        var leavesApp = false
        let run: () -> Void
    }

    enum Badge {
        case warning
        case code
    }

    struct Content {
        let title: String
        let body: String
        var badge: Badge = .warning
        var link: Action?
        var primary: Action?
        var secondary: Action?
    }

    private static let outsideSymbol = "arrow.up.right.square"

    private let content: Content
    private let onBack: () -> Void

    init(content: Content, onBack: @escaping () -> Void) {
        self.content = content
        self.onBack = onBack
        super.init(nibName: nil, bundle: nil)
    }

    required init?(coder: NSCoder) { nil }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = ShellColors.white
        view.accessibilityIdentifier = "cantReach.root"

        let back = ShellUI.iconButton("arrow.left", label: "Back to nodes", action: onBack)
        back.accessibilityIdentifier = "cantReach.back"
        let header = UIStackView(arrangedSubviews: [back, UIView()])
        header.isLayoutMarginsRelativeArrangement = true
        header.directionalLayoutMargins = NSDirectionalEdgeInsets(top: 0, leading: 8, bottom: 0, trailing: 16)
        header.heightAnchor.constraint(equalToConstant: 56).isActive = true

        let title = ShellUI.label(content.title, size: 20, weight: .bold)
        title.textAlignment = .center
        title.accessibilityIdentifier = "cantReach.title"
        let column = UIStackView(arrangedSubviews: [header, middle(title: title), footer()])
        column.axis = .vertical
        ShellUI.centeredColumn(column, in: view)
        UIAccessibility.post(notification: .screenChanged, argument: title)
    }

    private func badge() -> UIView {
        let badge = UIView()
        badge.backgroundColor = content.badge == .warning ? UIColor(hex: 0xFFFBEB) : ShellColors.blue50
        badge.layer.cornerRadius = 16
        let mark = content.badge == .warning
            ? ShellUI.symbol("exclamationmark.triangle.fill", size: 24, color: UIColor(hex: 0xD97706))
            : ShellUI.symbol("qrcode", size: 26, color: ShellColors.blue600)
        for view in [badge, mark] { view.translatesAutoresizingMaskIntoConstraints = false }
        badge.addSubview(mark)
        NSLayoutConstraint.activate([
            badge.widthAnchor.constraint(equalToConstant: 56), badge.heightAnchor.constraint(equalToConstant: 56),
            mark.centerXAnchor.constraint(equalTo: badge.centerXAnchor), mark.centerYAnchor.constraint(equalTo: badge.centerYAnchor),
        ])
        return badge
    }

    private func middle(title: UILabel) -> UIView {
        let body = ShellUI.label(content.body, size: 15, color: ShellColors.slate600)
        body.textAlignment = .center
        body.accessibilityIdentifier = "cantReach.body"
        let mark = badge()
        let middle = UIStackView(arrangedSubviews: [mark, title, body])
        middle.axis = .vertical
        middle.alignment = .center
        middle.spacing = 8
        middle.setCustomSpacing(20, after: mark)
        if let action = content.link {
            let link = ShellUI.textButton(action.title, size: 15, trailingSymbol: action.leavesApp ? Self.outsideSymbol : nil, action: action.run)
            link.accessibilityIdentifier = "cantReach.\(action.id)"
            middle.setCustomSpacing(16, after: body)
            middle.addArrangedSubview(link)
        }
        middle.isLayoutMarginsRelativeArrangement = true
        middle.directionalLayoutMargins = NSDirectionalEdgeInsets(top: 0, leading: 32, bottom: 40, trailing: 32)
        let wrapper = UIView()
        middle.translatesAutoresizingMaskIntoConstraints = false
        wrapper.addSubview(middle)
        NSLayoutConstraint.activate([
            middle.centerYAnchor.constraint(equalTo: wrapper.centerYAnchor),
            middle.leadingAnchor.constraint(equalTo: wrapper.leadingAnchor),
            middle.trailingAnchor.constraint(equalTo: wrapper.trailingAnchor),
        ])
        return wrapper
    }

    private func footer() -> UIView {
        let footer = UIStackView()
        footer.axis = .vertical
        footer.spacing = 8
        footer.isLayoutMarginsRelativeArrangement = true
        footer.directionalLayoutMargins = NSDirectionalEdgeInsets(top: 12, leading: 16, bottom: 16, trailing: 16)
        if let action = content.primary {
            let button = ShellUI.primaryButton(
                action.title, symbol: action.leavesApp ? Self.outsideSymbol : nil, symbolPlacement: .trailing, action: action.run)
            button.accessibilityIdentifier = "cantReach.\(action.id)"
            footer.addArrangedSubview(button)
        }
        if let action = content.secondary {
            var configuration = UIButton.Configuration.bordered()
            configuration.title = action.title
            configuration.baseForegroundColor = ShellColors.slate700
            configuration.baseBackgroundColor = ShellColors.white
            configuration.background.strokeColor = ShellColors.slate300
            configuration.background.strokeWidth = 1
            configuration.background.cornerRadius = 16
            let button = UIButton(configuration: configuration, primaryAction: UIAction { _ in action.run() })
            button.heightAnchor.constraint(equalToConstant: 56).isActive = true
            button.accessibilityIdentifier = "cantReach.\(action.id)"
            footer.addArrangedSubview(button)
        }
        return footer
    }
}
