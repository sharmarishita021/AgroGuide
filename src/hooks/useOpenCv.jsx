import { useEffect, useState } from "react";

const OPENCV_URL = "https://docs.opencv.org/4.x/opencv.js";

function getOpenCvScript() {
  let script = document.querySelector('script[data-agroguide-opencv="true"]');

  if (!script) {
    script = document.createElement("script");
    script.src = OPENCV_URL;
    script.async = true;
    script.dataset.agroguideOpencv = "true";
    document.body.appendChild(script);
  }

  return script;
}

export default function useOpenCv() {
  const [cvReady, setCvReady] = useState(
    () => Boolean(window.cv?.Mat && window.cv?.imread && window.cv?.imshow)
  );
  const [cvError, setCvError] = useState("");

  useEffect(() => {
    if (window.cv?.Mat && window.cv?.imread && window.cv?.imshow) {
      setCvReady(true);
      return undefined;
    }

    let active = true;
    let attempts = 0;
    let interval;

    const script = getOpenCvScript();

    const handleError = () => {
      if (active) {
        setCvError("Unable to load OpenCV. Check your internet connection and refresh.");
      }
      window.clearInterval(interval);
    };

    script.addEventListener("error", handleError, { once: true });

    interval = window.setInterval(() => {
      attempts += 1;

      if (window.cv?.Mat && window.cv?.imread && window.cv?.imshow) {
        window.clearInterval(interval);
        if (active) {
          setCvReady(true);
          setCvError("");
        }
      } else if (attempts >= 450) {
        window.clearInterval(interval);
        if (active) {
          setCvError("OpenCV is taking too long to initialize. Check your connection and refresh.");
        }
      }
    }, 100);

    return () => {
      active = false;
      window.clearInterval(interval);
      script.removeEventListener("error", handleError);
    };
  }, []);

  return { cvReady, cvError };
}
