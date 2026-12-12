import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useOpenCv from "../hooks/useOpenCv";
import LeafUploader from "../components/leaf/LeafUploader";
import LeafPreview from "../components/leaf/LeafPreview";
import LeafActions from "../components/leaf/LeafActions";
import "./LeafAnalyzer.css";

const diseaseDatabase = [
  { name: "Alternaria Leaf Spot", type: "Brown spotting", brown: 18, yellow: 8, description: "Brown spots with possible yellow surrounding areas." },
  { name: "Cercospora Leaf Spot", type: "Brown spotting", brown: 12, yellow: 5, description: "Circular brown or grey leaf spots." },
  { name: "Septoria Leaf Spot", type: "Brown spotting", brown: 10, yellow: 12, description: "Small brown lesions with surrounding yellowing." },
  { name: "Anthracnose", type: "Brown spotting", brown: 25, yellow: 4, description: "Dark brown irregular leaf lesions." },
  { name: "Bacterial Leaf Spot", type: "Brown spotting", brown: 15, yellow: 3, description: "Brown or dark lesions on leaf surfaces." },
  { name: "Nitrogen Deficiency", type: "Yellow spotting", brown: 2, yellow: 30, description: "General yellowing, often on older leaves." },
  { name: "Iron Deficiency", type: "Yellow spotting", brown: 1, yellow: 22, description: "Yellowing between leaf veins." },
  { name: "Magnesium Deficiency", type: "Yellow spotting", brown: 3, yellow: 18, description: "Yellowing between veins, often on older leaves." },
  { name: "Downy Mildew", type: "Yellow spotting", brown: 5, yellow: 15, description: "Yellow patches on leaf surfaces." },
  { name: "Viral Yellowing Symptoms", type: "Yellow spotting", brown: 2, yellow: 35, description: "Yellow patches and leaf mottling." }
];

function AnalysisResults({ results, canvasRef, topDiseases }) {
  return (
    <section className="leaf-results" aria-live="polite">
      <h2>Analysis Results</h2>
      <div className="metrics-grid">
        <article className="metric-card">
          <h3>🟤 Brown Spotting</h3>
          <h2>{results.brownPercent}%</h2>
          <p>{results.brownSpots} regions detected</p>
        </article>
        <article className="metric-card">
          <h3>🟡 Yellow Spotting</h3>
          <h2>{results.yellowPercent}%</h2>
          <p>{results.yellowSpots} regions detected</p>
        </article>
        <article className="metric-card">
          <h3>Total Affected</h3>
          <h2>{results.affectedPercent}%</h2>
          <p>Estimated affected leaf area</p>
        </article>
        <article className="metric-card">
          <h3>Severity</h3>
          <h2>{results.severity}</h2>
          <p>Based on detected colour area</p>
        </article>
      </div>

      <h2>Leaf Spot Detection</h2>
      <p className="observation">
        <span style={{ color: "red" }}>●</span> Red outlines: Brown regions{" "}
        <span style={{ color: "blue" }}>●</span> Blue outlines: Yellow regions
      </p>
      <h2>Top 3 Likely Diseases / Conditions</h2>
      <div className="disease-grid">
        {topDiseases.map((disease, index) => (
          <article className="disease-card" key={disease.name}>
            <h3>{index + 1}. {disease.name}</h3>
            <p>{disease.type}</p>
            <strong>Pattern Match: {disease.score}%</strong>
            <p>{disease.description}</p>
          </article>
        ))}
      </div>
      <p className="disclaimer">
        Results are based on colour detection and predefined reference patterns. They are not confirmed
        diagnoses or real disease probabilities. Lighting, image quality and background can affect
        the detected percentages.
      </p>
    </section>
  );
}

export default function LeafAnalyzer() {
  const { cvReady, cvError } = useOpenCv();
  const [image, setImage] = useState(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const imageRef = useRef(null);
  const canvasRef = useRef(null);
  const imageUrlRef = useRef(null);

  useEffect(() => {
    if (cvError) setError(cvError);
  }, [cvError]);

  useEffect(() => () => {
    if (imageUrlRef.current) URL.revokeObjectURL(imageUrlRef.current);
  }, []);

  const handleUpload = useCallback((event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setError("Please upload a JPG or PNG image.");
      event.target.value = "";
      return;
    }

    if (imageUrlRef.current) URL.revokeObjectURL(imageUrlRef.current);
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
        return { ...disease, score: Math.max(0, 100 - difference * 2).toFixed(2) };
      })
      .sort((a, b) => Number(b.score) - Number(a.score))
      .slice(0, 3);
  }, [results]);

  const analyzeImage = useCallback(() => {
    if (!cvReady || !window.cv?.Mat) {
      setError("OpenCV is still loading.");
      return;
    }

    const img = imageRef.current;
    if (!img || !img.complete || img.naturalWidth === 0) {
      setError("Please wait for the image to load.");
      return;
    }

    setLoading(true);
    setError("");
    setResults(null);
    const cv = window.cv;
    const mats = [];
    const track = (mat) => {
      mats.push(mat);
      return mat;
    };

    try {
      const source = track(cv.imread(img));
      const hsv = track(new cv.Mat());
      cv.cvtColor(source, hsv, cv.COLOR_RGBA2RGB);
      cv.cvtColor(hsv, hsv, cv.COLOR_RGB2HSV);

      const greenMask = track(new cv.Mat());
      const yellowMask = track(new cv.Mat());
      const brownMask = track(new cv.Mat());

      const makeRange = (lower, upper) => {
        const low = track(new cv.Mat(
          hsv.rows, hsv.cols, hsv.type(),
          new cv.Scalar(lower[0], lower[1], lower[2], 0)
        ));
        const high = track(new cv.Mat(
          hsv.rows, hsv.cols, hsv.type(),
          new cv.Scalar(upper[0], upper[1], upper[2], 0)
        ));
        return { low, high };
      };

      const green = makeRange([35, 35, 25], [90, 255, 255]);
      const yellow = makeRange([20, 40, 40], [34, 255, 255]);
      const brown = makeRange([5, 45, 20], [19, 255, 200]);

      cv.inRange(hsv, green.low, green.high, greenMask);
      cv.inRange(hsv, yellow.low, yellow.high, yellowMask);
      cv.inRange(hsv, brown.low, brown.high, brownMask);

      const leafMask = track(new cv.Mat());
      cv.bitwise_or(greenMask, yellowMask, leafMask);
      cv.bitwise_or(leafMask, brownMask, leafMask);

      const yellowInside = track(new cv.Mat());
      const brownInside = track(new cv.Mat());
      cv.bitwise_and(yellowMask, leafMask, yellowInside);
      cv.bitwise_and(brownMask, leafMask, brownInside);

      const totalLeafPixels = cv.countNonZero(leafMask);
      const yellowPixels = cv.countNonZero(yellowInside);
      const brownPixels = cv.countNonZero(brownInside);
      if (totalLeafPixels === 0) {
        throw new Error("No leaf colours detected. Try another image.");
      }

      const yellowPercent = (yellowPixels / totalLeafPixels) * 100;
      const brownPercent = (brownPixels / totalLeafPixels) * 100;
      const affectedPercent = Math.min(100, yellowPercent + brownPercent);
      const output = track(source.clone());

      const drawSpots = (mask, color) => {
        const contours = track(new cv.MatVector());
        const hierarchy = track(new cv.Mat());
        const temporaryMask = track(mask.clone());
        cv.findContours(temporaryMask, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
        let count = 0;
        for (let i = 0; i < contours.size(); i++) {
          const contour = contours.get(i);
          if (cv.contourArea(contour) > 10) {
            count++;
            cv.drawContours(output, contours, i, color, 2);
          }
          contour.delete();
        }
        return count;
      };

      const brownSpots = drawSpots(brownInside, new cv.Scalar(255, 0, 0, 255));
      const yellowSpots = drawSpots(yellowInside, new cv.Scalar(0, 255, 255, 255));
      if (!canvasRef.current) throw new Error("Result canvas not found.");
      cv.imshow(canvasRef.current, output);

      let severity = "Mild";
      if (affectedPercent >= 15) severity = "High";
      else if (affectedPercent >= 5) severity = "Moderate";

      setResults({
        brownPercent: brownPercent.toFixed(2),
        yellowPercent: yellowPercent.toFixed(2),
        affectedPercent: affectedPercent.toFixed(2),
        brownSpots,
        yellowSpots,
        severity
      });
    } catch (err) {
      console.error("Leaf analysis failed:", err);
      setError(err.message || "Analysis failed.");
    } finally {
      mats.forEach((mat) => {
        try { mat.delete(); } catch (cleanupError) {
          console.error("OpenCV matrix cleanup failed:", cleanupError);
        }
      });
      setLoading(false);
    }
  }, [cvReady]);

  const reset = useCallback(() => {
    if (imageUrlRef.current) {
      URL.revokeObjectURL(imageUrlRef.current);
      imageUrlRef.current = null;
    }
    setImage(null);
    setImageLoaded(false);
    setResults(null);
    setError("");
    setLoading(false);
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (context && canvas) context.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  return (
    <div className="leaf-page">
      <header className="leaf-hero">
        <span className="leaf-hero__tag">Farm Health Tool</span>
        <h1 className="leaf-hero__title">Crop Leaf Health Analyzer</h1>
        <p className="leaf-hero__sub">Detect leaf colour patterns and compare them with reference conditions.</p>
      </header>

      <section className="leaf-card">
        <h2 className="leaf-card__title">Upload Leaf Image</h2>
        <LeafUploader onUpload={handleUpload} cvReady={cvReady} hasImage={Boolean(image)} />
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
              onAnalyze={analyzeImage}
              onReset={reset}
              disabled={!cvReady || !imageLoaded || loading}
              loading={loading}
            />
          </>
        )}
        {loading && <p className="leaf-status">Analyzing leaf image...</p>}
        {error && <p className="leaf-error" role="alert">{error}</p>}
        {results && <AnalysisResults results={results} canvasRef={canvasRef} topDiseases={topDiseases} />}
      </section>
    </div>
  );
}
