import face_recognition
import numpy as np
import json
from PIL import Image
import io

class FaceRecognitionService:
    def __init__(self):
        # Cache for compiled model - initialized once
        self.model = 'hog'  # Faster than 'cnn'
    
    @staticmethod
    def encode_face(image_data):
        """
        Encode a face from image data - FAST VERSION
        Returns: face encoding as list or None if no face found
        """
        try:
            # Load image from bytes
            image = face_recognition.load_image_file(io.BytesIO(image_data))
            
            # Use HOG model (faster than CNN, good enough for registration)
            face_locations = face_recognition.face_locations(image, model='hog')
            
            if len(face_locations) == 0:
                return None, "No face detected in the image"
            
            if len(face_locations) > 1:
                return None, "Multiple faces detected. Please provide an image with only one face"
            
            # Get face encodings (128-D vectors)
            face_encodings = face_recognition.face_encodings(image, face_locations, num_jitters=1)
            
            if len(face_encodings) == 0:
                return None, "Could not encode face"
            
            # Convert numpy array to list for JSON serialization
            encoding = face_encodings[0].tolist()
            return encoding, None
            
        except Exception as e:
            return None, f"Error processing image: {str(e)}"
    
    @staticmethod
    def recognize_face(image_data, known_encodings_dict):
        """
        Recognize a face from image data - OPTIMIZED FOR SPEED
        known_encodings_dict: {employee_id: [encoding_list]}
        Returns: (employee_id, distance) or (None, None)
        """
        try:
            # Load and encode the image
            image = face_recognition.load_image_file(io.BytesIO(image_data))
            face_locations = face_recognition.face_locations(image, model='hog')
            
            if len(face_locations) == 0:
                return None, None, "No face detected in image"
            
            if len(face_locations) > 1:
                # Use first face if multiple detected
                print(f"Warning: Multiple faces detected ({len(face_locations)}), using first face")
            
            # num_jitters=1 for SPEED (default is 1, can be reduced for faster results)
            face_encodings = face_recognition.face_encodings(image, face_locations, num_jitters=1)
            
            if len(face_encodings) == 0:
                return None, None, "Could not encode face from image"
            
            unknown_encoding = face_encodings[0]
            
            # Batch distance calculation (faster than loop)
            best_match = None
            best_distance = 1.0
            tolerance = 0.6  # Standard threshold
            
            # Convert all known encodings to array for batch processing
            employee_ids = list(known_encodings_dict.keys())
            if employee_ids:
                known_encodings_array = np.array([known_encodings_dict[eid] for eid in employee_ids])
                
                # Batch compute distances (much faster than loop)
                distances = face_recognition.face_distance(known_encodings_array, unknown_encoding)
                
                # Find best match
                best_idx = np.argmin(distances)
                best_distance = distances[best_idx]
                
                print(f"Best match distance: {best_distance:.4f} (threshold: {tolerance})")
                
                if best_distance < tolerance:
                    best_match = employee_ids[best_idx]
                    print(f"✅ Face matched! Employee ID: {best_match}, Distance: {best_distance:.4f}")
                    return best_match, best_distance, None
                else:
                    print(f"❌ No match found. Best distance: {best_distance:.4f} > threshold: {tolerance}")
                    return None, None, f"Face not recognized (distance: {best_distance:.4f})"
            else:
                return None, None, "No registered employees to compare"
                
        except Exception as e:
            print(f"Error recognizing face: {str(e)}")
            return None, None, f"Error recognizing face: {str(e)}"