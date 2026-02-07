import { FaceDetector, FilesetResolver } from "@mediapipe/tasks-vision";

export type FaceValidationError = 
  | 'NO_FACE_DETECTED' 
  | 'MULTIPLE_FACES_DETECTED' 
  | 'POOR_LIGHTING_OR_QUALITY' 
  | 'NOT_FRONT_FACING' 
  | 'INITIALIZATION_ERROR'
  | 'DETECTION_ERROR';

export interface FaceValidationResult {
  valid: boolean;
  error?: FaceValidationError;
  confidence?: number;
}

/**
 * Global instance of FaceDetector to avoid re-initializing wasm on every call.
 */
let faceDetector: FaceDetector | null = null;

/**
 * Initializes the MediaPipe Face Detector wasm and model.
 * Loads from official CDN for reliability.
 */
async function getFaceDetector(): Promise<FaceDetector> {
  if (faceDetector) return faceDetector;
  
  try {
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
    );
    faceDetector = await FaceDetector.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
        delegate: "GPU"
      },
      runningMode: "IMAGE"
    });
    return faceDetector;
  } catch (err) {
    console.error("Failed to initialize MediaPipe FaceDetector:", err);
    throw new Error('INITIALIZATION_ERROR');
  }
}

/**
 * Robust Lighting Check: Samples pixel luminance across the input image.
 * Uses a hidden canvas to extract raw RGBA data.
 * Threshold: Average perceived luminance below 40/255 is considered "too dark".
 */
function checkLuminance(input: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement): boolean {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;

  // Use a small fixed sample size for efficiency
  canvas.width = 128;
  canvas.height = 128;
  ctx.drawImage(input, 0, 0, 128, 128);

  const imageData = ctx.getImageData(0, 0, 128, 128);
  const data = imageData.data;
  let totalLuminance = 0;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    
    // Perceived luminance formula (ITU-R BT.709)
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    totalLuminance += luminance;
  }

  const averageLuminance = totalLuminance / (data.length / 4);
  return averageLuminance >= 40;
}

/**
 * Specialized logic for Face Validation (The Gatekeeper).
 * Evaluates face count, confidence scores, geometric symmetry (pose), and lighting quality.
 * 
 * @param input - The image source to validate (Image, Video, or Canvas).
 */
export const validateFaceGeometry = async (
  input: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement
): Promise<FaceValidationResult> => {
  try {
    // 1. Lighting Check (Pre-gate)
    if (!checkLuminance(input)) {
      return { valid: false, error: 'POOR_LIGHTING_OR_QUALITY' };
    }

    const detector = await getFaceDetector();
    const result = detector.detect(input);
    const detections = result.detections;

    // 2. Face Count Check
    if (detections.length === 0) {
      return { valid: false, error: 'NO_FACE_DETECTED' };
    }
    if (detections.length > 1) {
      return { valid: false, error: 'MULTIPLE_FACES_DETECTED' };
    }

    const face = detections[0];
    const confidence = face.categories[0].score;

    // 3. Confidence Threshold Check (0.8)
    if (confidence < 0.8) {
      return { valid: false, error: 'POOR_LIGHTING_OR_QUALITY', confidence };
    }

    // 4. Pose/Orientation Check (Horizontal Symmetry)
    // Keypoints mapping: 0=Right Eye, 1=Left Eye, 2=Nose Tip
    const keypoints = face.keypoints;
    if (keypoints && keypoints.length >= 3) {
      const rightEye = keypoints[0];
      const leftEye = keypoints[1];
      const nose = keypoints[2];

      // Calculate the midpoint between the eyes
      const eyeMidpointX = (rightEye.x + leftEye.x) / 2;
      
      // Calculate horizontal deviation of the nose tip from the eye midpoint
      const horizontalOffset = Math.abs(nose.x - eyeMidpointX);
      const eyeDistance = Math.abs(rightEye.x - leftEye.x);

      // Rule: Nose must be roughly centered (within 25% of the total eye-to-eye distance)
      if (horizontalOffset > eyeDistance * 0.25) {
        return { valid: false, error: 'NOT_FRONT_FACING', confidence };
      }
    } else {
      // If keypoints are missing for some reason but detection exists, treat as quality failure
      return { valid: false, error: 'POOR_LIGHTING_OR_QUALITY', confidence };
    }

    return { 
      valid: true, 
      confidence 
    };

  } catch (error: any) {
    if (error.message === 'INITIALIZATION_ERROR') {
      return { valid: false, error: 'INITIALIZATION_ERROR' };
    }
    console.error("Face Validation Logic Error:", error);
    return { valid: false, error: 'DETECTION_ERROR' };
  }
};