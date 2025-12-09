"""
Flask API Server for YOLO Object Detection with ResNet50 ReID
Handles image and video uploads for object detection and matching using Deep Learning
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import cv2
import numpy as np
from ultralytics import YOLO
import torch
import torchvision.transforms as transforms
from torchvision.models import resnet50, ResNet50_Weights
from PIL import Image
import io
import base64
import os
from pathlib import Path
import tempfile

app = Flask(__name__)
CORS(app)

# Global variables for models
yolo_model = None
resnet_model = None
device = None
preprocess = None

def initialize_models():
    """Initialize YOLO and ResNet50 models"""
    global yolo_model, resnet_model, device, preprocess
    
    # Check for GPU
    device = 'cuda' if torch.cuda.is_available() else 'cpu'
    print(f"🚀 Using device: {device}")
    
    # Load YOLOv8 model
    print("📦 Loading YOLOv8 model...")
    yolo_model = YOLO('yolov8n.pt')
    yolo_model.to(device)
    
    # Load ResNet50 model for ReID
    print("🧠 Loading ResNet50 model for Deep Feature Extraction...")
    weights = ResNet50_Weights.DEFAULT
    resnet_model = resnet50(weights=weights)
    resnet_model.eval()
    resnet_model.to(device)
    
    # Define preprocessing transform for ResNet
    preprocess = weights.transforms()
    
    print("✅ All models initialized successfully!")

def extract_features(image, bbox):
    """Extract image region from bounding box"""
    x1, y1, x2, y2 = map(int, bbox)
    h, w = image.shape[:2]
    x1 = max(0, x1)
    y1 = max(0, y1)
    x2 = min(w, x2)
    y2 = min(h, y2)
    
    if x2 <= x1 or y2 <= y1:
        return None
        
    cropped = image[y1:y2, x1:x2]
    return cropped

def get_embedding(image_crop):
    """Generate 2048-dim embedding vector using ResNet50"""
    if image_crop is None or image_crop.size == 0:
        return None
        
    # Convert OpenCV BGR to PIL RGB
    img_rgb = cv2.cvtColor(image_crop, cv2.COLOR_BGR2RGB)
    pil_img = Image.fromarray(img_rgb)
    
    # Preprocess and add batch dimension
    input_tensor = preprocess(pil_img).unsqueeze(0).to(device)
    
    # Extract features
    with torch.no_grad():
        features = resnet_model(input_tensor)
        
    # Flatten and normalize
    features = features.flatten()
    features = features / torch.norm(features)
    
    return features

def compute_similarity(emb1, emb2):
    """Compute Cosine Similarity between two embedding vectors"""
    if emb1 is None or emb2 is None:
        return 0.0
        
    similarity = torch.nn.functional.cosine_similarity(emb1.unsqueeze(0), emb2.unsqueeze(0))
    return float(similarity.item())

def image_to_base64(image):
    """Convert OpenCV image to base64 string"""
    _, buffer = cv2.imencode('.jpg', image)
    img_str = base64.b64encode(buffer).decode('utf-8')
    return f"data:image/jpeg;base64,{img_str}"

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'device': device,
        'models_loaded': yolo_model is not None and resnet_model is not None,
        'model_type': 'ResNet50 + YOLOv8'
    })

@app.route('/api/detect', methods=['POST'])
def detect_objects():
    """Main detection endpoint"""
    try:
        if 'query' not in request.files or 'cctv' not in request.files:
            return jsonify({
                'success': False,
                'message': 'Missing required files: query and cctv'
            }), 400
        
        query_file = request.files['query']
        cctv_file = request.files['cctv']
        threshold = float(request.form.get('threshold', 0.60))
        
        # Read query image
        query_bytes = query_file.read()
        query_np = np.frombuffer(query_bytes, np.uint8)
        query_image = cv2.imdecode(query_np, cv2.IMREAD_COLOR)
        
        # Run YOLO on query image
        query_results = yolo_model(query_image)[0]
        
        # Create annotated query image to show user what we detected
        query_annotated = query_image.copy()
        
        if len(query_results.boxes) == 0:
            query_crop = query_image
            print("⚠️ No object in query, using full image")
        else:
            query_boxes = query_results.boxes.xyxy.cpu().numpy()
            
            # Calculate image center
            img_height, img_width = query_image.shape[:2]
            img_center_x = img_width / 2
            img_center_y = img_height / 2
            
            # Find object closest to center (assumes user centered the item they want)
            min_distance = float('inf')
            closest_idx = 0
            
            for idx, box in enumerate(query_boxes):
                x1, y1, x2, y2 = box
                # Calculate center of bounding box
                box_center_x = (x1 + x2) / 2
                box_center_y = (y1 + y2) / 2
                
                # Calculate distance from image center
                distance = np.sqrt((box_center_x - img_center_x)**2 + (box_center_y - img_center_y)**2)
                
                if distance < min_distance:
                    min_distance = distance
                    closest_idx = idx
            
            # Use the object closest to center
            query_bbox = query_boxes[closest_idx]
            query_crop = extract_features(query_image, query_bbox)
            
            print(f"✅ Selected object #{closest_idx + 1} (nearest to center, distance: {min_distance:.1f}px)")
            
            # Draw bounding box on query image to show user what we're tracking
            x1, y1, x2, y2 = map(int, query_bbox)
            cv2.rectangle(query_annotated, (x1, y1), (x2, y2), (0, 255, 0), 3)
            cv2.putText(query_annotated, "Tracking This Object", (x1, y1 - 10),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0, 255, 0), 2)
            
            # Draw all other detected objects with different color for reference
            for idx, box in enumerate(query_boxes):
                if idx != closest_idx:
                    x1_other, y1_other, x2_other, y2_other = map(int, box)
                    cv2.rectangle(query_annotated, (x1_other, y1_other), (x2_other, y2_other), (255, 0, 0), 2)
                    cv2.putText(query_annotated, "Ignored", (x1_other, y1_other - 10),
                               cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 0, 0), 2)
        
        # Get query embedding
        query_embedding = get_embedding(query_crop)
        
        if query_embedding is None:
            return jsonify({
                'success': False,
                'message': 'Failed to process query image'
            }), 400
        
        # Convert annotated query image to base64 for frontend
        query_annotated_base64 = image_to_base64(query_annotated)
        
        # Save CCTV file to temp
        cctv_bytes = cctv_file.read()
        with tempfile.NamedTemporaryFile(delete=False, suffix='.mp4') as tmp:
            tmp.write(cctv_bytes)
            temp_path = tmp.name
        
        # Process video
        cap = cv2.VideoCapture(temp_path)
        fps = cap.get(cv2.CAP_PROP_FPS)
        if fps == 0:
            fps = 30
        
        frame_interval = int(fps)
        frame_count = 0
        frames_analyzed = 0
        
        all_matches = []
        best_frame_image = None
        highest_score = 0
        
        # Before/After tracking
        before_image = None
        after_image = None
        before_data = None
        after_data = None
        previous_position = None
        object_detected = False
        movement_threshold = 10
        
        print(f"🎥 Processing video... FPS: {fps}, Threshold: {threshold*100}%")
        
        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break
                
            if frame_count % frame_interval == 0:
                frames_analyzed += 1
                results = yolo_model(frame, verbose=False)[0]
                
                annotated_frame = frame.copy()
                frame_best_similarity = 0
                frame_best_bbox = None
                frame_best_match = None
                
                # Find best match in this frame
                for box in results.boxes:
                    bbox = box.xyxy[0].cpu().numpy()
                    detected_crop = extract_features(frame, bbox)
                    detected_embedding = get_embedding(detected_crop)
                    similarity = compute_similarity(query_embedding, detected_embedding)
                    
                    if similarity >= threshold and similarity > frame_best_similarity:
                        frame_best_similarity = similarity
                        frame_best_bbox = bbox
                        frame_best_match = {
                            'bbox': bbox,
                            'similarity': similarity,
                            'confidence': float(box.conf[0])
                        }
                
                # If we found a match in this frame
                if frame_best_match is not None:
                    x1, y1, x2, y2 = map(int, frame_best_bbox)
                    
                    # Draw bounding box
                    cv2.rectangle(annotated_frame, (x1, y1), (x2, y2), (0, 255, 0), 3)
                    label = f"{frame_best_similarity*100:.1f}%"
                    cv2.putText(annotated_frame, label, (x1, y1 - 10),
                               cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0, 255, 0), 2)
                    
                    # Calculate center
                    center_x = (x1 + x2) / 2
                    center_y = (y1 + y2) / 2
                    current_pos = (center_x, center_y)
                    
                    # BEFORE: First detection
                    if before_image is None:
                        before_image = annotated_frame.copy()
                        before_data = {
                            'frame_number': frame_count,
                            'timestamp': round(frame_count / fps, 2),
                            'similarity': round(float(frame_best_similarity), 3),
                            'bbox': [x1, y1, x2, y2],
                            'screenshot': image_to_base64(annotated_frame.copy())
                        }
                        previous_position = current_pos
                        object_detected = True
                        print(f"✨ BEFORE captured at frame {frame_count}, similarity: {frame_best_similarity*100:.1f}%")
                    
                    # Check movement
                    elif previous_position is not None:
                        prev_x, prev_y = previous_position
                        movement_delta = np.sqrt((center_x - prev_x)**2 + (center_y - prev_y)**2)
                        
                        if movement_delta > movement_threshold:
                            after_image = annotated_frame.copy()
                            after_data = {
                                'frame_number': frame_count,
                                'timestamp': round(frame_count / fps, 2),
                                'similarity': round(float(frame_best_similarity), 3),
                                'bbox': [x1, y1, x2, y2],
                                'screenshot': image_to_base64(annotated_frame.copy()),
                                'movement_delta': round(movement_delta, 2)
                            }
                            print(f"🏃 Movement detected: {movement_delta:.1f}px at frame {frame_count}")
                        
                        previous_position = current_pos
                    
                    # Track match
                    match_data = {
                        'frame_number': frame_count,
                        'timestamp': round(frame_count / fps, 2),
                        'bbox': [x1, y1, x2, y2],
                        'similarity_score': round(float(frame_best_similarity), 3),
                        'confidence': round(frame_best_match['confidence'], 3),
                        'class_id': 0,
                        'moved': False,
                        'movement_delta': 0
                    }
                    all_matches.append(match_data)
                    
                    if frame_best_similarity > highest_score:
                        highest_score = frame_best_similarity
                        best_frame_image = annotated_frame.copy()
                
                if best_frame_image is None:
                    best_frame_image = frame.copy()
            
            frame_count += 1
            
            if frames_analyzed > 60:
                break
        
        cap.release()
        os.unlink(temp_path)
        
        all_matches.sort(key=lambda x: x['similarity_score'], reverse=True)
        top_matches = all_matches[:10]
        
        annotated_base64 = ""
        if best_frame_image is not None:
            annotated_base64 = image_to_base64(best_frame_image)
        
        comparison_data = None
        if before_data is not None:
            comparison_data = {
                'before': before_data,
                'after': after_data if after_data is not None else before_data,
                'movement_detected': after_data is not None
            }
        
        return jsonify({
            'success': True,
            'total_matches': len(all_matches),
            'matches': top_matches,
            'annotated_image': annotated_base64,
            'query_annotated_image': query_annotated_base64,
            'threshold_used': threshold,
            'frames_analyzed': frames_analyzed,
            'highest_score': round(highest_score, 3),
            'model': 'ResNet50 + Before/After Detection',
            'comparison': comparison_data,
            'object_detected': object_detected
        })
    
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'message': f'Detection failed: {str(e)}'
        }), 500

if __name__ == '__main__':
    print("🚀 Starting YOLO + ResNet50 Detection Server...")
    initialize_models()
    app.run(host='0.0.0.0', port=5001, debug=True)
