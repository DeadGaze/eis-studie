// Records every frame reported by requestVideoFrameCallback (SPEC §5).

/**
 * Start tracking presented frames of a video element.
 *
 * @returns {{frames: Array<{presentationTime: number, mediaTime: number,
 *   presentedFrames: number}>, stop: () => void,
 *   readonly missingPresentationTime: boolean}}
 */
export function trackFrames(video) {
  const frames = [];
  let active = true;
  let handle = null;
  let missingPresentationTime = false;

  const onFrame = (_now, metadata) => {
    if (!active) return;
    if (typeof metadata.presentationTime !== 'number') {
      missingPresentationTime = true;
    } else {
      frames.push({
        presentationTime: metadata.presentationTime,
        mediaTime: metadata.mediaTime,
        presentedFrames: metadata.presentedFrames,
      });
    }
    handle = video.requestVideoFrameCallback(onFrame);
  };
  handle = video.requestVideoFrameCallback(onFrame);

  return {
    frames,
    stop() {
      active = false;
      if (handle !== null && video.cancelVideoFrameCallback) {
        video.cancelVideoFrameCallback(handle);
      }
    },
    get missingPresentationTime() {
      return missingPresentationTime;
    },
  };
}
