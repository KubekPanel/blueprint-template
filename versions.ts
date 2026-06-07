import type {
  VersionResolver,
  VersionResolverContext,
} from "@kubekpanel/blueprint-sdk";

const API = "https://api.github.com/repos/BeamMP/BeamMP-Server";

interface GithubAsset {
  name: string;
  browser_download_url: string;
}
interface GithubRelease {
  tag_name: string;
  draft: boolean;
  prerelease: boolean;
  assets: GithubAsset[];
}

// Pick the server binary asset for the current OS/arch
function pickAsset(
  assets: GithubAsset[],
  platform: VersionResolverContext["platform"],
): GithubAsset | null {
  if (platform.os === "win32") {
    return assets.find((a) => a.name === "BeamMP-Server.exe") ?? null;
  }
  if (platform.os === "linux") {
    const tag = platform.arch === "arm64" ? "arm64" : "x86_64";
    return (
      assets.find((a) => a.name.includes(`ubuntu.22.04.${tag}`)) ??
      assets.find((a) => a.name.includes(`debian.12.${tag}`)) ??
      assets.find((a) => a.name.includes(`debian.11.${tag}`)) ??
      null
    );
  }
  return null;
}

async function fetchReleases(
  ctx: VersionResolverContext,
): Promise<GithubRelease[]> {
  const res = await ctx.fetch(`${API}/releases`, {
    headers: { "User-Agent": "Kubek" },
  });
  const data = (await res.json()) as GithubRelease[];
  return data.filter((r) => !r.draft && !r.prerelease);
}

const resolver: VersionResolver = {
  async listVersions(ctx) {
    const releases = await fetchReleases(ctx);
    return releases.map((r) => ({ id: r.tag_name }));
  },

  async resolveDownload(version, ctx) {
    const releases = await fetchReleases(ctx);
    const release = releases.find((r) => r.tag_name === version);
    if (!release) throw new Error("BeamMP version not found");
    const asset = pickAsset(release.assets ?? [], ctx.platform);
    if (!asset)
      throw new Error("BeamMP servers are not supported on your system");
    return { url: asset.browser_download_url, filename: "BeamMP-Server" };
  },
};

export default resolver;
