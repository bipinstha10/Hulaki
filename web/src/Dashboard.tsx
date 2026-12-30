import { useEffect, useState } from "react";
import type { Service } from "../../src/models/post";
import { api, type Video } from "./api";
import { ChannelList } from "./ChannelList";
import { UploadForm } from "./UploadForm";
import { VideoList } from "./VideoList";

const REFRESH_MS = 2000;

export function Dashboard() {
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

  async function sendDrafts(id: string, services: Service[]) {
    setSendingIds((current) => [...current, id]);

    try {
      await api.createDrafts(id, services);
    } finally {
      await refresh();
      setSendingIds((current) => current.filter((sendingId) => sendingId !== id));
    }
  }

  function finishUpload() {
    setIsAdding(false);
    refresh();
  }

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
    <div className="dashboard">
      <div className="stack">
        {isAdding && (
          <UploadForm onUploaded={finishUpload} onCancel={() => setIsAdding(false)} />
        )}
        <section className="card">
          <div className="section-head">
            <h2>Your videos</h2>
            {!isAdding && (
              <button type="button" onClick={() => setIsAdding(true)}>
                New video
              </button>
            )}
          </div>
          {error && <p role="alert">{error}</p>}
          {isLoading ? <p>Loading videos…</p> : (
            <VideoList
              videos={videos}
              sendingIds={sendingIds}
              onSaved={replaceVideo}
              onSend={sendDrafts}
            />
          )}
        </section>
      </div>
      <section className="card">
        <h2>Your channels</h2>
        <ChannelList />
      </section>
    </div>
  );
}
