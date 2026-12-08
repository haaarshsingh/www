import type { APIRoute } from "astro";

export const prerender = false;

const LISTENBRAINZ_API_URL = "https://api.listenbrainz.org/1/user";

const env = (key: string) => import.meta.env[key] || process.env[key] || "";

// A fresh answer takes about 2 seconds (ListenBrainz, then Spotify oEmbed).
// The CDN keeps the last answer for a day and serves it right away, refreshing
// in the background once it's older than s-maxage, so no visitor waits for it.
const CACHE_CONTROL = {
  playing: "public, s-maxage=30, stale-while-revalidate=86400",
  idle: "public, s-maxage=60, stale-while-revalidate=86400",
};

type Listen = {
  track_metadata: {
    artist_name: string;
    track_name: string;
    additional_info?: { origin_url?: string; spotify_id?: string };
  };
};

// ListenBrainz reads plays from the linked Spotify account. Reading a user's
// listens is public, so no API key is needed.
const getListen = async (path: string): Promise<Listen | undefined> => {
  const username = encodeURIComponent(env("LISTENBRAINZ_USERNAME"));
  const response = await fetch(`${LISTENBRAINZ_API_URL}/${username}/${path}`, {
    headers: { "User-Agent": "harshsingh.me (+https://www.harshsingh.me)" },
  });
  // ListenBrainz sometimes answers with an HTML bot check instead of JSON.
  const isJson = response.headers.get("content-type")?.includes("json");
  if (!response.ok || !isJson) {
    const body = await response.text();
    throw new Error(`ListenBrainz ${response.status}: ${body}`);
  }

  const data = await response.json();
  return data.payload?.listens?.[0];
};

// ListenBrainz doesn't return cover art, but Spotify's oEmbed endpoint does,
// without an API key.
const getAlbumArt = async (url: string): Promise<string> => {
  if (!url.startsWith("https://open.spotify.com/")) return "";

  try {
    const response = await fetch(
      `https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`,
    );
    if (!response.ok) return "";
    const data = await response.json();
    // oEmbed hands out one of several rotating CDN hosts. The image ID works
    // on i.scdn.co too, which keeps the page's preconnect hint accurate.
    const id = data.thumbnail_url?.split("/image/")[1];
    return id ? `https://i.scdn.co/image/${id}` : "";
  } catch {
    return "";
  }
};

export const GET: APIRoute = async () => {
  try {
    // Either request can fail on its own, so use whichever one answered.
    const [playingNowResult, lastListenResult] = await Promise.allSettled([
      getListen("playing-now"),
      getListen("listens?count=1"),
    ]);
    if (
      playingNowResult.status === "rejected" &&
      lastListenResult.status === "rejected"
    ) {
      throw playingNowResult.reason;
    }
    const playingNow =
      playingNowResult.status === "fulfilled"
        ? playingNowResult.value
        : undefined;
    const lastListen =
      lastListenResult.status === "fulfilled"
        ? lastListenResult.value
        : undefined;
    const listen = playingNow ?? lastListen;

    if (!listen) {
      return new Response(JSON.stringify({ isPlaying: false }), {
        headers: { "Cache-Control": CACHE_CONTROL.idle },
      });
    }

    const isPlaying = Boolean(playingNow);
    const { artist_name, track_name, additional_info } = listen.track_metadata;
    const url =
      additional_info?.origin_url ||
      (additional_info?.spotify_id ?? "") ||
      `https://listenbrainz.org/user/${env("LISTENBRAINZ_USERNAME")}/`;

    return new Response(
      JSON.stringify({
        isPlaying,
        title: track_name,
        artist: artist_name,
        albumArt: await getAlbumArt(url),
        url,
      }),
      {
        headers: {
          "Cache-Control": isPlaying
            ? CACHE_CONTROL.playing
            : CACHE_CONTROL.idle,
        },
      },
    );
  } catch (error) {
    console.error("ListenBrainz API error:", error);
    return new Response(JSON.stringify({ error: true }), { status: 500 });
  }
};
