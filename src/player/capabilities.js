// Browser capability checks for the measurement (SPEC §2, Darstellung).

/** requestVideoFrameCallback exists. The presentationTime field is checked per frame. */
export function hasVideoFrameCallback() {
  return typeof HTMLVideoElement !== 'undefined'
    && 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
}
