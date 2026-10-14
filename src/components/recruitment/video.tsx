"use client";
import React from "react";
import { youtubeId } from "@/lib/recruitment/domain";
import { useRecruitmentLanguage } from "./shared";
type Player = {
  getDuration: () => number;
  getCurrentTime: () => number;
  getPlayerState: () => number;
  destroy: () => void;
};
type Youtube = {
  Player: new (element: HTMLElement, options: unknown) => Player;
};
declare global {
  interface Window {
    YT?: Youtube;
    onYouTubeIframeAPIReady?: () => void;
  }
}
let apiPromise: Promise<Youtube> | undefined;
function loadYoutube() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiPromise)
    apiPromise = new Promise<Youtube>((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error("video unavailable")),
        10000,
      );
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        clearTimeout(timeout);
        if (window.YT) resolve(window.YT);
      };
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.onerror = () => {
        clearTimeout(timeout);
        reject(new Error("video unavailable"));
      };
      document.head.appendChild(script);
    });
  return apiPromise;
}
export function RecruitmentVideo({
  url,
  threshold,
  allowFallback,
  onContinue,
  cta,
}: {
  url: string;
  threshold: number;
  allowFallback: boolean;
  onContinue: () => void;
  cta: string;
}) {
  const { t } = useRecruitmentLanguage();
  const host = React.useRef<HTMLDivElement>(null);
  const [progress, setProgress] = React.useState(0);
  const [failed, setFailed] = React.useState(false);
  const [fallbackReady, setFallbackReady] = React.useState(false);
  const videoId = youtubeId(url);
  React.useEffect(() => {
    const container = host.current;
    let active = true;
    let player: Player | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    const fallbackTimer = setTimeout(() => {
      if (active) setFallbackReady(true);
    }, 12000);
    const id = videoId;
    if (!id) {
      return () => clearTimeout(fallbackTimer);
    }
    loadYoutube()
      .then((api) => {
        if (!active || !container) return;
        const mount = document.createElement("div");
        container.appendChild(mount);
        const observed = new Set<number>();
        let previous = -1;
        player = new api.Player(mount, {
          videoId: id,
          host: "https://www.youtube-nocookie.com",
          playerVars: {
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onError: () => {
              if (active) setFailed(true);
            },
            onReady: () => {
              host.current
                ?.querySelector("iframe")
                ?.setAttribute("title", t.video);
              timer = setInterval(() => {
                if (!player || !active) return;
                const current = player.getCurrentTime();
                const duration = player.getDuration();
                if (
                  player.getPlayerState() === 1 &&
                  previous >= 0 &&
                  current > previous &&
                  current - previous < 2.5
                ) {
                  for (
                    let second = Math.ceil(previous);
                    second < current;
                    second++
                  )
                    observed.add(second);
                }
                previous = current;
                if (duration > 0)
                  setProgress(
                    Math.min(100, Math.round((observed.size / duration) * 100)),
                  );
              }, 1000);
            },
          },
        });
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      clearTimeout(fallbackTimer);
      if (timer) clearInterval(timer);
      player?.destroy();
      container?.replaceChildren();
    };
  }, [videoId, t.video]);
  return (
    <div className="space-y-5">
      <div className="r-video bg-black">
        <div ref={host} className="h-full w-full" />
        {(failed || !videoId) && (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-white">
            {t.videoMissing}
          </div>
        )}
      </div>
      <div>
        <label className="text-sm text-muted-foreground">
          {t.videoProgress} · {progress}%
        </label>
        <progress
          aria-label={t.videoProgress}
          value={progress}
          max={100}
          className="mt-2 h-2 w-full accent-corporate-green"
        />
      </div>
      {progress >= threshold ? (
        <button className="r-button" onClick={onContinue}>
          {cta}
        </button>
      ) : (
        <p className="text-sm text-muted-foreground">{t.watch}</p>
      )}
      {allowFallback &&
        (failed || !videoId || fallbackReady) &&
        progress < threshold && (
          <div className="border-t border-border pt-4">
            <p className="mb-3 text-sm text-muted-foreground">
              {t.fallbackNotice}
            </p>
            <button className="r-secondary" onClick={onContinue}>
              {t.fallback}
            </button>
          </div>
        )}
    </div>
  );
}
