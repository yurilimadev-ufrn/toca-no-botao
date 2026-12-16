"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { preconnect } from "react-dom";

const YOUTUBE_VIDEO_ID = "adPqRroYCNw";
const STORAGE_KEY_TOQUES = "toca-no-botao:toques:v1";

const FACE_BOTAO = <span className="btn-som-face">TOCA AÍ!</span>;

export interface AudioLocal {
  src: string;
  type: string;
}

interface BotaoSomProps {
  audioLocal: AudioLocal | null;
}

let toquesCache: number | null = null;
const ouvintesToques = new Set<() => void>();

function lerToquesDoStorage(): number {
  try {
    const salvo = window.localStorage.getItem(STORAGE_KEY_TOQUES);
    if (!salvo) return 0;
    const numero = Number.parseInt(salvo, 10);
    return Number.isFinite(numero) && numero >= 0 ? numero : 0;
  } catch {
    return 0;
  }
}

function obterSnapshotToques(): number {
  if (toquesCache === null) {
    toquesCache = lerToquesDoStorage();
  }
  return toquesCache;
}

function obterSnapshotServidor(): number {
  return 0;
}

function inscreverToques(callback: () => void): () => void {
  ouvintesToques.add(callback);

  const aoAlterarStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY_TOQUES || event.key === null) {
      toquesCache = lerToquesDoStorage();
      callback();
    }
  };

  window.addEventListener("storage", aoAlterarStorage);

  return () => {
    ouvintesToques.delete(callback);
    window.removeEventListener("storage", aoAlterarStorage);
  };
}

function incrementarToques(): void {
  const proximo = obterSnapshotToques() + 1;
  toquesCache = proximo;
  try {
    window.localStorage.setItem(STORAGE_KEY_TOQUES, String(proximo));
  } catch {
    // Ignora erros em modo privado ou quando o storage está indisponível
  }
  for (const ouvinte of ouvintesToques) {
    ouvinte();
  }
}

interface YTPlayer {
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  playVideo: () => void;
  getPlayerState?: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player?: new (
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
  ready?: (callback: () => void) => void;
  PlayerState: {
    UNSTARTED?: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export function BotaoSom({ audioLocal }: BotaoSomProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const ytContainerRef = useRef<HTMLDivElement>(null);
  const audioDisponivelRef = useRef(false);
  const ytPlayerRef = useRef<YTPlayer | null>(null);
  const ytProntoRef = useRef(false);
  const tocarAssimQueProntoRef = useRef(false);
  const autoplayTimerRef = useRef<number | null>(null);

  const toques = useSyncExternalStore(
    inscreverToques,
    obterSnapshotToques,
    obterSnapshotServidor
  );

  const [tocando, setTocando] = useState(false);
  const [status, setStatus] = useState("");
  const [carregarYT, setCarregarYT] = useState(false);

  const limparTimerAutoplay = useCallback(() => {
    if (autoplayTimerRef.current !== null) {
      window.clearTimeout(autoplayTimerRef.current);
      autoplayTimerRef.current = null;
    }
  }, []);

  const inicializarYouTube = useCallback(() => {
    const container = ytContainerRef.current;
    const YT = window.YT;
    if (!container || !YT?.Player || ytPlayerRef.current) return;

    const target = document.createElement("div");
    container.replaceChildren(target);

    ytPlayerRef.current = new YT.Player(target, {
      height: "200",
      width: "200",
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
            ytPlayerRef.current?.playVideo();
            limparTimerAutoplay();
            autoplayTimerRef.current = window.setTimeout(() => {
              const estado = ytPlayerRef.current?.getPlayerState?.();
              if (
                estado !== window.YT?.PlayerState.PLAYING &&
                estado !== window.YT?.PlayerState.BUFFERING
              ) {
                setStatus("Som pronto! Toque novamente para ouvir.");
              }
            }, 1200);
          }
        },
        onStateChange: (event) => {
          if (
            event.data === YT.PlayerState.PLAYING ||
            event.data === YT.PlayerState.BUFFERING
          ) {
            limparTimerAutoplay();
          }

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
          limparTimerAutoplay();
          setTocando(false);
          setStatus(
            "Erro ao reproduzir pelo YouTube. Execute extrair_audio.py para gerar o arquivo local (public/som.m4a)."
          );
        },
      },
    });
  }, [limparTimerAutoplay]);

  useEffect(() => {
    window.onYouTubeIframeAPIReady = inicializarYouTube;

    const audio = audioRef.current;
    if (audio && audio.readyState >= 2) {
      audioDisponivelRef.current = true;
    }

    return () => {
      limparTimerAutoplay();
      if (window.onYouTubeIframeAPIReady === inicializarYouTube) {
        delete window.onYouTubeIframeAPIReady;
      }
      ytPlayerRef.current?.destroy();
      ytPlayerRef.current = null;
      ytProntoRef.current = false;
    };
  }, [inicializarYouTube, limparTimerAutoplay]);

  useEffect(() => {
    if (!carregarYT) return;
    if (window.YT?.Player) {
      inicializarYouTube();
    } else if (window.YT?.ready) {
      window.YT.ready(inicializarYouTube);
    }
  }, [carregarYT, inicializarYouTube]);

  function prepararYouTube() {
    if (audioLocal || carregarYT) return;
    preconnect("https://www.youtube.com");
    preconnect("https://s.ytimg.com");
    setCarregarYT(true);
  }

  function tocarViaYouTube() {
    limparTimerAutoplay();

    if (!ytProntoRef.current || !ytPlayerRef.current) {
      tocarAssimQueProntoRef.current = true;
      setStatus("Carregando som do YouTube...");
      preconnect("https://www.youtube.com");
      setCarregarYT(true);
      return;
    }

    const player = ytPlayerRef.current;
    const estado = player.getPlayerState?.();
    const cued = window.YT?.PlayerState.CUED ?? 5;

    if (estado === undefined || estado === -1 || estado === cued) {
      player.playVideo();
    } else {
      player.seekTo(0, true);
      player.playVideo();
    }
  }

  async function tocarSom() {
    incrementarToques();
    setStatus("");
    const audio = audioRef.current;

    if (audio && (audioDisponivelRef.current || audio.readyState >= 2)) {
      try {
        audio.currentTime = 0;
        setTocando(true);
        if (audio.paused || audio.ended) {
          await audio.play();
        }
        return;
      } catch (erro) {
        if (erro instanceof DOMException && erro.name === "AbortError") {
          return;
        }
        setTocando(false);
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
        aria-label="TOCA AÍ! — Tocar som"
        onPointerEnter={prepararYouTube}
        onFocus={prepararYouTube}
        onClick={tocarSom}
      >
        {FACE_BOTAO}
      </button>

      <p className="contador" aria-live="polite">
        Tocado <strong className="contador-numero">{toques}</strong>{" "}
        {toques === 1 ? "vez" : "vezes"}
      </p>

      <p className="status" role="status" aria-live="polite">
        {status}
      </p>

      {audioLocal ? (
        <audio
          ref={audioRef}
          preload="auto"
          onCanPlayThrough={() => {
            audioDisponivelRef.current = true;
          }}
          onLoadedData={() => {
            audioDisponivelRef.current = true;
          }}
          onPlay={() => setTocando(true)}
          onPause={() => setTocando(false)}
          onEnded={() => setTocando(false)}
          onError={() => {
            audioDisponivelRef.current = false;
          }}
        >
          <source src={audioLocal.src} type={audioLocal.type} />
        </audio>
      ) : null}

      <div ref={ytContainerRef} className="yt-player-container" aria-hidden="true" />

      {carregarYT ? (
        <Script
          src="https://www.youtube.com/iframe_api"
          strategy="afterInteractive"
          onReady={() => {
            if (window.YT?.Player) {
              inicializarYouTube();
            } else if (window.YT?.ready) {
              window.YT.ready(inicializarYouTube);
            }
          }}
          onError={() => {
            setCarregarYT(false);
            setStatus(
              "Não foi possível carregar o áudio. Execute extrair_audio.py para baixar o som localmente."
            );
          }}
        />
      ) : null}
    </>
  );
}
