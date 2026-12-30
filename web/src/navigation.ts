export const LANDING_PATH = "/";
export const LOGIN_PATH = "/login";
export const DASHBOARD_PATH = "/dashboard";

const VIDEO_HASH = /^#\/videos\/([\w-]+)$/;

export const LIST_HREF = "#";

export function videoHref(id: string) {
  return `#/videos/${id}`;
}

export function readOpenVideoId() {
  return VIDEO_HASH.exec(window.location.hash)?.[1] ?? null;
}

export function isAppPath(pathname: string) {
  return [LOGIN_PATH, DASHBOARD_PATH].includes(pathname.replace(/\/+$/, ""));
}
