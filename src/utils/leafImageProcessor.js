/**
 * OpenCV image-processing logic for the Leaf Analyzer.
 * This file receives an already-loaded image and canvas, processes the image,
 * draws detected regions, and returns plain JavaScript analysis results.
 */
export function analyzeLeafImage({ cv, imageElement, canvas }) {
  if (!cv?.Mat || !cv?.imread || !cv?.imshow) {
    throw new Error("OpenCV is not ready.");
  }

  if (!imageElement || !imageElement.complete || imageElement.naturalWidth === 0) {
    throw new Error("Please wait for the image to load.");
  }

  if (!canvas) {
    throw new Error("Result canvas not found.");
  }

  const mats = [];
  const track = (mat) => {
    mats.push(mat);
    return mat;
  };

  try {
    // Read the uploaded image and convert it to HSV colour format.
    const source = track(cv.imread(imageElement));
    const hsv = track(new cv.Mat());
    cv.cvtColor(source, hsv, cv.COLOR_RGBA2RGB);
    cv.cvtColor(hsv, hsv, cv.COLOR_RGB2HSV);

    // Create masks that will hold green, yellow, and brown pixels.
    const greenMask = track(new cv.Mat());
    const yellowMask = track(new cv.Mat());
    const brownMask = track(new cv.Mat());

    // Build lower and upper HSV threshold matrices for a colour range.
    const makeRange = (lower, upper) => {
      const low = track(new cv.Mat(
        hsv.rows,
        hsv.cols,
        hsv.type(),
        new cv.Scalar(lower[0], lower[1], lower[2], 0)
      ));
      const high = track(new cv.Mat(
        hsv.rows,
        hsv.cols,
        hsv.type(),
        new cv.Scalar(upper[0], upper[1], upper[2], 0)
      ));
      return { low, high };
    };

    const green = makeRange([35, 35, 25], [90, 255, 255]);
    const yellow = makeRange([20, 40, 40], [34, 255, 255]);
    const brown = makeRange([5, 45, 20], [19, 255, 200]);

    // Keep pixels that fall inside each colour range.
    cv.inRange(hsv, green.low, green.high, greenMask);
    cv.inRange(hsv, yellow.low, yellow.high, yellowMask);
    cv.inRange(hsv, brown.low, brown.high, brownMask);

    // Combine the three masks to estimate the detected leaf-colour area.
    const leafMask = track(new cv.Mat());
    cv.bitwise_or(greenMask, yellowMask, leafMask);
    cv.bitwise_or(leafMask, brownMask, leafMask);

    // Keep the yellow and brown pixels separately for counting and contours.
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

    // Draw detected yellow and brown regions on a copy of the original image.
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
          cv.drawContours(output, contours, i, color, 2);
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

    cv.imshow(canvas, output);

    let severity = "Mild";
    if (affectedPercent >= 15) severity = "High";
    else if (affectedPercent >= 5) severity = "Moderate";

    // Return plain values; disease matching is handled by LeafAnalyzer.
    return {
      brownPercent: brownPercent.toFixed(2),
      yellowPercent: yellowPercent.toFixed(2),
      affectedPercent: affectedPercent.toFixed(2),
      brownSpots,
      yellowSpots,
      severity
    };
  } finally {
    // OpenCV Mat objects use manually managed memory, so release every tracked Mat.
    mats.forEach((mat) => {
      try {
        mat.delete();
      } catch (cleanupError) {
        console.error("OpenCV matrix cleanup failed:", cleanupError);
      }
    });
  }
}
