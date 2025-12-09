"""
Full Video Inference Pipeline
Detects and tracks objects in CCTV footage, then matches with query image
"""
import cv2
import torch
import numpy as np
import json
from pathlib import Path
from ultralytics import YOLO
from tqdm import tqdm
import sys
import os

# Add paths
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from bytetrack.tracker import ByteTracker
from utils import embed_image, average_embeddings, cosine_similarity
from reid.train_reid import ResNet50ReID

class VideoInferencePipeline:
    """Complete inference pipeline for lost object detection"""
    
    def __init__(self, detector_path, reid_path, query_image_path, device='cuda'):
        self.device = device if torch.cuda.is_available() else 'cpu'
        print(f"Using device: {self.device}")
        
        # Load YOLOv8 detector
        print("Loading YOLOv8 detector...")
        self.detector = YOLO(detector_path)
        
        # Load ReID model
        print("Loading ReID model...")
        checkpoint = torch.load(reid_path, map_location=self.device)
        self.reid_model = ResNet50ReID(embedding_dim=checkpoint['embedding_dim']).to(self.device)
        self.reid_model.load_state_dict(checkpoint['model_state_dict'])
        self.reid_model.eval()
        
        # Load and embed query image
        print(f"Loading query image: {query_image_path}")
        self.query_embedding = embed_image(self.reid_model, query_image_path, self.device)
        print(f"Query embedding shape: {self.query_embedding.shape}")
        
        # Initialize tracker
        self.tracker = ByteTracker(frame_rate=30, track_thresh=0.5, high_thresh=0.6, match_thresh=0.8)
        
        # Track storage: track_id -> list of embeddings
        self.track_embeddings = {}
        self.track_frames = {}  # track_id -> list of frame numbers
        self.matches = []  # Detected matches
        
        # Parameters
        self.similarity_threshold = 0.78  # Default threshold
        self.min_track_frames = 3  # Minimum frames for match
        
    def process_video(self, video_path, output_path=None, visualize=False):
        """
        Process video frame by frame
        
        Args:
            video_path: Path to input video
            output_path: Optional path to save output video
            visualize: Whether to visualize results
        
        Returns:
            List of matches
        """
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            raise ValueError(f"Cannot open video: {video_path}")
        
        fps = int(cap.get(cv2.CAP_PROP_FPS))
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        
        print(f"Video info: {width}x{height}, {fps} FPS, {total_frames} frames")
        
        # Video writer for output
        writer = None
        if output_path:
            fourcc = cv2.VideoWriter_fourcc(*'mp4v')
            writer = cv2.VideoWriter(output_path, fourcc, fps, (width, height))
        
        frame_id = 0
        
        print("\nProcessing video...")
        pbar = tqdm(total=total_frames)
        
        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break
            
            frame_id += 1
            
            # Run YOLO detection
            results = self.detector(frame, conf=0.5, verbose=False)
            
            # Extract detections
            detections = []
            if len(results) > 0 and results[0].boxes is not None:
                boxes = results[0].boxes
                for box in boxes:
                    x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()
                    conf = box.conf[0].cpu().numpy()
                    detections.append([x1, y1, x2, y2, conf])
            
            # Update tracker
            active_tracks = self.tracker.update(detections)
            
            # Process each track
            for track in active_tracks:
                track_id = track['track_id']
                bbox = track['bbox']
                x1, y1, x2, y2 = map(int, bbox)
                
                # Crop object from frame
                crop = frame[y1:y2, x1:x2]
                if crop.size == 0:
                    continue
                
                # Compute embedding
                try:
                    # Convert BGR to RGB and resize
                    crop_rgb = cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)
                    crop_pil = cv2.resize(crop_rgb, (256, 128))
                    crop_tensor = torch.from_numpy(crop_pil).permute(2, 0, 1).float() / 255.0
                    crop_tensor = crop_tensor.unsqueeze(0)
                    
                    # Normalize
                    mean = torch.tensor([0.485, 0.456, 0.406]).view(1, 3, 1, 1)
                    std = torch.tensor([0.229, 0.224, 0.225]).view(1, 3, 1, 1)
                    crop_tensor = (crop_tensor - mean) / std
                    
                    embedding = embed_image(self.reid_model, crop_tensor, self.device)
                    
                    # Store embedding
                    if track_id not in self.track_embeddings:
                        self.track_embeddings[track_id] = []
                        self.track_frames[track_id] = []
                    
                    self.track_embeddings[track_id].append(embedding)
                    self.track_frames[track_id].append(frame_id)
                    
                    # Compute rolling average
                    avg_embedding = average_embeddings(self.track_embeddings[track_id], alpha=0.6)
                    
                    # Compare with query
                    if avg_embedding is not None:
                        similarity = cosine_similarity(self.query_embedding, avg_embedding)
                        
                        # Check if match
                        if similarity >= self.similarity_threshold and len(self.track_embeddings[track_id]) >= self.min_track_frames:
                            # Check if we already recorded this match
                            existing_match = next((m for m in self.matches if m['track_id'] == track_id), None)
                            
                            if not existing_match:
                                self.matches.append({
                                    'frame_number': frame_id,
                                    'track_id': track_id,
                                    'bbox': bbox,
                                    'similarity_score': float(similarity),
                                    'track_length': len(self.track_embeddings[track_id])
                                })
                                print(f"\n✅ Match found! Frame {frame_id}, Track {track_id}, Similarity: {similarity:.3f}")
                except Exception as e:
                    # Skip frames with errors
                    continue
            
            # Visualize
            if visualize or writer:
                vis_frame = frame.copy()
                
                # Draw tracks
                for track in active_tracks:
                    x1, y1, x2, y2 = map(int, track['bbox'])
                    track_id = track['track_id']
                    
                    # Check if this is a match
                    match = next((m for m in self.matches if m['track_id'] == track_id), None)
                    color = (0, 255, 0) if match else (255, 0, 0)
                    
                    cv2.rectangle(vis_frame, (x1, y1), (x2, y2), color, 2)
                    cv2.putText(vis_frame, f"ID:{track_id}", (x1, y1-10),
                               cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)
                    
                    if match:
                        cv2.putText(vis_frame, f"Match: {match['similarity_score']:.2f}",
                                   (x1, y2+20), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
                
                if writer:
                    writer.write(vis_frame)
                
                if visualize:
                    cv2.imshow('Detection', vis_frame)
                    if cv2.waitKey(1) & 0xFF == ord('q'):
                        break
            
            pbar.update(1)
        
        cap.release()
        if writer:
            writer.release()
        if visualize:
            cv2.destroyAllWindows()
        
        pbar.close()
        
        print(f"\n✅ Processing complete!")
        print(f"   Total matches found: {len(self.matches)}")
        
        return self.matches
    
    def save_results(self, output_path='detected_matches.json'):
        """Save detection results to JSON"""
        results = {
            'query_image': str(self.query_embedding.shape),
            'total_matches': len(self.matches),
            'matches': self.matches,
            'threshold_used': self.similarity_threshold
        }
        
        with open(output_path, 'w') as f:
            json.dump(results, f, indent=2)
        
        print(f"Results saved to: {output_path}")

def main():
    """Main function"""
    import argparse
    
    parser = argparse.ArgumentParser(description='Lost Object Detection in CCTV Video')
    parser.add_argument('--video', type=str, required=True, help='Path to input video')
    parser.add_argument('--query', type=str, required=True, help='Path to query image')
    parser.add_argument('--detector', type=str, default='../detector/best.pt', help='Path to detector model')
    parser.add_argument('--reid', type=str, default='../reid/reid_model.pth', help='Path to ReID model')
    parser.add_argument('--output', type=str, default=None, help='Path to output video')
    parser.add_argument('--threshold', type=float, default=0.78, help='Similarity threshold')
    parser.add_argument('--visualize', action='store_true', help='Visualize results')
    parser.add_argument('--results', type=str, default='detected_matches.json', help='Path to save results JSON')
    
    args = parser.parse_args()
    
    # Initialize pipeline
    pipeline = VideoInferencePipeline(
        detector_path=args.detector,
        reid_path=args.reid,
        query_image_path=args.query,
        device='cuda' if torch.cuda.is_available() else 'cpu'
    )
    
    pipeline.similarity_threshold = args.threshold
    
    # Process video
    matches = pipeline.process_video(
        video_path=args.video,
        output_path=args.output,
        visualize=args.visualize
    )
    
    # Save results
    pipeline.save_results(args.results)
    
    print("\n" + "="*50)
    print("Summary:")
    print("="*50)
    print(f"Total matches: {len(matches)}")
    for match in matches:
        print(f"  Frame {match['frame_number']}: Track {match['track_id']}, "
              f"Similarity: {match['similarity_score']:.3f}")
    print("="*50)

if __name__ == '__main__':
    main()




