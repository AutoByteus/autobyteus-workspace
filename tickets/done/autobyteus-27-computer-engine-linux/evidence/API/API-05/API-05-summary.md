# API-05 summary: the card's Install of the real package on nine host states (AC-006 live; UC-002, REQ-002)
# Made from each state's API-05-<state>.json and .log (ext 4230519, core 4be598cbff, Node 22.23.2, 2026-12-12). One built node per state, inside probes/api-e2e/host-state-ns.sh <facts>.

## ex1-ubuntu-no-qemu
- ns-facts: uid=1000 kvm=ok qemu-system-x86_64=no qemu-img=no ssh=yes qemu-version="" os=ubuntu/debian
- vitest: 1 passed (1); exit 0
- card (Install and Install again): state failed, failureMessage == design text: True; settled in 536 / 554 ms
- failureMessage: The Computer Engine needs QEMU (qemu-system-x86_64 and qemu-img in /usr/bin). Run: sudo apt install --no-install-recommends qemu-system-x86 qemu-utils, and Install again.
- create_computer: COMPUTER_ENGINE_UNAVAILABLE: The Computer Engine failed: The Computer Engine needs QEMU (qemu-system-x86_64 and qemu-img in /usr/bin). Run: sudo apt install --no-install-recommends qemu-system-x86 qemu-utils, and Install again. Install it again in Settings → Extensions.
- extension folder: ['computer-engine/', 'computer-engine/data/', 'computer-engine/extension.log']; vm folder: []; HOME lima: []; Lima/QEMU processes: []; records: 0; host docker calls: []

## ex2-debian-denied-no-qemu-no-ssh
- ns-facts: uid=1000 kvm=denied qemu-system-x86_64=no qemu-img=no ssh=no qemu-version="" os=debian/
- vitest: 1 passed (1); exit 0
- card (Install and Install again): state failed, failureMessage == design text: True; settled in 543 / 563 ms
- failureMessage: The Computer Engine needs access to /dev/kvm, QEMU (qemu-system-x86_64 and qemu-img in /usr/bin) and the OpenSSH client (ssh). Run: sudo apt install --no-install-recommends qemu-system-x86 qemu-utils openssh-client && sudo usermod -aG kvm $USER, then log out and back in, and Install again.
- create_computer: COMPUTER_ENGINE_UNAVAILABLE: The Computer Engine failed: The Computer Engine needs access to /dev/kvm, QEMU (qemu-system-x86_64 and qemu-img in /usr/bin) and the OpenSSH client (ssh). Run: sudo apt install --no-install-recommends qemu-system-x86 qemu-utils openssh-client && sudo usermod -aG kvm $USER, then log out and back in, and Install again. Install it again in Settings → Extensions.
- extension folder: ['computer-engine/', 'computer-engine/data/', 'computer-engine/extension.log']; vm folder: []; HOME lima: []; Lima/QEMU processes: []; records: 0; host docker calls: []

## ex3-qemu-4.2.1-denied
- ns-facts: uid=1000 kvm=denied qemu-system-x86_64=yes qemu-img=yes ssh=yes qemu-version="QEMU emulator version 4.2.1 (Debian 1:4.2.1+dfsg-2ubuntu6)" os=ubuntu/debian
- vitest: 1 passed (1); exit 0
- card (Install and Install again): state failed, failureMessage == design text: True; settled in 535 / 537 ms
- failureMessage: The Computer Engine needs access to /dev/kvm and QEMU 6.2 or newer (this computer has 4.2.1). Update to a release of your distribution with QEMU 6.2 or newer (for example Ubuntu 22.04, Debian 12 or Fedora 36); then run: sudo usermod -aG kvm $USER, then log out and back in, and Install again.
- create_computer: COMPUTER_ENGINE_UNAVAILABLE: The Computer Engine failed: The Computer Engine needs access to /dev/kvm and QEMU 6.2 or newer (this computer has 4.2.1). Update to a release of your distribution with QEMU 6.2 or newer (for example Ubuntu 22.04, Debian 12 or Fedora 36); then run: sudo usermod -aG kvm $USER, then log out and back in, and Install again. Install it again in Settings → Extensions.
- extension folder: ['computer-engine/', 'computer-engine/data/', 'computer-engine/extension.log']; vm folder: []; HOME lima: []; Lima/QEMU processes: []; records: 0; host docker calls: []

## ex4-fedora-absent-no-qemu
- ns-facts: uid=1000 kvm=absent qemu-system-x86_64=no qemu-img=no ssh=yes qemu-version="" os=fedora/
- vitest: 1 passed (1); exit 0
- card (Install and Install again): state failed, failureMessage == design text: True; settled in 531 / 542 ms
- failureMessage: The Computer Engine needs hardware virtualization (/dev/kvm is missing) and QEMU (qemu-system-x86_64 and qemu-img in /usr/bin). Turn on virtualization (Intel VT-x or AMD-V) in this computer's firmware settings; then run: sudo dnf install qemu-system-x86-core qemu-img, and Install again.
- create_computer: COMPUTER_ENGINE_UNAVAILABLE: The Computer Engine failed: The Computer Engine needs hardware virtualization (/dev/kvm is missing) and QEMU (qemu-system-x86_64 and qemu-img in /usr/bin). Turn on virtualization (Intel VT-x or AMD-V) in this computer's firmware settings; then run: sudo dnf install qemu-system-x86-core qemu-img, and Install again. Install it again in Settings → Extensions.
- extension folder: ['computer-engine/', 'computer-engine/data/', 'computer-engine/extension.log']; vm folder: []; HOME lima: []; Lima/QEMU processes: []; records: 0; host docker calls: []

## ex5-opensuse-no-qemu-no-ssh
- ns-facts: uid=1000 kvm=ok qemu-system-x86_64=no qemu-img=no ssh=no qemu-version="" os=opensuse-tumbleweed/opensuse suse
- vitest: 1 passed (1); exit 0
- card (Install and Install again): state failed, failureMessage == design text: True; settled in 528 / 569 ms
- failureMessage: The Computer Engine needs QEMU (qemu-system-x86_64 and qemu-img in /usr/bin) and the OpenSSH client (ssh). Install QEMU (qemu-system-x86_64 and qemu-img) and the OpenSSH client with your distribution's packages, and Install again.
- create_computer: COMPUTER_ENGINE_UNAVAILABLE: The Computer Engine failed: The Computer Engine needs QEMU (qemu-system-x86_64 and qemu-img in /usr/bin) and the OpenSSH client (ssh). Install QEMU (qemu-system-x86_64 and qemu-img) and the OpenSSH client with your distribution's packages, and Install again. Install it again in Settings → Extensions.
- extension folder: ['computer-engine/', 'computer-engine/data/', 'computer-engine/extension.log']; vm folder: []; HOME lima: []; Lima/QEMU processes: []; records: 0; host docker calls: []

## ex6-arch-no-ssh
- ns-facts: uid=1000 kvm=ok qemu-system-x86_64=yes qemu-img=yes ssh=no qemu-version="QEMU emulator version 10.2.1 (Debian 1:10.2.1+ds-1ubuntu3.4)" os=arch/
- vitest: 1 passed (1); exit 0
- card (Install and Install again): state failed, failureMessage == design text: True; settled in 538 / 542 ms
- failureMessage: The Computer Engine needs the OpenSSH client (ssh). Run: sudo pacman -S openssh, and Install again.
- create_computer: COMPUTER_ENGINE_UNAVAILABLE: The Computer Engine failed: The Computer Engine needs the OpenSSH client (ssh). Run: sudo pacman -S openssh, and Install again. Install it again in Settings → Extensions.
- extension folder: ['computer-engine/', 'computer-engine/data/', 'computer-engine/extension.log']; vm folder: []; HOME lima: []; Lima/QEMU processes: []; records: 0; host docker calls: []

## kvm-denied
- ns-facts: uid=1000 kvm=denied qemu-system-x86_64=yes qemu-img=yes ssh=yes qemu-version="QEMU emulator version 10.2.1 (Debian 1:10.2.1+ds-1ubuntu3.4)" os=ubuntu/debian
- vitest: 1 passed (1); exit 0
- card (Install and Install again): state failed, failureMessage == design text: True; settled in 539 / 556 ms
- failureMessage: The Computer Engine needs access to /dev/kvm. Run: sudo usermod -aG kvm $USER, then log out and back in, and Install again.
- create_computer: COMPUTER_ENGINE_UNAVAILABLE: The Computer Engine failed: The Computer Engine needs access to /dev/kvm. Run: sudo usermod -aG kvm $USER, then log out and back in, and Install again. Install it again in Settings → Extensions.
- extension folder: ['computer-engine/', 'computer-engine/data/', 'computer-engine/extension.log']; vm folder: []; HOME lima: []; Lima/QEMU processes: []; records: 0; host docker calls: []

## kvm-absent
- ns-facts: uid=1000 kvm=absent qemu-system-x86_64=yes qemu-img=yes ssh=yes qemu-version="QEMU emulator version 10.2.1 (Debian 1:10.2.1+ds-1ubuntu3.4)" os=ubuntu/debian
- vitest: 1 passed (1); exit 0
- card (Install and Install again): state failed, failureMessage == design text: True; settled in 540 / 550 ms
- failureMessage: The Computer Engine needs hardware virtualization (/dev/kvm is missing). Turn on virtualization (Intel VT-x or AMD-V) in this computer's firmware settings, and Install again.
- create_computer: COMPUTER_ENGINE_UNAVAILABLE: The Computer Engine failed: The Computer Engine needs hardware virtualization (/dev/kvm is missing). Turn on virtualization (Intel VT-x or AMD-V) in this computer's firmware settings, and Install again. Install it again in Settings → Extensions.
- extension folder: ['computer-engine/', 'computer-engine/data/', 'computer-engine/extension.log']; vm folder: []; HOME lima: []; Lima/QEMU processes: []; records: 0; host docker calls: []

## qemu-6.1.0
- ns-facts: uid=1000 kvm=ok qemu-system-x86_64=yes qemu-img=yes ssh=yes qemu-version="QEMU emulator version 6.1.0 (Debian 1:6.1.0+dfsg-2ubuntu6)" os=ubuntu/debian
- vitest: 1 passed (1); exit 0
- card (Install and Install again): state failed, failureMessage == design text: True; settled in 543 / 543 ms
- failureMessage: The Computer Engine needs QEMU 6.2 or newer (this computer has 6.1.0). Update to a release of your distribution with QEMU 6.2 or newer (for example Ubuntu 22.04, Debian 12 or Fedora 36), and Install again.
- create_computer: COMPUTER_ENGINE_UNAVAILABLE: The Computer Engine failed: The Computer Engine needs QEMU 6.2 or newer (this computer has 6.1.0). Update to a release of your distribution with QEMU 6.2 or newer (for example Ubuntu 22.04, Debian 12 or Fedora 36), and Install again. Install it again in Settings → Extensions.
- extension folder: ['computer-engine/', 'computer-engine/data/', 'computer-engine/extension.log']; vm folder: []; HOME lima: []; Lima/QEMU processes: []; records: 0; host docker calls: []
