# Object Detector (YOLOv8)

This directory contains the YOLOv8-based object detector for identifying lost objects in CCTV footage.

## Setup

1. **Install Dependencies**
   ```bash
   pip install -r ../requirements.txt
   ```

2. **Prepare Dataset**
   - Place training images in `../datasets/detector/images/train/`
   - Place validation images in `../datasets/detector/images/val/`
   - Create YOLO format labels in `../datasets/detector/labels/train/` and `../datasets/detector/labels/val/`
   - Each label file should be a `.txt` file with format: `class_id center_x center_y width height` (normalized 0-1)

3. **Update data.yaml**
   - Ensure paths in `data.yaml` are correct relative to this directory

## Training

```bash
python train.py
```

### Training Parameters

- **Epochs**: 50-100 (as specified)
- **Image Size**: 640x640
- **Batch Size**: 16 (adjust based on GPU memory)
- **Augmentations**: Mosaic, Mixup, Color Jitter, Rotation, Scale
- **Target mAP**: ≥ 0.90 on validation set

### Expected Output

- `best.pt`: Best model weights (saved automatically)
- Training logs in `runs/detect/lost_object_detector/`
- mAP, precision, recall metrics

## Model Architecture

- **Base Model**: YOLOv8 (nano/small/medium)
- **Input**: 640x640 RGB images
- **Output**: Bounding boxes with confidence scores
- **Classes**: 1 (lost objects)

## Usage

After training, use `best.pt` in the inference pipeline:

```python
from ultralytics import YOLO
model = YOLO('best.pt')
results = model('path/to/image.jpg')
```

## Troubleshooting

- **Low mAP**: Increase epochs, check dataset quality, adjust augmentation
- **Out of Memory**: Reduce batch size or image size
- **Slow Training**: Use GPU (CUDA), reduce image size




