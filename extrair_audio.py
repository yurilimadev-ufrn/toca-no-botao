#!/usr/bin/env python3
"""Extrai o áudio do vídeo do YouTube usando a biblioteca yt-dlp."""

import argparse
import sys
from pathlib import Path

import yt_dlp

VIDEO_URL = "https://www.youtube.com/watch?v=adPqRroYCNw"
PUBLIC_DIR = Path(__file__).resolve().parent / "public"
OUTPUT_STEM = PUBLIC_DIR / "som"


def extrair_audio(
    url: str = VIDEO_URL,
    cookies: str | None = None,
    cookies_from_browser: str | None = None,
) -> Path:
    """Baixa o melhor stream de áudio compatível com HTML5 (<audio>) em formato M4A."""
    PUBLIC_DIR.mkdir(exist_ok=True)
    ydl_opts: dict = {
        "format": "bestaudio[ext=m4a]/bestaudio/best",
        "outtmpl": f"{OUTPUT_STEM}.%(ext)s",
        "noplaylist": True,
        "overwrites": True,
    }

    if cookies:
        ydl_opts["cookiefile"] = cookies
    if cookies_from_browser:
        ydl_opts["cookiesfrombrowser"] = (cookies_from_browser,)

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=True)
        arquivo_final = Path(ydl.prepare_filename(info))

    # Se o formato baixado não for .m4a, informa o caminho exato gerado.
    return arquivo_final


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Extrai o áudio do vídeo do YouTube para uso na página HTML."
    )
    parser.add_argument(
        "--url",
        default=VIDEO_URL,
        help=f"URL do vídeo do YouTube (padrão: {VIDEO_URL})",
    )
    parser.add_argument(
        "--cookies",
        help="Caminho para arquivo cookies.txt (útil se o YouTube pedir verificação anti-bot).",
    )
    parser.add_argument(
        "--cookies-from-browser",
        help="Navegador para ler cookies automaticamente (ex: chrome, firefox, edge).",
    )
    args = parser.parse_args()

    try:
        caminho = extrair_audio(
            url=args.url,
            cookies=args.cookies,
            cookies_from_browser=args.cookies_from_browser,
        )
        print(f"Áudio extraído com sucesso em: {caminho}")
        return 0
    except yt_dlp.utils.DownloadError as err:
        print(f"Erro ao extrair o áudio: {err}", file=sys.stderr)
        print(
            "\nDica: se o YouTube pedir confirmação de que você não é um robô, "
            "execute novamente passando --cookies-from-browser chrome (ou firefox/edge) "
            "ou --cookies cookies.txt.",
            file=sys.stderr,
        )
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
