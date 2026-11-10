"use client";

import React from "react";
import { youtubeId, type PublicMemberPromotion } from "@/lib/recruitment/domain";
import { RecruitmentVideo } from "./video";
import { useRecruitmentLanguage } from "./shared";

export function MemberPresentationVideo({
  media,
  threshold,
  allowFallback,
  cta,
  onContinue,
}: {
  media: PublicMemberPromotion;
  threshold: number;
  allowFallback: boolean;
  cta: string;
  onContinue: () => void;
}) {
  if (media.embed_url && youtubeId(media.embed_url))
    return (
      <RecruitmentVideo
        url={media.embed_url}
        threshold={threshold}
        allowFallback={allowFallback}
        cta={cta}
        onContinue={onContinue}
      />
    );

  return (
    <TrackedFileVideo
      media={media}
      threshold={threshold}
      allowFallback={allowFallback}
      cta={cta}
      onContinue={onContinue}
    />
  );
}

function TrackedFileVideo({
  media,
  threshold,
  allowFallback,
  cta,
  onContinue,
}: {
  media: PublicMemberPromotion;
  threshold: number;
  allowFallback: boolean;
  cta: string;
  onContinue: () => void;
}) {
  const { t } = useRecruitmentLanguage();
  const [progress, setProgress] = React.useState(0);
  const [failed, setFailed] = React.useState(false);
  const [fallbackReady, setFallbackReady] = React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => setFallbackReady(true), 12000);
    return () => clearTimeout(timer);
  }, [media.id]);

  function updateProgress(event: React.SyntheticEvent<HTMLVideoElement>) {
    const video = event.currentTarget;
    if (!Number.isFinite(video.duration) || video.duration <= 0) return;
    let watched = 0;
    for (let index = 0; index < video.played.length; index++)
      watched += video.played.end(index) - video.played.start(index);
    setProgress(Math.min(100, Math.round((watched / video.duration) * 100)));
  }

  return (
    <div className="space-y-5">
      <div className="r-video bg-black">
        {media.url ? (
          <video
            className="size-full object-contain"
            src={media.url}
            controls
            playsInline
            preload="metadata"
            onTimeUpdate={updateProgress}
            onError={() => setFailed(true)}
          />
        ) : (
          <div className="flex size-full items-center justify-center p-6 text-center text-white">
            {t.videoMissing}
          </div>
        )}
        {failed && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 p-6 text-center text-white">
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
        <button className="r-button" type="button" onClick={onContinue}>
          {cta}
        </button>
      ) : (
        <p className="text-sm text-muted-foreground">{t.watch}</p>
      )}
      {allowFallback && (failed || fallbackReady) && progress < threshold && (
        <div className="border-t border-border pt-4">
          <p className="mb-3 text-sm text-muted-foreground">
            {t.fallbackNotice}
          </p>
          <button className="r-secondary" type="button" onClick={onContinue}>
            {t.fallback}
          </button>
        </div>
      )}
    </div>
  );
}
