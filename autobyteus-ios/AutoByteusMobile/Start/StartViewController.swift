import AutoByteusMobileCore
import UIKit

/// The app's start screen (autobyteus-279 UIS-001, VIS-001/002/030/032; a port of Android's `StartScreen`): the hero on
/// first launch or "Your nodes", "Other ways to connect" (Type an address, Paste a link), and the bottom bar with Scan and,
/// under it, Try demo. With a back arrow and the open node marked, it is the Switch node list. On iPad it is one centered
/// 448 pt column. While the phone is on a VPN, the computer that has just added it is offered above all that
/// (autobyteus-945). Asked after a WireGuard code, or when nothing answered, the look for that computer, or that computer,
/// is the whole screen (autobyteus-951; VIS-062, VIS-067).
final class StartViewController: UIViewController {
    struct Callbacks {
        let onOpenNode: (SavedNodeEntry) -> Void
        let onMore: (SavedNodeEntry) -> Void
        let onScan: () -> Void
        let onTypeAddress: () -> Void
        let onPasteLink: () -> Void
        let onTryDemo: () -> Void
        /// Switch node only: back to the open page.
        let onBack: () -> Void
        /// The computer offered on the VPN, under the name it was offered with.
        let onConnectAdded: (String) -> Void
        /// Asked only: from the computer found to the saved nodes.
        var onYourNodes: () -> Void = {}
    }

    private let entries: [SavedNodeEntry]
    private let currentEntryID: String?
    private let switchMode: Bool
    private let asked: Bool
    private let callbacks: Callbacks
    private var rows: [String: NodeRowView] = [:]
    private var otherWaysOpen = false
    private let otherWaysOptions = UIStackView()
    private let otherWaysChevron = ShellUI.symbol("chevron.down", size: 14, color: ShellColors.slate400, weight: .semibold)
    private let otherWaysToggle = UIControl()
    private var addedNode: AddedNodeState = .nothing
    /// What is above the saved nodes: the first-launch text, or the computer offered on the VPN.
    private let top = UIStackView()
    private var nodesHeading: UIView?
    private let bottomBar = UIStackView()

    init(entries: [SavedNodeEntry], currentEntryID: String? = nil, switchMode: Bool = false, asked: Bool = false, callbacks: Callbacks) {
        self.entries = entries
        self.currentEntryID = currentEntryID
        self.switchMode = switchMode
        self.asked = asked
        self.callbacks = callbacks
        super.init(nibName: nil, bundle: nil)
    }

    required init?(coder: NSCoder) { nil }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = ShellColors.white
        view.accessibilityIdentifier = "start.root"

        let column = UIStackView(arrangedSubviews: [header(), ShellUI.divider(), scrollArea(), ShellUI.divider(), footer()])
        column.axis = .vertical
        ShellUI.centeredColumn(column, in: view)
        renderAddedNode()
    }

    /// Changes only what the VPN decides, so an open sheet stays.
    func showAddedNode(_ state: AddedNodeState) {
        addedNode = state
        if isViewLoaded { renderAddedNode() }
    }

    /// A saved node's state, as the coordinator's checks answer.
    func setReachability(entryID: String, _ state: NodeReachability) {
        rows[entryID]?.setState(state)
    }

    private func header() -> UIView {
        let bar = UIStackView()
        bar.axis = .horizontal
        bar.alignment = .center
        bar.spacing = 10
        bar.isLayoutMarginsRelativeArrangement = true
        bar.directionalLayoutMargins = NSDirectionalEdgeInsets(top: 0, leading: switchMode ? 8 : 16, bottom: 0, trailing: 16)
        if switchMode {
            bar.addArrangedSubview(ShellUI.iconButton("arrow.left", label: "Back", action: callbacks.onBack))
            bar.addArrangedSubview(ShellUI.label("Switch node", size: 18, weight: .semibold))
        } else {
            let mark = UIImageView(image: UIImage(named: "AutoByteusMark"))
            mark.isAccessibilityElement = false
            mark.translatesAutoresizingMaskIntoConstraints = false
            NSLayoutConstraint.activate([mark.widthAnchor.constraint(equalToConstant: 28), mark.heightAnchor.constraint(equalToConstant: 28)])
            bar.addArrangedSubview(mark)
            let title = ShellUI.label("AutoByteus", size: 18, weight: .semibold)
            title.accessibilityTraits = .header
            bar.addArrangedSubview(title)
        }
        bar.addArrangedSubview(UIView())
        bar.heightAnchor.constraint(equalToConstant: 56).isActive = true
        return bar
    }

    private func scrollArea() -> UIView {
        let list = UIStackView()
        list.axis = .vertical
        top.axis = .vertical
        list.addArrangedSubview(top)
        if !entries.isEmpty && !asked {
            let sameName = Dictionary(grouping: entries, by: \.shownName).filter { $0.value.count > 1 }
            let heading = sectionTitle("YOUR NODES")
            nodesHeading = heading
            list.addArrangedSubview(heading)
            for entry in entries {
                let row = NodeRowView(
                    entry: entry,
                    isCurrent: switchMode && entry.id == currentEntryID,
                    way: sameName[entry.shownName] == nil ? nil : ConnectionWay.of(entry.host),
                    onOpen: { [callbacks] in callbacks.onOpenNode(entry) },
                    onMore: { [callbacks] in callbacks.onMore(entry) }
                )
                rows[entry.id] = row
                list.addArrangedSubview(row)
                list.addArrangedSubview(ShellUI.divider())
            }
        }
        if !asked { list.addArrangedSubview(otherWays(topMargin: entries.isEmpty ? 40 : 0)) }

        let scroll = UIScrollView()
        scroll.alwaysBounceVertical = true
        list.translatesAutoresizingMaskIntoConstraints = false
        scroll.addSubview(list)
        NSLayoutConstraint.activate([
            list.topAnchor.constraint(equalTo: scroll.contentLayoutGuide.topAnchor),
            list.bottomAnchor.constraint(equalTo: scroll.contentLayoutGuide.bottomAnchor),
            list.leadingAnchor.constraint(equalTo: scroll.frameLayoutGuide.leadingAnchor),
            list.trailingAnchor.constraint(equalTo: scroll.frameLayoutGuide.trailingAnchor),
        ])
        return scroll
    }

    /// The centred block of a phone without saved nodes: what to do (the QR badge and where the desktop shows the code;
    /// Android's copy, DEC-024), the look on the VPN, or the computer found there.
    private func hero() -> UIView {
        let badge = UIView()
        badge.backgroundColor = ShellColors.blue50
        badge.layer.cornerRadius = 16
        let mark: UIView
        let heading: String
        var detail: String?
        switch addedNode {
        case .nothing, .notOnVPN:
            mark = ShellUI.symbol("qrcode", size: 34, color: ShellColors.blue600)
            heading = "Scan the QR code on your computer"
            detail = "On your computer, open Nodes › Phone Setup and press Show QR code."
        case .looking:
            let spinner = UIActivityIndicatorView(style: .large)
            spinner.color = ShellColors.blue600
            spinner.startAnimating()
            mark = spinner
            heading = "Looking for your computer on the VPN…"
        case .found(let name):
            mark = ShellUI.symbol("desktopcomputer", size: 34, color: ShellColors.blue600)
            heading = "\(name) is on your VPN"
            detail = "Connect only if this is your computer."
        }
        mark.translatesAutoresizingMaskIntoConstraints = false
        badge.addSubview(mark)
        badge.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            badge.widthAnchor.constraint(equalToConstant: 72), badge.heightAnchor.constraint(equalToConstant: 72),
            mark.centerXAnchor.constraint(equalTo: badge.centerXAnchor), mark.centerYAnchor.constraint(equalTo: badge.centerYAnchor),
        ])
        let title = ShellUI.label(heading, size: 22, weight: .bold)
        title.textAlignment = .center
        let stack = UIStackView(arrangedSubviews: [badge, title])
        if let detail {
            let body = ShellUI.label(detail, size: 15, color: ShellColors.slate500)
            body.textAlignment = .center
            stack.addArrangedSubview(body)
        }
        stack.axis = .vertical
        stack.alignment = .center
        stack.spacing = 8
        stack.setCustomSpacing(24, after: badge)
        stack.isLayoutMarginsRelativeArrangement = true
        stack.directionalLayoutMargins = NSDirectionalEdgeInsets(top: 80, leading: 32, bottom: 0, trailing: 32)
        stack.accessibilityIdentifier = "start.hero"
        return stack
    }

    private func sectionTitle(_ text: String) -> UIView {
        let label = ShellUI.label(text, size: 12, color: ShellColors.slate500, weight: .semibold)
        let wrapper = UIView()
        label.translatesAutoresizingMaskIntoConstraints = false
        wrapper.addSubview(label)
        NSLayoutConstraint.activate([
            label.leadingAnchor.constraint(equalTo: wrapper.leadingAnchor, constant: 16), label.topAnchor.constraint(equalTo: wrapper.topAnchor, constant: 20),
            label.bottomAnchor.constraint(equalTo: wrapper.bottomAnchor, constant: -4),
        ])
        return wrapper
    }

    /// "Home Mac   Connect": the computer offered on the VPN, above the saved nodes. One tap connects.
    private func foundRow(_ name: String) -> UIView {
        let avatar = UIView()
        avatar.backgroundColor = ShellColors.slate100
        avatar.layer.cornerRadius = 20
        let computer = ShellUI.symbol("desktopcomputer", size: 18, color: ShellColors.slate600)
        computer.translatesAutoresizingMaskIntoConstraints = false
        avatar.addSubview(computer)
        let title = ShellUI.label(name, size: 16, weight: .semibold, lines: 1)
        title.setContentHuggingPriority(.defaultLow, for: .horizontal)
        title.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
        let action = ShellUI.label("Connect", size: 15, color: ShellColors.blue700, weight: .semibold, lines: 1)
        action.setContentHuggingPriority(.required, for: .horizontal)
        action.setContentCompressionResistancePriority(.required, for: .horizontal)
        let row = UIStackView(arrangedSubviews: [avatar, title, action])
        row.axis = .horizontal
        row.alignment = .center
        row.spacing = 12
        row.isUserInteractionEnabled = false
        row.translatesAutoresizingMaskIntoConstraints = false
        let control = UIControl()
        control.addSubview(row)
        NSLayoutConstraint.activate([
            control.heightAnchor.constraint(greaterThanOrEqualToConstant: 64),
            avatar.widthAnchor.constraint(equalToConstant: 40), avatar.heightAnchor.constraint(equalToConstant: 40),
            computer.centerXAnchor.constraint(equalTo: avatar.centerXAnchor), computer.centerYAnchor.constraint(equalTo: avatar.centerYAnchor),
            row.leadingAnchor.constraint(equalTo: control.leadingAnchor, constant: 16),
            row.trailingAnchor.constraint(equalTo: control.trailingAnchor, constant: -16),
            row.centerYAnchor.constraint(equalTo: control.centerYAnchor),
        ])
        control.isAccessibilityElement = true
        control.accessibilityTraits = .button
        control.accessibilityLabel = "Connect to \(name), found on your VPN"
        control.accessibilityIdentifier = "start.foundRow"
        control.addAction(UIAction { [callbacks] _ in callbacks.onConnectAdded(name) }, for: .touchUpInside)
        return control
    }

    private func renderAddedNode() {
        var found: String?
        if case .found(let name) = addedNode { found = name }
        for view in top.arrangedSubviews + bottomBar.arrangedSubviews { view.removeFromSuperview() }
        // Without saved nodes, or when asked, the first-launch text, the look and the computer found are the whole screen.
        let alone = asked || entries.isEmpty
        if alone {
            top.addArrangedSubview(hero())
        } else if let found {
            top.addArrangedSubview(sectionTitle("FOUND ON YOUR VPN"))
            top.addArrangedSubview(foundRow(found))
            top.addArrangedSubview(ShellUI.divider())
        }
        // The Switch node list names its nodes only when something else stands above them.
        nodesHeading?.isHidden = switchMode && found == nil

        if alone, let found {
            let connect = ShellUI.primaryButton("Connect to \(found)") { [callbacks] in callbacks.onConnectAdded(found) }
            connect.accessibilityIdentifier = "start.connectAdded"
            let scan = ShellUI.textButton("Scan a code instead", action: callbacks.onScan)
            scan.accessibilityIdentifier = "start.scanInstead"
            bottomBar.addArrangedSubview(connect)
            bottomBar.addArrangedSubview(scan)
            if asked && !entries.isEmpty {
                let nodes = ShellUI.textButton("Your nodes", color: ShellColors.slate600, action: callbacks.onYourNodes)
                nodes.accessibilityIdentifier = "start.yourNodes"
                bottomBar.addArrangedSubview(nodes)
            }
            return
        }
        let scan = ShellUI.primaryButton("Scan", symbol: "qrcode", action: callbacks.onScan)
        scan.accessibilityIdentifier = "start.scan"
        bottomBar.addArrangedSubview(scan)
        if !switchMode && !asked {
            let demo = ShellUI.textButton("Try demo", action: callbacks.onTryDemo)
            demo.accessibilityIdentifier = "start.tryDemo"
            bottomBar.addArrangedSubview(demo)
        }
    }

    private func otherWays(topMargin: CGFloat) -> UIView {
        let title = ShellUI.label("Other ways to connect", size: 15, color: ShellColors.slate600)
        // The title takes the row's width; the chevron keeps its own at the trailing edge.
        title.setContentHuggingPriority(.defaultLow, for: .horizontal)
        otherWaysChevron.setContentHuggingPriority(.required, for: .horizontal)
        let toggleRow = UIStackView(arrangedSubviews: [title, otherWaysChevron])
        toggleRow.axis = .horizontal
        toggleRow.alignment = .center
        toggleRow.isUserInteractionEnabled = false
        toggleRow.translatesAutoresizingMaskIntoConstraints = false
        otherWaysToggle.addSubview(toggleRow)
        NSLayoutConstraint.activate([
            otherWaysToggle.heightAnchor.constraint(equalToConstant: 56),
            toggleRow.leadingAnchor.constraint(equalTo: otherWaysToggle.leadingAnchor, constant: 16),
            toggleRow.trailingAnchor.constraint(equalTo: otherWaysToggle.trailingAnchor, constant: -16),
            toggleRow.centerYAnchor.constraint(equalTo: otherWaysToggle.centerYAnchor),
        ])
        otherWaysToggle.isAccessibilityElement = true
        otherWaysToggle.accessibilityTraits = .button
        otherWaysToggle.accessibilityIdentifier = "start.otherWays"
        otherWaysToggle.addAction(UIAction { [weak self] _ in
            guard let self else { return }
            self.otherWaysOpen.toggle()
            self.applyOtherWays()
        }, for: .touchUpInside)

        otherWaysOptions.axis = .vertical
        otherWaysOptions.addArrangedSubview(ShellUI.divider())
        otherWaysOptions.addArrangedSubview(option(symbol: "link", label: "Type an address", identifier: "start.typeAddress", action: callbacks.onTypeAddress))
        otherWaysOptions.addArrangedSubview(ShellUI.divider())
        otherWaysOptions.addArrangedSubview(option(symbol: "doc.on.clipboard", label: "Paste a link", identifier: "start.pasteLink", action: callbacks.onPasteLink))

        let stack = UIStackView(arrangedSubviews: [otherWaysToggle, otherWaysOptions])
        stack.axis = .vertical
        stack.isLayoutMarginsRelativeArrangement = true
        stack.directionalLayoutMargins = NSDirectionalEdgeInsets(top: topMargin, leading: 0, bottom: 0, trailing: 0)
        applyOtherWays()
        return stack
    }

    private func applyOtherWays() {
        otherWaysOptions.isHidden = !otherWaysOpen
        otherWaysChevron.transform = otherWaysOpen ? CGAffineTransform(rotationAngle: .pi) : .identity
        otherWaysToggle.accessibilityLabel = "Other ways to connect, \(otherWaysOpen ? "expanded" : "collapsed")"
    }

    private func option(symbol: String, label: String, identifier: String, action: @escaping () -> Void) -> UIView {
        let control = UIControl()
        let icon = ShellUI.symbol(symbol, size: 17, color: ShellColors.slate500)
        let text = ShellUI.label(label, size: 15)
        let row = UIStackView(arrangedSubviews: [icon, text])
        row.axis = .horizontal
        row.alignment = .center
        row.spacing = 12
        row.isUserInteractionEnabled = false
        row.translatesAutoresizingMaskIntoConstraints = false
        control.addSubview(row)
        NSLayoutConstraint.activate([
            control.heightAnchor.constraint(greaterThanOrEqualToConstant: 56),
            icon.widthAnchor.constraint(equalToConstant: 20),
            row.leadingAnchor.constraint(equalTo: control.leadingAnchor, constant: 16),
            row.trailingAnchor.constraint(lessThanOrEqualTo: control.trailingAnchor, constant: -16),
            row.centerYAnchor.constraint(equalTo: control.centerYAnchor),
        ])
        control.isAccessibilityElement = true
        control.accessibilityTraits = .button
        control.accessibilityLabel = label
        control.accessibilityIdentifier = identifier
        control.addAction(UIAction { _ in action() }, for: .touchUpInside)
        return control
    }

    /// The bottom bar: Scan, then (outside Switch node) Try demo under it, in both states (REQ-001); for a computer found
    /// on the VPN that stands alone, Connect and Scan a code instead, and Your nodes when asked. Asked and still looking,
    /// only Scan. Filled by `renderAddedNode`.
    private func footer() -> UIView {
        bottomBar.axis = .vertical
        bottomBar.spacing = 4
        bottomBar.isLayoutMarginsRelativeArrangement = true
        bottomBar.directionalLayoutMargins = NSDirectionalEdgeInsets(top: 12, leading: 16, bottom: 8, trailing: 16)
        return bottomBar
    }
}
