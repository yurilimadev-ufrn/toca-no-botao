"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";

const YOUTUBE_VIDEO_ID = "adPqRroYCNw";

interface YTPlayer {
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  playVideo: () => void;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement,
    options: {
      height: string;
      width: string;
      videoId: string;
      playerVars: Record<string, string | number>;
      events: {
        onReady: () => void;
        onStateChange: (event: { data: number }) => void;
        onError: () => void;
      };
    }
  ) => YTPlayer;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export function BotaoSom() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const ytContainerRef = useRef<HTMLDivElement>(null);
  const audioDisponivelRef = useRef(false);
  const ytPlayerRef = useRef<YTPlayer | null>(null);
  const ytProntoRef = useRef(false);
  const tocarAssimQueProntoRef = useRef(false);

  const [tocando, setTocando] = useState(false);
  const [status, setStatus] = useState("");
  const [carregarYT, setCarregarYT] = useState(false);

  const inicializarYouTube = useCallback(() => {
    const container = ytContainerRef.current;
    const YT = window.YT;
    if (!container || !YT?.Player || ytPlayerRef.current) return;

    const target = document.createElement("div");
    container.replaceChildren(target);

    ytPlayerRef.current = new YT.Player(target, {
      height: "1",
      width: "1",
      videoId: YOUTUBE_VIDEO_ID,
      playerVars: {
        autoplay: 0,
        controls: 0,
        rel: 0,
        playsinline: 1,
        origin: window.location.origin,
      },
      events: {
        onReady: () => {
          ytProntoRef.current = true;
          if (tocarAssimQueProntoRef.current) {
            tocarAssimQueProntoRef.current = false;
            ytPlayerRef.current?.seekTo(0, true);
            ytPlayerRef.current?.playVideo();
          }
        },
        onStateChange: (event) => {
          if (event.data === YT.PlayerState.PLAYING) {
            setStatus("");
            setTocando(true);
          } else if (
            event.data === YT.PlayerState.ENDED ||
            event.data === YT.PlayerState.PAUSED
          ) {
            setTocando(false);
          }
        },
        onError: () => {
          setTocando(false);
          setStatus(
            "Erro ao reproduzir pelo YouTube. Execute extrair_audio.py para gerar o arquivo local (public/som.m4a)."
          );
        },
      },
    });
  }, []);

  useEffect(() => {
    window.onYouTubeIframeAPIReady = inicializarYouTube;

    const timer = window.setTimeout(() => {
      const audio = audioRef.current;
      if (!audioDisponivelRef.current && (!audio || audio.readyState < 2)) {
        setCarregarYT(true);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      ytPlayerRef.current?.destroy();
      ytPlayerRef.current = null;
      ytProntoRef.current = false;
    };
  }, [inicializarYouTube]);

  useEffect(() => {
    if (carregarYT && window.YT?.Player) {
      inicializarYouTube();
    }
  }, [carregarYT, inicializarYouTube]);

  function tocarViaYouTube() {
    if (!ytProntoRef.current || !ytPlayerRef.current) {
      tocarAssimQueProntoRef.current = true;
      setStatus("Carregando som do YouTube...");
      setCarregarYT(true);
      return;
    }
    ytPlayerRef.current.seekTo(0, true);
    ytPlayerRef.current.playVideo();
  }

  async function tocarSom() {
    setStatus("");
    const audio = audioRef.current;

    if (audio && (audioDisponivelRef.current || audio.readyState >= 2)) {
      try {
        audio.currentTime = 0;
        await audio.play();
        setTocando(true);
        return;
      } catch {
        // Cai para o fallback do YouTube abaixo
      }
    }

    tocarViaYouTube();
  }

  return (
    <>
      <button
        type="button"
        className={tocando ? "btn-som tocando" : "btn-som"}
        aria-label="Tocar som"
        onClick={tocarSom}
      >
        TOCA AÍ!
      </button>

      <p className="status" role="status" aria-live="polite">
        {status}
      </p>

      <audio
        ref={audioRef}
        preload="auto"
        onCanPlayThrough={() => {
          audioDisponivelRef.current = true;
        }}
        onLoadedData={() => {
          audioDisponivelRef.current = true;
        }}
        onEnded={() => setTocando(false)}
      >
        <source src="/som.m4a" type="audio/mp4" />
        <source src="/som.mp3" type="audio/mpeg" />
        <source src="/som.webm" type="audio/webm" />
      </audio>

      <div ref={ytContainerRef} className="yt-player-container" aria-hidden="true" />

      {carregarYT && (
        <Script
          src="https://www.youtube.com/iframe_api"
          strategy="afterInteractive"
          onError={() => {
            setCarregarYT(false);
            setStatus(
              "Não foi possível carregar o áudio. Execute extrair_audio.py para baixar o som localmente."
            );
          }}
        />
      )}
    </>
  );
}
