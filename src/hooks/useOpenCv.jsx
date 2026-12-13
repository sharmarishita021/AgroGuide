
import { useEffect, useState } from "react";

export default function useOpenCv() {
  const [cvReady, setCvReady] = useState(false);
  const [cvError, setCvError] = useState("");

  useEffect(() => {
    let active = true;
    let attempts = 0;
    let interval;

    const scriptUrl = "https://docs.opencv.org/4.x/opencv.js";

    if (window.cv?.Mat && window.cv?.imread) {
      setCvReady(true);
      return;
    }

    let script = document.querySelector(
      `script[src="${scriptUrl}"]`
    );

    if (!script) {
      script = document.createElement("script");
      script.src = scriptUrl;
      script.async = true;
      document.body.appendChild(script);
    }

    interval = setInterval(() => {
      attempts++;

      if (
        window.cv &&
        window.cv.Mat &&
        window.cv.imread &&
        window.cv.imshow
      ) {
        if (active) {
          setCvReady(true);
          setCvError("");
        }

        clearInterval(interval);
      }

      if (attempts >= 300) {
        clearInterval(interval);

        if (active) {
          setCvError("OpenCV could not initialize. Please refresh.");
        }
      }
    }, 300);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  return { cvReady, cvError };
}
