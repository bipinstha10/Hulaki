import { useEffect, useState } from "react";
import { api, type Video } from "./api";
import { ChannelList } from "./ChannelList";
import { UploadForm } from "./UploadForm";
import { VideoList } from "./VideoList";

export function Dashboard() {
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

  useEffect(() => {
    refresh();
  }, []);

  return (
    <>
      <UploadForm onUploaded={refresh} />
      {error && <p role="alert">{error}</p>}
      {isLoading ? <p>Loading videos…</p> : <VideoList videos={videos} onSaved={replaceVideo} />}
      <ChannelList />
    </>
  );
}
