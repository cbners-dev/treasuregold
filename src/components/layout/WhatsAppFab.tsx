import Link from "next/link";
import { MessageCircle } from "lucide-react";

export function WhatsAppFab({ number, message }: { number: string; message: string }) {
  return (
    <Link
      href={`https://wa.me/${number.replace(/\D/g, "").replace(/^0/, "234")}?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noopener noreferrer"
      className="group fixed bottom-5 right-4 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#1f8f4e] text-white shadow-[0_12px_30px_-8px_rgba(31,143,78,0.7)] transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:bg-[#187a41] focus-visible:outline-gold sm:bottom-7 sm:right-7 sm:h-14 sm:w-14"
      aria-label="Chat with Treasure-Gold Academy on WhatsApp"
      title="Chat on WhatsApp"
    >
      <span className="absolute inset-0 -z-10 rounded-full bg-[#1f8f4e] opacity-60 motion-safe:animate-pulse-ring" aria-hidden="true" />
      <MessageCircle className="h-6 w-6 transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110" aria-hidden="true" />
    </Link>
  );
}
