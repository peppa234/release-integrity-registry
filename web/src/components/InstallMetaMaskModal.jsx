import { ArrowUpRight } from "lucide-react";
import { ui, useInstallModal } from "../lib/ui";
import Modal from "./ui/Modal";

export default function InstallMetaMaskModal() {
  const open = useInstallModal();
  return (
    <Modal
      open={open}
      onClose={ui.closeInstallModal}
      eyebrow="[!] // WALLET NOT FOUND"
      title="MetaMask isn't installed"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={ui.closeInstallModal}>
            Not now
          </button>
          <a
            href="https://metamask.io/download/"
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary"
            data-autofocus
          >
            Install MetaMask
            <ArrowUpRight className="size-4" aria-hidden />
          </a>
        </>
      }
    >
      <div className="space-y-3 text-[16px] leading-relaxed text-fg-2">
        <p>
          MetaMask is a free browser extension that lets you sign in with a wallet address.
          Maintainers and the admin need it to publish and approve releases.
        </p>
        <p className="text-fg">
          Just checking a file? You don't need a wallet. Checks are free and work for everyone.
        </p>
      </div>
    </Modal>
  );
}
