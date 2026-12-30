import { ApiError, type Video } from "./api";

export function uploadVideo(form: FormData, onProgress: (percent: number) => void) {
  return new Promise<Video>((resolve, reject) => {
    const request = new XMLHttpRequest();

    request.upload.onprogress = ({ loaded, total }) => onProgress(Math.floor((loaded / total) * 100));
    request.onerror = () => reject(new ApiError(0, "The upload was interrupted. Try again."));
    request.onload = () => {
      if (request.status === 201) {
        return resolve(request.response);
      }

      reject(new ApiError(request.status, request.response?.error ?? "The upload failed. Try again."));
    };
    request.responseType = "json";
    request.open("POST", "/api/videos");
    request.send(form);
  });
}
