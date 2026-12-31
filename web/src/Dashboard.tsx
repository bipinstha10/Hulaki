import { useEffect, useRef, useState } from "react";
import type { PostMode, Service } from "../../src/models/post";
import { api, type Video } from "./api";
import { ChannelList } from "./ChannelList";
import { readOpenVideoId, videoHref } from "./navigation";
import { UploadForm } from "./UploadForm";
import { VideoEditor } from "./VideoEditor";
import { VideoList } from "./VideoList";

const REFRESH_MS = 2000;

export function Dashboard() {
  const [openId, setOpenId] = useState(readOpenVideoId);
  const [isAdding, setIsAdding] = useState(false);
  const [sendingIds, setSendingIds] = useState<string[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function refresh() {
    try {
      setVideos(await api.videos());
      setError("");
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setIsLoading(false);
    }
  }

  function replaceVideo(saved: Video) {
    setVideos((current) => current.map((video) => (video.id === saved.id ? saved : video)));
  }

  async function sendPosts(id: string, services: Service[], mode: PostMode) {
    setSendingIds((current) => [...current, id]);

    try {
      await api.sendPosts(id, services, mode);
    } finally {
      await refresh();
      setSendingIds((current) => current.filter((sendingId) => sendingId !== id));
    }
  }

  function finishUpload() {
    setIsAdding(false);
    refresh();
  }

  const hasUnsavedChanges = useRef(false);
  const openVideo = videos.find(({ id }) => id === openId);

  useEffect(() => {
    function followAddress() {
      const nextId = readOpenVideoId();

      if (nextId === openId) {
        return;
      }

      if (
        openId &&
        hasUnsavedChanges.current &&
        !window.confirm("Leave without saving your changes?")
      ) {
        window.history.pushState(null, "", videoHref(openId));

        return;
      }

      setOpenId(nextId);
      window.scrollTo(0, 0);
    }

    window.addEventListener("hashchange", followAddress);

    return () => window.removeEventListener("hashchange", followAddress);
  }, [openId]);

  const isAnySending =
    sendingIds.length > 0 ||
    videos.some(({ posts }) => posts.some(({ status }) => status === "sending"));

  useEffect(() => {
    refresh();
  }, []);

  useEffect(() => {
    if (!isAnySending) {
      return;
    }

    const timer = setInterval(refresh, REFRESH_MS);

    return () => clearInterval(timer);
  }, [isAnySending]);

  return (
    <>
      {error && <p role="alert">{error}</p>}
      {openVideo && (
        <VideoEditor
          key={openVideo.id}
          video={openVideo}
          isSending={
            sendingIds.includes(openVideo.id) ||
            openVideo.posts.some(({ status }) => status === "sending")
          }
          onSaved={replaceVideo}
          onSend={(services, mode) => sendPosts(openVideo.id, services, mode)}
          onUnsavedChange={(isUnsaved) => {
            hasUnsavedChanges.current = isUnsaved;
          }}
        />
      )}
      {/* Hidden instead of removed, so a running upload keeps its progress. */}
      <div className="dashboard" hidden={Boolean(openVideo)}>
        <div className="section-head">
          <h1>Your videos</h1>
          {!isAdding && (
            <button type="button" onClick={() => setIsAdding(true)}>
              New video
            </button>
          )}
        </div>
        <div className="stack">
          {isAdding && (
            <UploadForm onUploaded={finishUpload} onCancel={() => setIsAdding(false)} />
          )}
          {isLoading ? <p>Loading videos…</p> : <VideoList videos={videos} />}
        </div>
        <section className="block yellow">
          <h2>Your channels</h2>
          <ChannelList />
        </section>
      </div>
    </>
  );
}
