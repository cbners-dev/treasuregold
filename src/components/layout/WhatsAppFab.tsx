import Link from "next/link";
import { MessageCircle } from "lucide-react";

export function WhatsAppFab({ number, message }: { number: string; message: string }) {
  return (
    <Link
      href={`https://wa.me/${number.replace(/\D/g, "").replace(/^0/, "234")}?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-5 right-5 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#1f8f4e] text-white shadow-[0_12px_30px_-8px_rgba(31,143,78,0.7)] transition hover:scale-105 hover:bg-[#187a41] focus-visible:outline-gold sm:bottom-7 sm:right-7"
      aria-label="Chat with Treasure-Gold Academy on WhatsApp"
      title="Chat on WhatsApp"
    >
      <MessageCircle className="h-6 w-6" aria-hidden="true" />
    </Link>
  );
}
