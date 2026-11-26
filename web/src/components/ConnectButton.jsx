import { Wallet } from "lucide-react";
import { useWallet } from "../lib/hooks";
import { connectWallet } from "../lib/ui";
import Spinner from "./ui/Spinner";

export default function ConnectButton({ size = "md", className = "" }) {
  const { connecting } = useWallet();
  return (
    <button
      type="button"
      onClick={connectWallet}
      disabled={connecting}
      className={`btn btn-primary ${size === "sm" ? "btn-sm" : size === "lg" ? "btn-lg" : ""} ${className}`}
    >
      {connecting ? <Spinner /> : <Wallet className="size-4" aria-hidden />}
      {connecting ? "Connecting…" : "Connect MetaMask"}
    </button>
  );
}
