"""
YOLOv8 Object Detector Training Script
Trains YOLOv8 model to detect lost objects in CCTV footage
"""
from ultralytics import YOLO
import torch
import os

def train_detector():
    """Train YOLOv8 model for object detection"""
    
    # Check if CUDA is available
    device = 'cuda' if torch.cuda.is_available() else 'cpu'
    print(f'Using device: {device}')
    
    # Initialize YOLOv8 model with pretrained weights
    model = YOLO('yolov8n.pt')  # Start with nano for faster training, can use yolov8s.pt or yolov8m.pt
    
    # Training parameters
    results = model.train(
        data='data.yaml',  # Path to data config
        epochs=100,  # Number of epochs (50-100 as specified)
        imgsz=640,  # Image size
        batch=16,  # Batch size
        device=device,
        workers=4,  # Number of workers
        project='runs/detect',  # Project directory
        name='lost_object_detector',  # Experiment name
        exist_ok=True,  # Overwrite existing experiment
        pretrained=True,  # Use pretrained weights
        optimizer='Adam',  # Optimizer
        verbose=True,  # Verbose output
        seed=42,  # Random seed
        deterministic=True,  # Deterministic training
        # Augmentation settings
        hsv_h=0.015,  # HSV-Hue augmentation
        hsv_s=0.7,  # HSV-Saturation augmentation
        hsv_v=0.4,  # HSV-Value augmentation
        degrees=10.0,  # Rotation augmentation
        translate=0.1,  # Translation augmentation
        scale=0.5,  # Scale augmentation
        shear=2.0,  # Shear augmentation
        perspective=0.0,  # Perspective augmentation
        flipud=0.0,  # Vertical flip probability
        fliplr=0.5,  # Horizontal flip probability
        mosaic=1.0,  # Mosaic augmentation probability
        mixup=0.1,  # Mixup augmentation probability
        copy_paste=0.0,  # Copy-paste augmentation probability
    )
    
    # Print results
    print("\n" + "="*50)
    print("Training Results:")
    print("="*50)
    print(f"mAP50: {results.results_dict.get('metrics/mAP50(B)', 'N/A')}")
    print(f"mAP50-95: {results.results_dict.get('metrics/mAP50-95(B)', 'N/A')}")
    print(f"Precision: {results.results_dict.get('metrics/precision(B)', 'N/A')}")
    print(f"Recall: {results.results_dict.get('metrics/recall(B)', 'N/A')}")
    print("="*50)
    
    # Save best model
    best_model_path = results.save_dir / 'weights' / 'best.pt'
    if best_model_path.exists():
        import shutil
        shutil.copy(best_model_path, 'best.pt')
        print(f"\n✅ Best model saved to: best.pt")
        print(f"   mAP50: {results.results_dict.get('metrics/mAP50(B)', 'N/A')}")
        
        # Check if mAP >= 0.90
        map50 = results.results_dict.get('metrics/mAP50(B)', 0)
        if map50 >= 0.90:
            print(f"✅ mAP50 ({map50:.3f}) >= 0.90 - Target achieved!")
        else:
            print(f"⚠️  mAP50 ({map50:.3f}) < 0.90 - Consider training for more epochs or adjusting hyperparameters")
    else:
        print("⚠️  Best model not found. Check training logs.")
    
    return results

if __name__ == '__main__':
    print("="*50)
    print("YOLOv8 Lost Object Detector Training")
    print("="*50)
    print("\nMake sure you have:")
    print("1. Prepared your dataset in datasets/detector/")
    print("2. Created data.yaml with correct paths")
    print("3. Installed all requirements")
    print("\nStarting training...\n")
    
    try:
        results = train_detector()
        print("\n✅ Training completed successfully!")
    except Exception as e:
        print(f"\n❌ Training failed: {e}")
        import traceback
        traceback.print_exc()




