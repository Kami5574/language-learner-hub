export interface SpotifyTrack {
  id: string;
  name: string;
  uri: string;
  artists: { name: string }[];
  album: {
    images: { url: string }[];
  };
}

export async function searchSpotify(query: string, offset: number = 0, limit: number = 10): Promise<SpotifyTrack[]> {
  try {
    const res = await fetch(`/api/spotify/search?q=${encodeURIComponent(query)}&offset=${offset}&limit=${limit}`);
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Failed to search Spotify: ${res.status} ${res.statusText} - ${errText}`);
    }
    const data = await res.json();
    return data.tracks?.items || [];
  } catch (error) {
    console.error("Spotify Search API Error:", error);
    return [];
  }
}
