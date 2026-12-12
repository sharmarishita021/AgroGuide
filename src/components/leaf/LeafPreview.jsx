// import React from "react";

// // Original image on the left, processed canvas on the right
// export default function LeafPreview({ image, imageRef, canvasRef }) {
//   return (
//     <div className="leaf-images">
//       <figure className="leaf-frame">
//         <figcaption className="leaf-frame__label">Original Image</figcaption>
//         <div className="leaf-frame__body">
//           <img
//             ref={imageRef}
//             src={image}
//             alt="Uploaded leaf"
//             onLoad={() => {}}
//             className="leaf-frame__media"
//           />
//         </div>
//       </figure>

//       <figure className="leaf-frame leaf-frame--processed">
//         <figcaption className="leaf-frame__label">Processed Image</figcaption>
//         <div className="leaf-frame__body">
//           <canvas ref={canvasRef} className="leaf-frame__media" />
//         </div>
//       </figure>
//     </div>
//   );
// }

import React from "react";

export default function LeafPreview({
  image,
  imageRef,
  canvasRef,
  onImageLoad,
  showProcessed
}) {
  return (
    <div className="leaf-images">

      <figure className="leaf-frame">
        <figcaption className="leaf-frame__label">
          Original Image
        </figcaption>

        <div className="leaf-frame__body">
          <img
            ref={imageRef}
            src={image}
            alt="Uploaded leaf"
            onLoad={onImageLoad}
            className="leaf-frame__media"
          />
        </div>
      </figure>

      <figure className="leaf-frame leaf-frame--processed">
        <figcaption className="leaf-frame__label">
          Detected Leaf Spots
        </figcaption>

        <div className="leaf-frame__body">
          <canvas
            ref={canvasRef}
            className="leaf-frame__media"
            style={{
              display: showProcessed ? "block" : "none"
            }}
          />

          {!showProcessed && (
            <p>Processed image will appear here.</p>
          )}
        </div>
      </figure>

    </div>
  );
}
