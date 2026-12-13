// import React, { useEffect, useRef, useState } from "react";
// import useOpenCv from "../hooks/useOpenCv";
// import LeafUploader from "../components/leaf/LeafUploader";
// import LeafPreview from "../components/leaf/LeafPreview";
// import LeafActions from "../components/leaf/LeafActions";
// import "./LeafAnalyzer.css";

// export default function LeafAnalyzer() {
//   const [image, setImage] = useState(null);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");

//   const { cvReady, cvError } = useOpenCv();

//   const imageRef = useRef(null);
//   const canvasRef = useRef(null);

//   useEffect(() => {
//     if (cvError) setError(cvError);
//   }, [cvError]);

//   const handleUpload = (event) => {
//     const file = event.target.files[0];

//     if (!file) return;

//     if (!file.type.startsWith("image/")) {
//       setError("Please upload a valid image.");
//       return;
//     }

//     setError("");
//     setImage(URL.createObjectURL(file));
//     // lets the same photo be picked again after Reset
//     event.target.value = "";
//   };

//   const analyzeImage = () => {
//     if (!cvReady || !imageRef.current) {
//       setError("OpenCV or image is not ready.");
//       return;
//     }

//     setLoading(true);
//     setError("");

//     try {
//       const cv = window.cv;

//       const src = cv.imread(imageRef.current);
//       const gray = new cv.Mat();
//       const processed = new cv.Mat();

//       cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);

//       cv.threshold(
//         gray,
//         processed,
//         120,
//         255,
//         cv.THRESH_BINARY
//       );

//       cv.imshow(canvasRef.current, processed);

//       src.delete();
//       gray.delete();
//       processed.delete();

//       setLoading(false);
//     } catch (err) {
//       console.error(err);
//       setError("Image processing failed. Try another image.");
//       setLoading(false);
//     }
//   };

//   const reset = () => {
//     if (image) URL.revokeObjectURL(image);
//     setImage(null);
//     setError("");
//     const canvas = canvasRef.current;
//     const context = canvas?.getContext("2d");
//     context?.clearRect(0, 0, canvas.width, canvas.height);
//   };

//   return (
//     <div className="leaf-page">
//       <header className="leaf-hero">
//         <span className="leaf-hero__tag">Farm Health Tool</span>
//         <h1 className="leaf-hero__title">AgroGuide</h1>
//         <p className="leaf-hero__sub">Crop Leaf Image Analyzer using OpenCV</p>
//       </header>

//       <section className="leaf-card">
//         <h2 className="leaf-card__title">Upload Leaf Image</h2>

//         <LeafUploader onUpload={handleUpload} cvReady={cvReady} hasImage={Boolean(image)} />

//         {image && (
//           <>
//             <LeafPreview image={image} imageRef={imageRef} canvasRef={canvasRef} />

//             <LeafActions
//               onAnalyze={analyzeImage}
//               onReset={reset}
//               disabled={!cvReady || loading}
//               loading={loading}
//             />
//           </>
//         )}

//         {error && (
//           <p className="leaf-error" role="alert">
//             {error}
//           </p>
//         )}
//       </section>
//     </div>
//   );
// }

import React, {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback
} from "react";

import useOpenCv from "../hooks/useOpenCv";
import LeafUploader from "../components/leaf/LeafUploader";
import LeafPreview from "../components/leaf/LeafPreview";
import LeafActions from "../components/leaf/LeafActions";

import "./LeafAnalyzer.css";

const diseaseDatabase = [
  {
    name: "Alternaria Leaf Spot",
    brown: 18,
    yellow: 8,
    description: "Brown spots with possible yellow surrounding areas."
  },
  {
    name: "Cercospora Leaf Spot",
    brown: 12,
    yellow: 5,
    description: "Circular brown or grey leaf spots."
  },
  {
    name: "Septoria Leaf Spot",
    brown: 10,
    yellow: 12,
    description: "Small brown lesions with surrounding yellowing."
  },
  {
    name: "Anthracnose",
    brown: 25,
    yellow: 4,
    description: "Dark brown irregular leaf lesions."
  },
  {
    name: "Bacterial Leaf Spot",
    brown: 15,
    yellow: 3,
    description: "Brown or dark lesions on leaf surfaces."
  },
  {
    name: "Nitrogen Deficiency",
    brown: 2,
    yellow: 30,
    description: "General yellowing, often on older leaves."
  },
  {
    name: "Iron Deficiency",
    brown: 1,
    yellow: 22,
    description: "Yellowing between leaf veins."
  },
  {
    name: "Magnesium Deficiency",
    brown: 3,
    yellow: 18,
    description: "Yellowing between veins, often on older leaves."
  },
  {
    name: "Downy Mildew",
    brown: 5,
    yellow: 15,
    description: "Yellow patches on leaf surfaces."
  },
  {
    name: "Viral Yellowing Symptoms",
    brown: 2,
    yellow: 35,
    description: "Yellow patches and leaf mottling."
  }
];

export default function LeafAnalyzer() {
  const { cvReady, cvError } = useOpenCv();

  const [image, setImage] = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [imageLoaded, setImageLoaded] = useState(false);

  const imageRef = useRef(null);
  const canvasRef = useRef(null);
  const imageUrlRef = useRef(null);

  useEffect(() => {
    if (cvError) {
      setError(cvError);
    }
  }, [cvError]);

  useEffect(() => {
    return () => {
      if (imageUrlRef.current) {
        URL.revokeObjectURL(imageUrlRef.current);
      }
    };
  }, []);

  const handleUpload = useCallback((event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setError("Please upload a JPG or PNG image.");
      event.target.value = "";
      return;
    }

    if (imageUrlRef.current) {
      URL.revokeObjectURL(imageUrlRef.current);
    }

    const imageURL = URL.createObjectURL(file);

    imageUrlRef.current = imageURL;

    setImage(imageURL);
    setImageLoaded(false);
    setResults(null);
    setError("");

    event.target.value = "";
  }, []);

  const topDiseases = useMemo(() => {
    if (!results) return [];

    return diseaseDatabase
      .map((disease) => {
        const difference =
          Math.abs(Number(results.brownPercent) - disease.brown) +
          Math.abs(Number(results.yellowPercent) - disease.yellow);

        return {
          ...disease,
          score: Math.max(0, 100 - difference * 2).toFixed(2)
        };
      })
      .sort((a, b) => Number(b.score) - Number(a.score))
      .slice(0, 3);
  }, [results]);

  const analyzeLeaf = useCallback(() => {
    if (!cvReady || !window.cv) {
      setError("OpenCV is still initializing.");
      return;
    }

    const img = imageRef.current;

    if (!img || !img.complete || !img.naturalWidth || !imageLoaded) {
      setError("Please wait for the image to load.");
      return;
    }

    const cv = window.cv;
    const mats = [];

    const track = (mat) => {
      mats.push(mat);
      return mat;
    };

    setLoading(true);
    setError("");
    setResults(null);

    try {
      // Read uploaded image
      const source = track(cv.imread(img));

      // Convert RGBA to HSV
      const rgb = track(new cv.Mat());
      const hsv = track(new cv.Mat());

      cv.cvtColor(source, rgb, cv.COLOR_RGBA2RGB);
      cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);

      // Create colour masks
      const greenMask = track(new cv.Mat());
      const yellowMask = track(new cv.Mat());
      const brownMask = track(new cv.Mat());

      const makeRange = (lower, upper) => {
        const low = track(
          new cv.Mat(
            hsv.rows,
            hsv.cols,
            hsv.type(),
            new cv.Scalar(...lower)
          )
        );

        const high = track(
          new cv.Mat(
            hsv.rows,
            hsv.cols,
            hsv.type(),
            new cv.Scalar(...upper)
          )
        );

        return { low, high };
      };

      const green = makeRange(
        [35, 35, 25],
        [90, 255, 255]
      );

      const yellow = makeRange(
        [20, 40, 40],
        [34, 255, 255]
      );

      const brown = makeRange(
        [5, 45, 20],
        [19, 255, 200]
      );

      cv.inRange(hsv, green.low, green.high, greenMask);
      cv.inRange(hsv, yellow.low, yellow.high, yellowMask);
      cv.inRange(hsv, brown.low, brown.high, brownMask);

      // Estimate leaf area
      const leafMask = track(new cv.Mat());

      cv.bitwise_or(greenMask, yellowMask, leafMask);
      cv.bitwise_or(leafMask, brownMask, leafMask);

      // Restrict affected regions to detected leaf colours
      const yellowInside = track(new cv.Mat());
      const brownInside = track(new cv.Mat());

      cv.bitwise_and(yellowMask, leafMask, yellowInside);
      cv.bitwise_and(brownMask, leafMask, brownInside);

      // Calculate affected area
      const totalLeafPixels = cv.countNonZero(leafMask);
      const yellowPixels = cv.countNonZero(yellowInside);
      const brownPixels = cv.countNonZero(brownInside);

      if (totalLeafPixels === 0) {
        throw new Error(
          "No leaf colours detected. Try a clear leaf photograph with good lighting."
        );
      }

      const yellowPercent =
        (yellowPixels / totalLeafPixels) * 100;

      const brownPercent =
        (brownPixels / totalLeafPixels) * 100;

      const affectedPercent = Math.min(
        100,
        yellowPercent + brownPercent
      );

      // Draw detected spots on original image
      const output = track(source.clone());

      const drawSpots = (mask, color) => {
        const contours = track(new cv.MatVector());
        const hierarchy = track(new cv.Mat());

        const temporaryMask = track(mask.clone());

        cv.findContours(
          temporaryMask,
          contours,
          hierarchy,
          cv.RETR_EXTERNAL,
          cv.CHAIN_APPROX_SIMPLE
        );

        let count = 0;

        for (let i = 0; i < contours.size(); i++) {
          const contour = contours.get(i);

          if (cv.contourArea(contour) > 10) {
            count++;

            cv.drawContours(
              output,
              contours,
              i,
              color,
              2
            );
          }

          contour.delete();
        }

        return count;
      };

      const brownSpots = drawSpots(
        brownInside,
        new cv.Scalar(255, 0, 0, 255)
      );

      const yellowSpots = drawSpots(
        yellowInside,
        new cv.Scalar(0, 255, 255, 255)
      );

      if (!canvasRef.current) {
        throw new Error("Result canvas is unavailable.");
      }

      cv.imshow(canvasRef.current, output);

      // Estimate severity
      let severity = "Mild";

      if (affectedPercent >= 15) {
        severity = "High";
      } else if (affectedPercent >= 5) {
        severity = "Moderate";
      }

      setResults({
        brownPercent: brownPercent.toFixed(2),
        yellowPercent: yellowPercent.toFixed(2),
        affectedPercent: affectedPercent.toFixed(2),
        brownSpots,
        yellowSpots,
        severity
      });

    } catch (err) {
      console.error("Leaf analysis error:", err);
      setError(err.message || "Unable to process image.");

    } finally {
      mats.forEach((mat) => {
        try {
          mat.delete();
        } catch (err) {
          console.error("OpenCV cleanup error:", err);
        }
      });

      setLoading(false);
    }
  }, [cvReady, imageLoaded]);

  const handleReset = useCallback(() => {
    if (imageUrlRef.current) {
      URL.revokeObjectURL(imageUrlRef.current);
      imageUrlRef.current = null;
    }

    setImage(null);
    setImageLoaded(false);
    setResults(null);
    setError("");
    setLoading(false);
  }, []);

  return (
    <div className="leaf-page">

      <header className="leaf-hero">
        <span className="leaf-hero__tag">
          Farm Health Tool
        </span>

        <h1 className="leaf-hero__title">
          AgroGuide
        </h1>

        <p className="leaf-hero__sub">
          Crop Leaf Image Analyzer using OpenCV
        </p>
      </header>

      <section className="leaf-card">

        <h2 className="leaf-card__title">
          Upload Leaf Image
        </h2>

        <LeafUploader
          onUpload={handleUpload}
          cvReady={cvReady}
          hasImage={Boolean(image)}
        />

        {image && (
          <>
            <LeafPreview
              image={image}
              imageRef={imageRef}
              canvasRef={canvasRef}
              onImageLoad={() => setImageLoaded(true)}
              showProcessed={Boolean(results)}
            />

            <LeafActions
              onAnalyze={analyzeLeaf}
              onReset={handleReset}
              disabled={!cvReady || !imageLoaded || loading}
              loading={loading}
            />
          </>
        )}

        {error && (
          <p className="leaf-error" role="alert">
            {error}
          </p>
        )}

        {loading && (
          <p className="leaf-status">
            Processing leaf image...
          </p>
        )}

        {results && (
          <div className="leaf-results">

            <h2>Analysis Results</h2>

            <div className="metrics-grid">
              <div className="metric-card">
                <h3>Brown Spotting</h3>
                <h2>{results.brownPercent}%</h2>
                <p>{results.brownSpots} regions detected</p>
              </div>

              <div className="metric-card">
                <h3>Yellow Spotting</h3>
                <h2>{results.yellowPercent}%</h2>
                <p>{results.yellowSpots} regions detected</p>
              </div>

              <div className="metric-card">
                <h3>Total Affected</h3>
                <h2>{results.affectedPercent}%</h2>
              </div>

              <div className="metric-card">
                <h3>Severity</h3>
                <h2>{results.severity}</h2>
              </div>
            </div>

            <h2>Possible Matches</h2>

            {topDiseases.map((disease) => (
              <div className="observation" key={disease.name}>
                <div>
                  <strong>{disease.name}</strong>
                  <p>{disease.description}</p>
                  <small>
                    Similarity score: {disease.score}%
                  </small>
                </div>
              </div>
            ))}

            <p className="disclaimer">
              These matches are heuristic comparisons of colour
              percentages, not verified disease diagnoses. Lighting,
              leaf variety and background can affect the results.
              Confirm suspected disease with an agricultural expert.
            </p>

          </div>
        )}

      </section>
    </div>
  );
}
