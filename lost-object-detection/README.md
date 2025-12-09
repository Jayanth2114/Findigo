# Lost Object Detection in CCTV Footage

Complete AI system for detecting and identifying lost objects in CCTV video footage with ≥95% accuracy.

## 🎯 Project Goal

Given a single image of a lost object (bottle, bag, chain, keys, etc.), this system:
1. Detects all objects in each CCTV frame using YOLOv8
2. Tracks objects across frames using ByteTrack
3. Computes embeddings for each object track using ResNet50 ReID
4. Compares them with the query object using cosine similarity
5. Finds matching objects with ≥95% identification accuracy

## 📁 Project Structure

```
lost-object-detection/
├── detector/              # YOLOv8 object detector
│   ├── data.yaml         # Dataset configuration
│   ├── train.py          # Training script
│   └── best.pt           # Trained model (after training)
│
├── reid/                  # Re-identification model
│   ├── train_reid.py     # Training script
│   └── reid_model.pth    # Trained model (after training)
│
├── inference/             # Inference pipeline
│   ├── bytetrack/        # ByteTrack tracker
│   │   └── tracker.py
│   ├── infer_video.py    # Main inference script
│   └── utils.py          # Utility functions
│
├── datasets/              # Dataset directories
│   ├── detector/         # Detection dataset
│   ├── reid/             # ReID dataset
│   └── query/            # Query images
│
└── requirements.txt       # Python dependencies
```

## 🚀 Quick Start

### 1. Installation

```bash
# Install dependencies
pip install -r requirements.txt
```

### 2. Prepare Datasets

#### Detection Dataset
```
datasets/detector/
├── images/
│   ├── train/          # Training images
│   └── val/            # Validation images
└── labels/
    ├── train/          # YOLO format labels
    └── val/
```

#### ReID Dataset
```
datasets/reid/
├── train/
│   ├── instance_001/   # Multiple images of same object
│   ├── instance_002/
│   └── ...
└── val/
    └── ...
```

### 3. Train Models

#### Train Detector
```bash
cd detector
python train.py
# Output: best.pt (target mAP ≥ 0.90)
```

#### Train ReID Model
```bash
cd reid
python train_reid.py
# Output: reid_model.pth
```

### 4. Run Inference

```bash
cd inference
python infer_video.py \
    --video path/to/video.mp4 \
    --query path/to/query.jpg \
    --detector ../detector/best.pt \
    --reid ../reid/reid_model.pth \
    --threshold 0.78 \
    --output output_video.mp4 \
    --visualize
```

## 📊 Accuracy Boosting Techniques

### 1. Augmentations
- Blur, contrast, brightness adjustments
- Rotation, scale, compression artifacts
- Low-light augmentation
- CCTV noise simulation

### 2. Embedding Stability
- Exponential Moving Average (EMA): `embedding_avg = 0.6 * old + 0.4 * new`
- Track-level averaging across frames
- Minimum 3 frames required for match

### 3. Threshold Calibration
```python
from inference.utils import calibrate_threshold
optimal_threshold, metrics = calibrate_threshold(validation_data, model)
```

## 🔧 Configuration

### Detection Parameters
- **Model**: YOLOv8 (nano/small/medium)
- **Input Size**: 640x640
- **Epochs**: 50-100
- **Target mAP**: ≥ 0.90

### ReID Parameters
- **Backbone**: ResNet50
- **Embedding Dim**: 512
- **Loss**: Triplet Margin Loss
- **Learning Rate**: 1e-4
- **Epochs**: 20-30

### Tracking Parameters
- **Tracker**: ByteTrack
- **Track Threshold**: 0.5
- **High Threshold**: 0.6
- **Match Threshold**: 0.8
- **Min Hits**: 3 frames

### Matching Parameters
- **Similarity Threshold**: 0.78 (default, can be calibrated)
- **Min Track Frames**: 3
- **EMA Alpha**: 0.6

## 📈 Expected Performance

- **Detection mAP**: ≥ 0.90
- **ReID Accuracy**: ≥ 95% on validation set
- **End-to-End Accuracy**: ≥ 95% identification rate
- **Processing Speed**: Real-time on GPU (30+ FPS)

## 🛠️ Hardware Requirements

### Minimum
- CPU: 4 cores
- RAM: 8GB
- GPU: NVIDIA GTX 1060 (6GB) or equivalent

### Recommended
- CPU: 8+ cores
- RAM: 16GB+
- GPU: NVIDIA RTX 3060 (12GB) or better

## 📝 Output Format

Results are saved to `detected_matches.json`:

```json
{
  "total_matches": 5,
  "matches": [
    {
      "frame_number": 1234,
      "track_id": 42,
      "bbox": [100, 200, 300, 400],
      "similarity_score": 0.856,
      "track_length": 15
    }
  ],
  "threshold_used": 0.78
}
```

## 🔍 Troubleshooting

### Low Detection Accuracy
- Increase training epochs
- Improve dataset quality
- Adjust augmentation parameters
- Use larger YOLOv8 model (s/m instead of n)

### Low ReID Accuracy
- Collect more diverse training data
- Increase number of instances
- Adjust triplet margin
- Use stronger augmentations

### Slow Processing
- Use GPU (CUDA)
- Reduce video resolution
- Reduce batch size
- Use smaller models

### No Matches Found
- Lower similarity threshold
- Check query image quality
- Verify object appears in video
- Increase min_track_frames

## 📚 References

- [YOLOv8](https://github.com/ultralytics/ultralytics)
- [ByteTrack](https://github.com/ifzhang/ByteTrack)
- [PyTorch Metric Learning](https://github.com/KevinMusgrave/pytorch-metric-learning)

## 📄 License

MIT License




