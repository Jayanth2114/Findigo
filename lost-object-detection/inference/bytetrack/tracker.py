"""
ByteTrack: A Simple and Strong Baseline for Multi-Object Tracking
Simplified implementation for lost object tracking
"""
import numpy as np
from collections import OrderedDict
from filterpy.kalman import KalmanFilter

class Track:
    """Track class for ByteTrack"""
    def __init__(self, bbox, track_id, frame_id, score):
        self.track_id = track_id
        self.bbox = np.array(bbox)  # [x1, y1, x2, y2]
        self.score = score
        self.frame_id = frame_id
        self.state = 'tentative'  # 'tentative', 'confirmed', 'lost'
        self.time_since_update = 0
        self.history = []
        
        # Initialize Kalman Filter
        self.kf = KalmanFilter(dim_x=7, dim_z=4)
        self._init_kalman_filter(bbox)
    
    def _init_kalman_filter(self, bbox):
        """Initialize Kalman filter with bounding box"""
        x1, y1, x2, y2 = bbox
        cx, cy = (x1 + x2) / 2, (y1 + y2) / 2
        w, h = x2 - x1, y2 - y1
        
        # State: [cx, cy, s, r, vx, vy, vs]
        # s = scale (area), r = aspect ratio
        self.kf.x = np.array([cx, cy, w * h, h / w, 0, 0, 0], dtype=np.float32)
        
        # State transition matrix
        self.kf.F = np.array([
            [1, 0, 0, 0, 1, 0, 0],
            [0, 1, 0, 0, 0, 1, 0],
            [0, 0, 1, 0, 0, 0, 1],
            [0, 0, 0, 1, 0, 0, 0],
            [0, 0, 0, 0, 1, 0, 0],
            [0, 0, 0, 0, 0, 1, 0],
            [0, 0, 0, 0, 0, 0, 1]
        ], dtype=np.float32)
        
        # Measurement matrix
        self.kf.H = np.array([
            [1, 0, 0, 0, 0, 0, 0],
            [0, 1, 0, 0, 0, 0, 0],
            [0, 0, 1, 0, 0, 0, 0],
            [0, 0, 0, 1, 0, 0, 0]
        ], dtype=np.float32)
        
        # Covariance matrices
        self.kf.P *= 10
        self.kf.R[2:, 2:] *= 10
        self.kf.Q[-1, -1] *= 0.01
        self.kf.Q[4:, 4:] *= 0.01
    
    def predict(self):
        """Predict next state"""
        self.kf.predict()
        self.time_since_update += 1
    
    def update(self, bbox, score):
        """Update track with new detection"""
        x1, y1, x2, y2 = bbox
        cx, cy = (x1 + x2) / 2, (y1 + y2) / 2
        w, h = x2 - x1, y2 - y1
        
        measurement = np.array([cx, cy, w * h, h / w], dtype=np.float32)
        self.kf.update(measurement)
        
        self.bbox = np.array(bbox)
        self.score = score
        self.time_since_update = 0
        self.history.append(bbox)
        
        if self.state == 'tentative':
            self.state = 'confirmed'
    
    def get_state(self):
        """Get current bounding box state"""
        state = self.kf.x
        cx, cy, s, r = state[0], state[1], state[2], state[3]
        w = np.sqrt(s * r)
        h = s / w
        
        return np.array([cx - w/2, cy - h/2, cx + w/2, cy + h/2])

class ByteTracker:
    """ByteTrack tracker"""
    def __init__(self, frame_rate=30, track_thresh=0.5, high_thresh=0.6, match_thresh=0.8):
        self.frame_rate = frame_rate
        self.track_thresh = track_thresh
        self.high_thresh = high_thresh
        self.match_thresh = match_thresh
        
        self.tracked_tracks = OrderedDict()  # Confirmed tracks
        self.lost_tracks = OrderedDict()  # Lost tracks
        self.removed_tracks = OrderedDict()  # Removed tracks
        
        self.frame_id = 0
        self.next_id = 1
        
        # Track management parameters
        self.max_time_lost = 30  # Frames to keep lost tracks
        self.min_hits = 3  # Minimum hits to confirm track
    
    def update(self, detections):
        """
        Update tracker with new detections
        
        Args:
            detections: List of [x1, y1, x2, y2, score] detections
        
        Returns:
            List of active tracks
        """
        self.frame_id += 1
        
        # Separate detections by score
        high_score_dets = [d for d in detections if d[4] >= self.high_thresh]
        low_score_dets = [d for d in detections if self.track_thresh <= d[4] < self.high_thresh]
        
        # Predict current tracks
        for track in list(self.tracked_tracks.values()):
            track.predict()
        
        for track in list(self.lost_tracks.values()):
            track.predict()
        
        # Match high score detections with tracked tracks
        matches, unmatched_dets, unmatched_tracks = self._associate_detections_to_tracks(
            high_score_dets, list(self.tracked_tracks.values())
        )
        
        # Update matched tracks
        for det_idx, track_idx in matches:
            self.tracked_tracks[track_idx].update(high_score_dets[det_idx][:4], high_score_dets[det_idx][4])
        
        # Handle unmatched detections (create new tracks)
        for det_idx in unmatched_dets:
            track = Track(high_score_dets[det_idx][:4], self.next_id, self.frame_id, high_score_dets[det_idx][4])
            self.tracked_tracks[self.next_id] = track
            self.next_id += 1
        
        # Match low score detections with lost tracks
        if len(low_score_dets) > 0 and len(self.lost_tracks) > 0:
            matches_low, unmatched_low_dets, unmatched_lost_tracks = self._associate_detections_to_tracks(
                low_score_dets, list(self.lost_tracks.values())
            )
            
            for det_idx, track_idx in matches_low:
                self.lost_tracks[track_idx].update(low_score_dets[det_idx][:4], low_score_dets[det_idx][4])
                self.tracked_tracks[track_idx] = self.lost_tracks.pop(track_idx)
        
        # Move unmatched tracks to lost
        for track_idx in unmatched_tracks:
            track = self.tracked_tracks.pop(track_idx)
            if track.time_since_update < self.max_time_lost:
                self.lost_tracks[track_idx] = track
            else:
                self.removed_tracks[track_idx] = track
        
        # Remove old lost tracks
        for track_idx in list(self.lost_tracks.keys()):
            if self.lost_tracks[track_idx].time_since_update >= self.max_time_lost:
                self.removed_tracks[track_idx] = self.lost_tracks.pop(track_idx)
        
        # Return active tracks (confirmed and have enough hits)
        active_tracks = []
        for track in self.tracked_tracks.values():
            if track.state == 'confirmed' and len(track.history) >= self.min_hits:
                active_tracks.append({
                    'track_id': track.track_id,
                    'bbox': track.bbox.tolist(),
                    'score': track.score,
                    'frame_id': track.frame_id
                })
        
        return active_tracks
    
    def _associate_detections_to_tracks(self, detections, tracks):
        """Associate detections to tracks using IoU"""
        if len(tracks) == 0:
            return [], list(range(len(detections))), []
        
        if len(detections) == 0:
            return [], [], list(range(len(tracks)))
        
        # Compute IoU matrix
        iou_matrix = np.zeros((len(detections), len(tracks)))
        for i, det in enumerate(detections):
            for j, track in enumerate(tracks):
                iou_matrix[i, j] = self._compute_iou(det[:4], track.get_state())
        
        # Greedy matching
        matches = []
        unmatched_dets = list(range(len(detections)))
        unmatched_tracks = list(range(len(tracks)))
        
        # Sort by IoU descending
        indices = np.unravel_index(np.argsort(-iou_matrix, axis=None), iou_matrix.shape)
        
        for i, j in zip(indices[0], indices[1]):
            if i in unmatched_dets and j in unmatched_tracks and iou_matrix[i, j] > self.match_thresh:
                matches.append((i, j))
                unmatched_dets.remove(i)
                unmatched_tracks.remove(j)
        
        return matches, unmatched_dets, unmatched_tracks
    
    def _compute_iou(self, box1, box2):
        """Compute IoU between two boxes"""
        x1_min, y1_min, x1_max, y1_max = box1
        x2_min, y2_min, x2_max, y2_max = box2
        
        inter_x_min = max(x1_min, x2_min)
        inter_y_min = max(y1_min, y2_min)
        inter_x_max = min(x1_max, x2_max)
        inter_y_max = min(y1_max, y2_max)
        
        if inter_x_max < inter_x_min or inter_y_max < inter_y_min:
            return 0.0
        
        inter_area = (inter_x_max - inter_x_min) * (inter_y_max - inter_y_min)
        box1_area = (x1_max - x1_min) * (y1_max - y1_min)
        box2_area = (x2_max - x2_min) * (y2_max - y2_min)
        union_area = box1_area + box2_area - inter_area
        
        if union_area == 0:
            return 0.0
        
        return inter_area / union_area




