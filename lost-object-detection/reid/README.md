# ReID Model (ResNet50 + Triplet Loss)

Re-identification model for matching query objects with detected objects in video.

## Architecture

- **Backbone**: ResNet50 (pretrained on ImageNet)
- **Embedding Dimension**: 512
- **Loss Function**: Triplet Margin Loss with Hard Mining
- **Optimizer**: Adam (lr=1e-4)
- **Normalization**: L2 normalization

## Dataset Structure

```
datasets/reid/
├── train/
│   ├── instance_001/
│   │   ├── img1.jpg
│   │   ├── img2.jpg
│   │   └── ...
│   ├── instance_002/
│   └── ...
└── val/
    ├── instance_001/
    └── ...
```

Each instance folder contains multiple images of the same object from different angles/conditions.

## Training

```bash
python train_reid.py
```

### Parameters

- **Epochs**: 20-30
- **Batch Size**: 32
- **Learning Rate**: 1e-4
- **Embedding Dim**: 512
- **Triplet Margin**: 0.3

### Augmentations

- Random horizontal flip
- Color jitter (brightness, contrast, saturation, hue)
- Random rotation (±10°)
- Random affine transformation

## Usage

```python
import torch
from train_reid import ResNet50ReID

# Load model
checkpoint = torch.load('reid_model.pth')
model = ResNet50ReID(embedding_dim=checkpoint['embedding_dim'])
model.load_state_dict(checkpoint['model_state_dict'])
model.eval()

# Get embedding
embedding = model(image_tensor, return_embedding=True)
```

## Output

- `reid_model.pth`: Trained model weights




