import { existsSync } from "node:fs";
import { join } from "node:path";
import { prefetchDNS } from "react-dom";
import { BotaoSom, type AudioLocal } from "./botao-som";

const AUDIO_LOCAL: AudioLocal | null = existsSync(join(process.cwd(), "public/nossa.mp3"))
  ? { src: "/nossa.mp3", type: "audio/mpeg" }
  : existsSync(join(process.cwd(), "public/som.m4a"))
    ? { src: "/som.m4a", type: "audio/mp4" }
    : existsSync(join(process.cwd(), "public/som.mp3"))
      ? { src: "/som.mp3", type: "audio/mpeg" }
      : existsSync(join(process.cwd(), "public/som.webm"))
        ? { src: "/som.webm", type: "audio/webm" }
        : null;

export default function Home() {
  if (!AUDIO_LOCAL) {
    prefetchDNS("https://www.youtube.com");
    prefetchDNS("https://s.ytimg.com");
  }

  return (
    <main>
      <BotaoSom audioLocal={AUDIO_LOCAL} />
    </main>
  );
}
