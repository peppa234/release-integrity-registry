import { useEffect, useRef, useState } from "react";
import "./App.css";

import {
  connectWallet,
  getConnectedWallet,
  isCorrectNetwork,
} from "./contract";

function Icon({ name, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  const icons = {
    shield: (
      <>
        <path d="M12 3l7 3v5c0 4.6-2.9 8.2-7 10-4.1-1.8-7-5.4-7-10V6l7-3z" />
        <path d="M9.5 12l1.7 1.7 3.4-3.4" />
      </>
    ),

    upload: (
      <>
        <path d="M12 16V4" />
        <path d="M7 9l5-5 5 5" />
        <path d="M5 20h14" />
      </>
    ),

    check: <path d="M5 12l4 4L19 6" />,

    copy: (
      <>
        <rect x="9" y="9" width="10" height="10" rx="2" />
        <path d="M15 9V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
      </>
    ),

    plus: (
      <>
        <path d="M12 5v14" />
        <path d="M5 12h14" />
      </>
    ),

    x: (
      <>
        <path d="M6 6l12 12" />
        <path d="M18 6L6 18" />
      </>
    ),

    warning: (
      <>
        <path d="M12 3l10 18H2L12 3z" />
        <path d="M12 9v4" />
        <path d="M12 17h.01" />
      </>
    ),

    wallet: (
      <>
        <path d="M4 7h15a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h13" />
        <path d="M16 13h4" />
      </>
    ),
  };

  return <svg {...common}>{icons[name]}</svg>;
}

function StatusBadge({ status }) {
  const labels = {
    proposed: "Proposed",
    approved: "Approved",
    revoked: "Revoked",
  };

  return (
    <span className={`status-badge status-${status}`}>
      {labels[status] || status}
    </span>
  );
}

function App() {
  const fileInputRef = useRef(null);

  const [account, setAccount] = useState(null);

  const [network, setNetwork] = useState({
    connected: false,
    name: "Hardhat Local",
  });

  const [walletError, setWalletError] = useState("");

  const [file, setFile] = useState(null);
  const [hash, setHash] = useState("");
  const [hashing, setHashing] = useState(false);

  const [verificationState, setVerificationState] = useState("idle");
  const [verificationResult, setVerificationResult] = useState(null);
  const [verificationError, setVerificationError] = useState("");

  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    initializeWallet();

    if (!window.ethereum) {
      return undefined;
    }

    const handleAccountsChanged = (accounts) => {
      setAccount(accounts?.[0] || null);
      initializeWallet();
    };

    const handleChainChanged = () => {
      initializeWallet();
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum.removeListener(
        "accountsChanged",
        handleAccountsChanged
      );

      window.ethereum.removeListener(
        "chainChanged",
        handleChainChanged
      );
    };
  }, []);

  async function initializeWallet() {
    try {
      const wallet = await getConnectedWallet();

      if (wallet) {
        setAccount(wallet.address);

        const correctNetwork = await isCorrectNetwork();

        setNetwork({
          connected: true,
          name: correctNetwork ? "Hardhat Local" : "Wrong Network",
        });
      } else {
        setAccount(null);

        setNetwork({
          connected: false,
          name: "Hardhat Local",
        });
      }
    } catch (error) {
      console.error("Wallet initialization failed:", error);

      setAccount(null);

      setNetwork({
        connected: false,
        name: "Hardhat Local",
      });
    }
  }

  async function handleConnectWallet() {
    setWalletError("");

    try {
      const wallet = await connectWallet();

      setAccount(wallet.address);

      const correctNetwork = await isCorrectNetwork();

      setNetwork({
        connected: true,
        name: correctNetwork ? "Hardhat Local" : "Wrong Network",
      });
    } catch (error) {
      console.error("Wallet connection failed:", error);

      setWalletError(
        error.message || "Unable to connect wallet."
      );
    }
  }

  function handleBrowse() {
    fileInputRef.current?.click();
  }

  async function handleFile(fileToHash) {
    if (!fileToHash) {
      return;
    }

    setFile(fileToHash);
    setHash("");
    setVerificationState("hashing");
    setVerificationResult(null);
    setVerificationError("");
    setHashing(true);

    try {
      const buffer = await fileToHash.arrayBuffer();

      const digest = await crypto.subtle.digest(
        "SHA-256",
        buffer
      );

      const hashArray = Array.from(new Uint8Array(digest));

      const hashHex = hashArray
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");

      setHash(hashHex);
      setHashing(false);

      await checkRegistry(hashHex);
    } catch (error) {
      console.error("Hash calculation failed:", error);

      setHashing(false);
      setVerificationState("error");

      setVerificationError(
        "We could not calculate the file fingerprint. Please try again."
      );
    }
  }

  async function checkRegistry(fileHash) {
    /*
     * The Solidity contract is not implemented yet.
     *
     * We intentionally do not call a guessed contract function here.
     * Once Aicha implements the ReleaseRegistry contract, this function
     * will be connected to the real contract lookup.
     *
     * For now, the calculated SHA-256 is displayed and the result is
     * marked as unknown because no live registry lookup is available.
     */

    setVerificationState("checking");
    setVerificationError("");

    await new Promise((resolve) => setTimeout(resolve, 400));

    setVerificationResult({
      status: "unknown",
      hash: fileHash,
    });

    setVerificationState("unknown");
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragActive(false);

    const droppedFile = event.dataTransfer.files?.[0];

    if (droppedFile) {
      handleFile(droppedFile);
    }
  }

  function handleDragOver(event) {
    event.preventDefault();
    setDragActive(true);
  }

  function handleDragLeave(event) {
    event.preventDefault();
    setDragActive(false);
  }

  function handleFileInput(event) {
    const selectedFile = event.target.files?.[0];

    if (selectedFile) {
      handleFile(selectedFile);
    }
  }

  function resetVerification() {
    setFile(null);
    setHash("");
    setVerificationState("idle");
    setVerificationResult(null);
    setVerificationError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function copyHash() {
    if (!hash) {
      return;
    }

    try {
      await navigator.clipboard.writeText(hash);
    } catch (error) {
      console.error("Unable to copy hash:", error);
    }
  }

  function scrollToSection(id) {
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  return (
    <div className="app-shell">
      {/* =========================
          NAVIGATION
      ========================== */}

      <header className="navbar">
        <div className="navbar-inner">
          <button
            className="brand"
            onClick={() => scrollToSection("check")}
            type="button"
          >
            <span className="brand-icon">
              <Icon name="shield" size={20} />
            </span>

            <span>
              <strong>RIR</strong>
              <small>Release Integrity Registry</small>
            </span>
          </button>

          <nav className="nav-links">
            <button
              onClick={() => scrollToSection("check")}
              type="button"
            >
              Check Release
            </button>

            <button
              onClick={() => scrollToSection("maintainer")}
              type="button"
            >
              Maintainer
            </button>

            <button
              onClick={() => scrollToSection("admin")}
              type="button"
            >
              Admin
            </button>
          </nav>

          <div className="navbar-actions">
            <div className="network-pill">
              <span
                className={`status-dot ${
                  network.connected && network.name === "Hardhat Local"
                    ? "online"
                    : network.name === "Wrong Network"
                      ? "danger"
                      : "offline"
                }`}
              />

              {network.name}
            </div>

            <button
              className="wallet-button"
              onClick={handleConnectWallet}
              type="button"
            >
              <Icon name="wallet" size={16} />

              {account
                ? `${account.slice(0, 6)}...${account.slice(-4)}`
                : "Connect Wallet"}
            </button>
          </div>
        </div>

        {walletError && (
          <div className="navbar-error">
            {walletError}
          </div>
        )}
      </header>

      <main>
        {/* =========================
            SECTION 1 — CHECK
        ========================== */}

        <section
          id="check"
          className="section check-section"
        >
          <div className="section-container check-layout">
            <div className="check-intro">
              <div className="eyebrow">
                <Icon name="shield" size={13} />
                SHA-256 / Browser-side verification
              </div>

              <h1>
                Verify your
                <br />
                software release.
              </h1>

              <p className="hero-description">
                Check a downloaded file against the Release Integrity
                Registry. Its fingerprint is calculated in your browser;
                the file itself is never uploaded.
              </p>

              <div className="verification-steps">
                <div className="step">
                  <span>1</span>
                  <strong>Choose a file</strong>
                </div>

                <span className="step-separator">/</span>

                <div className="step">
                  <span>2</span>
                  <strong>Calculate SHA-256</strong>
                </div>

                <span className="step-separator">/</span>

                <div className="step">
                  <span>3</span>
                  <strong>Check registry</strong>
                </div>
              </div>

              <div className="privacy-note">
                <Icon name="shield" size={14} />

                <span>
                  Your file never leaves your device. Only its SHA-256
                  fingerprint is checked.
                </span>
              </div>
            </div>

            <div className="check-card card">
              <div className="card-header">
                <div>
                  <h2>Check a release</h2>
                  <p>
                    Select the file you downloaded to begin.
                  </p>
                </div>

                <div className="network-pill small">
                  <span
                    className={`status-dot ${
                      network.connected &&
                      network.name === "Hardhat Local"
                        ? "online"
                        : "offline"
                    }`}
                  />

                  Hardhat Local
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                className="hidden-input"
                onChange={handleFileInput}
              />

              {!file ? (
                <div
                  className={`drop-zone ${
                    dragActive ? "drag-active" : ""
                  }`}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={handleBrowse}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" ||
                      event.key === " "
                    ) {
                      handleBrowse();
                    }
                  }}
                >
                  <div className="upload-icon">
                    <Icon name="upload" size={23} />
                  </div>

                  <strong>Drop your file here</strong>

                  <span>
                    or choose a file from your device
                  </span>

                  <button
                    className="primary-button browse-button"
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      handleBrowse();
                    }}
                  >
                    Browse files
                  </button>
                </div>
              ) : (
                <div className="selected-file">
                  <div className="selected-file-header">
                    <div>
                      <span className="file-label">
                        Selected file
                      </span>

                      <h3>{file.name}</h3>
                    </div>

                    <button
                      className="icon-button"
                      type="button"
                      onClick={resetVerification}
                      aria-label="Remove file"
                    >
                      <Icon name="x" size={18} />
                    </button>
                  </div>

                  <div className="file-meta">
                    <span>
                      {(file.size / 1024).toFixed(1)} KB
                    </span>

                    {hashing && (
                      <span className="processing">
                        Calculating SHA-256...
                      </span>
                    )}

                    {verificationState === "checking" && (
                      <span className="processing">
                        Checking registry...
                      </span>
                    )}
                  </div>

                  {hash && (
                    <div className="hash-box">
                      <div>
                        <span>SHA-256</span>
                        <code>{hash}</code>
                      </div>

                      <button
                        className="copy-button"
                        type="button"
                        onClick={copyHash}
                      >
                        <Icon name="copy" size={14} />
                        Copy hash
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="card-footer">
                <span>
                  The registry needs to be connected to a local
                  Hardhat node to perform a live lookup.
                </span>

                <span className="connection-warning">
                  <span className="status-dot warning" />
                  Registry adapter
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* =========================
            SECTION 2 — RESULT
        ========================== */}

        <section
          id="results"
          className="section result-section"
        >
          <div className="section-container">
            <div className="result-reference card">
              <div className="result-reference-header">
                <div>
                  <span className="eyebrow plain">
                    Outcome reference
                  </span>

                  <h2>What a registry result means</h2>
                </div>

                <div className="result-tabs">
                  <span className="result-tab genuine">
                    Genuine
                  </span>

                  <span className="result-tab unknown">
                    Unknown
                  </span>

                  <span className="result-tab revoked">
                    Revoked
                  </span>
                </div>
              </div>

              <div className="result-content">
                {verificationState === "idle" && (
                  <ResultPreview />
                )}

                {verificationState === "hashing" && (
                  <LoadingResult
                    title="Calculating fingerprint..."
                    message="Your file is being processed locally in the browser."
                  />
                )}

                {verificationState === "checking" && (
                  <LoadingResult
                    title="Checking the registry..."
                    message="Looking for the SHA-256 fingerprint on the local blockchain."
                  />
                )}

                {verificationState === "error" && (
                  <ErrorResult message={verificationError} />
                )}

                {verificationState === "genuine" && (
                  <ResultCard
                    type="genuine"
                    result={verificationResult}
                    hash={hash}
                    onCopy={copyHash}
                  />
                )}

                {verificationState === "approved" && (
                  <ResultCard
                    type="genuine"
                    result={verificationResult}
                    hash={hash}
                    onCopy={copyHash}
                  />
                )}

                {verificationState === "revoked" && (
                  <ResultCard
                    type="revoked"
                    result={verificationResult}
                    hash={hash}
                    onCopy={copyHash}
                  />
                )}

                {verificationState === "unknown" && (
                  <ResultCard
                    type="unknown"
                    result={verificationResult}
                    hash={hash}
                    onCopy={copyHash}
                  />
                )}
              </div>

              <p className="reference-footnote">
                Outcome reference is illustrative. A live result
                requires a deployed local contract connection.
              </p>
            </div>
          </div>
        </section>

        {/* =========================
            SECTION 3 — MAINTAINER
        ========================== */}

        <section
          id="maintainer"
          className="section dashboard-section"
        >
          <div className="section-container">
            <div className="dashboard-heading">
              <div>
                <span className="eyebrow plain">
                  Release operations
                </span>

                <h2>Maintainer Dashboard</h2>

                <p>
                  Publish and manage software releases registered on
                  the blockchain.
                </p>
              </div>

              <div className="wallet-role-card">
                <span>Connected wallet</span>

                <strong>
                  {account
                    ? `${account.slice(0, 6)}...${account.slice(-4)}`
                    : "0x71C4...A92F"}
                </strong>

                <span className="role-badge">
                  Maintainer
                </span>
              </div>
            </div>

            <div className="maintainer-grid">
              <div className="publish-card card">
                <h3>Publish a release</h3>

                <p>
                  Register the exact fingerprint users will verify.
                </p>

                <form
                  onSubmit={(event) => {
                    event.preventDefault();

                    alert(
                      "Publish logic will be connected to the contract after the contract ABI is wired."
                    );
                  }}
                >
                  <label>
                    Version
                    <input placeholder="v1.2" />
                  </label>

                  <label>
                    SHA-256 fingerprint
                    <input
                      placeholder="Enter release fingerprint"
                      value=""
                      readOnly
                    />
                  </label>

                  <label>
                    Git commit
                    <input placeholder="8f72a1c" />
                  </label>

                  <label>
                    Download link
                    <input placeholder="https://..." />
                  </label>

                  <p className="helper-text">
                    The fingerprint identifies the exact file users
                    will verify. Approved releases require a second
                    maintainer's approval.
                  </p>

                  <div className="transaction-note">
                    Publishing creates a blockchain transaction and
                    requires confirmation in MetaMask.
                  </div>

                  <button
                    className="primary-button full"
                    type="submit"
                  >
                    Publish Release
                  </button>
                </form>
              </div>

              <div className="release-history card">
                <div className="release-history-header">
                  <div>
                    <h3>Release history</h3>

                    <p>
                      Recent registry entries and required actions.
                    </p>
                  </div>

                  <span className="local-data">
                    Local demonstration data
                  </span>
                </div>

                <ReleaseRow
                  version="v1.2"
                  status="proposed"
                  publisher="0x71C4...A92F"
                  commit="8f72a1c"
                  date="Nov 30, 2026"
                  action="Awaiting approval"
                  message="A second maintainer must approve this release before it is considered Genuine. You cannot approve your own release."
                />

                <ReleaseRow
                  version="v1.1"
                  status="approved"
                  publisher="0x82A1...BB13"
                  commit="32ac91e"
                  date="Nov 28, 2026"
                  action="Revoke"
                />
              </div>
            </div>
          </div>
        </section>

        {/* =========================
            SECTION 4 — ADMIN
        ========================== */}

        <section
          id="admin"
          className="section dashboard-section admin-section"
        >
          <div className="section-container">
            <div className="dashboard-heading">
              <div>
                <span className="eyebrow plain">
                  Access control
                </span>

                <h2>Admin Dashboard</h2>

                <p>
                  Manage the maintainers authorized to publish and
                  manage releases.
                </p>
              </div>

              <div className="wallet-role-card">
                <span>Connected wallet</span>

                <strong>
                  {account
                    ? `${account.slice(0, 6)}...${account.slice(-4)}`
                    : "0x1234...ABCD"}
                </strong>

                <span className="admin-role-badge">
                  Administrator
                </span>
              </div>
            </div>

            <div className="admin-grid">
              <div className="maintainers-card card">
                <div className="maintainers-header">
                  <div>
                    <h3>Maintainers</h3>
                    <p>
                      Wallets currently authorized by the registry.
                    </p>
                  </div>

                  <span className="active-count">
                    2 active
                  </span>
                </div>

                <MaintainerRow address="0x71C4...A92F" />
                <MaintainerRow address="0x82A1...BB13" />
              </div>

              <div className="add-maintainer-card card">
                <div className="add-header">
                  <div>
                    <span className="eyebrow plain">
                      Administrator action
                    </span>

                    <h3>Add maintainer</h3>
                  </div>

                  <span className="add-icon">
                    <Icon name="plus" size={18} />
                  </span>
                </div>

                <label>
                  Wallet address
                  <input placeholder="0x..." />
                </label>

                <p className="helper-text">
                  Enter the Ethereum wallet address that should be
                  authorized as a maintainer.
                </p>

                <div className="transaction-note">
                  This change requires a MetaMask transaction
                  confirmation on Hardhat Local.
                </div>

                <button
                  className="primary-button full"
                  type="button"
                  onClick={() =>
                    alert(
                      "Admin transaction logic will be connected to the contract."
                    )
                  }
                >
                  Add Maintainer
                </button>
              </div>
            </div>

            <div className="admin-status-grid">
              <div className="system-alert">
                <span className="status-dot warning" />

                <div>
                  <strong>MetaMask status</strong>

                  <p>
                    {account
                      ? "MetaMask is connected."
                      : "MetaMask not detected or not connected."}
                  </p>
                </div>
              </div>

              <div className="system-alert danger-alert">
                <span className="status-dot danger" />

                <div>
                  <strong>Network</strong>

                  <p>
                    {network.connected &&
                    network.name === "Hardhat Local"
                      ? "Connected to Hardhat Local."
                      : "Connect MetaMask to Hardhat Local before submitting administrator changes."}
                  </p>
                </div>
              </div>
            </div>

            <p className="admin-footnote">
              Role controls in this prototype illustrate the
              interface. The smart contract is responsible for
              enforcing authorization.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

function ResultPreview() {
  return (
    <div className="result-card genuine-result">
      <div className="result-icon">
        <Icon name="check" size={20} />
      </div>

      <div className="result-main">
        <div className="result-title-row">
          <h3>Genuine</h3>

          <StatusBadge status="approved" />
        </div>

        <p>
          This release matches an approved fingerprint in the
          registry.
        </p>

        <strong className="result-message">
          Verified release. A second maintainer approved this
          fingerprint.
        </strong>

        <div className="result-details">
          <div>
            <span>Version</span>
            <strong>v1.2</strong>
          </div>

          <div>
            <span>Git commit</span>
            <strong>8f72a1c</strong>
          </div>

          <div className="hash-detail">
            <span>SHA-256</span>
            <strong>9f2a7b3c...e81d</strong>
          </div>

          <button
            type="button"
            className="copy-button"
          >
            <Icon name="copy" size={14} />
            Copy hash
          </button>
        </div>
      </div>
    </div>
  );
}

function LoadingResult({ title, message }) {
  return (
    <div className="loading-result">
      <div className="spinner" />

      <h3>{title}</h3>
      <p>{message}</p>
    </div>
  );
}

function ErrorResult({ message }) {
  return (
    <div className="error-result">
      <div className="error-icon">
        <Icon name="warning" size={20} />
      </div>

      <div>
        <h3>Verification failed</h3>
        <p>{message}</p>
      </div>
    </div>
  );
}

function ResultCard({
  type,
  result,
  hash,
  onCopy,
}) {
  const data = {
    genuine: {
      title: "Genuine",
      description:
        "This release matches an approved fingerprint in the registry.",
      message:
        "Verified release. A second maintainer approved this fingerprint.",
      version: result?.version || "v1.2",
      commit: result?.commit || "8f72a1c",
    },

    unknown: {
      title: "Unknown",
      description:
        "This file's fingerprint was not found in the registry.",
      message:
        "The release has not been registered. Its authenticity cannot be verified by this registry.",
      version: result?.version || "—",
      commit: result?.commit || "—",
    },

    revoked: {
      title: "Revoked",
      description:
        "This release was previously registered but has been revoked.",
      message: "Do not use this release.",
      version: result?.version || "v1.1",
      commit: result?.commit || "32ac91e",
    },
  }[type];

  return (
    <div className={`result-card ${type}-result`}>
      <div className="result-icon">
        {type === "genuine" ? (
          <Icon name="check" size={20} />
        ) : (
          <Icon name="warning" size={20} />
        )}
      </div>

      <div className="result-main">
        <div className="result-title-row">
          <h3>{data.title}</h3>

          {type === "genuine" && (
            <StatusBadge status="approved" />
          )}
        </div>

        <p>{data.description}</p>

        <strong className="result-message">
          {data.message}
        </strong>

        <div className="result-details">
          <div>
            <span>Version</span>
            <strong>{data.version}</strong>
          </div>

          <div>
            <span>Git commit</span>
            <strong>{data.commit}</strong>
          </div>

          <div className="hash-detail">
            <span>SHA-256</span>

            <strong>
              {hash
                ? `${hash.slice(0, 8)}...${hash.slice(-4)}`
                : "—"}
            </strong>
          </div>

          {hash && (
            <button
              type="button"
              className="copy-button"
              onClick={onCopy}
            >
              <Icon name="copy" size={14} />
              Copy hash
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ReleaseRow({
  version,
  status,
  publisher,
  commit,
  date,
  action,
  message,
}) {
  return (
    <div className="release-row">
      <div className="release-row-main">
        <div className="release-version">
          <strong>{version}</strong>

          <StatusBadge status={status} />
        </div>

        <p>
          Published by {publisher} / Commit {commit}
        </p>

        <small>{date}</small>
      </div>

      <div className="release-action">
        <button
          className={
            status === "approved"
              ? "danger-button"
              : "secondary-button"
          }
          type="button"
        >
          {action}
        </button>
      </div>

      {message && (
        <div className="release-message">
          {message}
        </div>
      )}
    </div>
  );
}

function MaintainerRow({ address }) {
  return (
    <div className="maintainer-row">
      <div>
        <strong>{address}</strong>

        <span>
          Maintainer
          <span className="separator">•</span>
          <span className="active-text">Active</span>
        </span>
      </div>

      <button
        className="danger-button"
        type="button"
      >
        Remove
      </button>
    </div>
  );
}

export default App;