import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  canAccessRenderJob,
  completeRenderJob,
  createRenderJob,
  getRenderJob,
} from "../src/lib/server/render-jobs";
import {
  acquireManagedAudioUrl,
  clearManagedAudioPoolForTests,
  dataUrlToBlob,
  getManagedAudioPoolSize,
  releaseManagedAudioUrl,
} from "../src/lib/audio-url-pool";

describe("render-jobs ownership enforcement", () => {
  it("binds ownerUid and restricts access to owner or admin", () => {
    const job = createRenderJob("music", "Rendering...", 10, "uid-alice");
    expect(job.ownerUid).toBe("uid-alice");
    expect(job.id.length).toBeGreaterThan(20);

    completeRenderJob(job.id, {
      audioBuffer: Buffer.from("RIFFtest"),
      mimeType: "audio/wav",
      meta: { ok: true },
    });

    const fetched = getRenderJob(job.id);
    expect(canAccessRenderJob(fetched, "uid-alice", false)).toBe(true);
    expect(canAccessRenderJob(fetched, "uid-bob", false)).toBe(false);
    expect(canAccessRenderJob(fetched, undefined, false)).toBe(false);
    expect(canAccessRenderJob(fetched, "uid-admin", true)).toBe(true);
  });
});

describe("audio-url-pool ObjectURL lifecycle", () => {
  beforeEach(() => {
    clearManagedAudioPoolForTests();
  });

  it("decodes base64 data URLs and ref-counts ObjectURL revocation", () => {
    const createSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:mock-audio-1");
    const revokeSpy = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => {});

    const sampleDataUrl = `data:audio/wav;base64,${Buffer.from("RIFF1234").toString("base64")}`;
    const blob = dataUrlToBlob(sampleDataUrl);
    expect(blob).not.toBeNull();
    expect(blob?.type).toBe("audio/wav");

    const url1 = acquireManagedAudioUrl(sampleDataUrl);
    const url2 = acquireManagedAudioUrl(sampleDataUrl);
    expect(url1).toBe("blob:mock-audio-1");
    expect(url2).toBe("blob:mock-audio-1");
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(getManagedAudioPoolSize()).toBe(1);

    releaseManagedAudioUrl(sampleDataUrl);
    expect(revokeSpy).not.toHaveBeenCalled();
    expect(getManagedAudioPoolSize()).toBe(1);

    releaseManagedAudioUrl(sampleDataUrl);
    expect(revokeSpy).toHaveBeenCalledWith("blob:mock-audio-1");
    expect(getManagedAudioPoolSize()).toBe(0);

    // Non-data URLs pass through untouched
    expect(acquireManagedAudioUrl("/api/music/saved/123")).toBe(
      "/api/music/saved/123"
    );

    createSpy.mockRestore();
    revokeSpy.mockRestore();
  });
});
