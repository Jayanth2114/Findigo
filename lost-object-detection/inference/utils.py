"""
Utility functions for inference pipeline
Includes embedding computation, similarity calculation, and accuracy boosting
"""
import torch
import torch.nn.functional as F
import numpy as np
from PIL import Image
import cv2
from torchvision import transforms
from sklearn.metrics import roc_curve, auc
import matplotlib.pyplot as plt

# Image preprocessing for ReID
reid_transform = transforms.Compose([
    transforms.Resize((256, 128)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
])

def embed_image(model, image_path_or_tensor, device='cuda'):
    """
    Compute 512-dimensional embedding for a query image
    
    Args:
        model: Trained ReID model
        image_path_or_tensor: Path to image or tensor
        device: Device to run on
    
    Returns:
        Normalized 512-dim embedding vector
    """
    model.eval()
    
    if isinstance(image_path_or_tensor, str):
        image = Image.open(image_path_or_tensor).convert('RGB')
        image_tensor = reid_transform(image).unsqueeze(0).to(device)
    else:
        image_tensor = image_path_or_tensor.to(device)
    
    with torch.no_grad():
        embedding = model(image_tensor, return_embedding=True)
        # L2 normalize
        embedding = F.normalize(embedding, p=2, dim=1)
    
    return embedding.cpu().numpy()[0]

def average_embeddings(track_embeddings, alpha=0.6):
    """
    Compute exponential moving average of track embeddings
    
    Args:
        track_embeddings: List of embeddings for a track
        alpha: EMA coefficient (0.6 = 60% old, 40% new)
    
    Returns:
        Averaged embedding
    """
    if not track_embeddings:
        return None
    
    if len(track_embeddings) == 1:
        return track_embeddings[0]
    
    # Start with first embedding
    avg_embedding = track_embeddings[0].copy()
    
    # Apply EMA to subsequent embeddings
    for embedding in track_embeddings[1:]:
        avg_embedding = alpha * avg_embedding + (1 - alpha) * embedding
    
    # Normalize
    norm = np.linalg.norm(avg_embedding)
    if norm > 0:
        avg_embedding = avg_embedding / norm
    
    return avg_embedding

def cosine_similarity(a, b):
    """
    Compute cosine similarity between two embeddings
    
    Args:
        a: First embedding vector
        b: Second embedding vector
    
    Returns:
        Cosine similarity score (0-1)
    """
    if a is None or b is None:
        return 0.0
    
    # Ensure they're numpy arrays
    a = np.array(a).flatten()
    b = np.array(b).flatten()
    
    # Normalize
    a_norm = np.linalg.norm(a)
    b_norm = np.linalg.norm(b)
    
    if a_norm == 0 or b_norm == 0:
        return 0.0
    
    # Cosine similarity
    similarity = np.dot(a, b) / (a_norm * b_norm)
    
    # Convert from [-1, 1] to [0, 1] for easier interpretation
    return (similarity + 1) / 2

def augment_query_image(image_path, augment_type='all'):
    """
    Apply augmentations to query image for robustness
    
    Args:
        image_path: Path to query image
        augment_type: Type of augmentation ('blur', 'brightness', 'contrast', 'rotation', 'all')
    
    Returns:
        List of augmented images
    """
    image = cv2.imread(image_path)
    if image is None:
        return []
    
    augmented = []
    
    if augment_type in ['blur', 'all']:
        # Gaussian blur
        blurred = cv2.GaussianBlur(image, (5, 5), 0)
        augmented.append(blurred)
    
    if augment_type in ['brightness', 'all']:
        # Brightness adjustment
        bright = cv2.convertScaleAbs(image, alpha=1.2, beta=30)
        augmented.append(bright)
        dark = cv2.convertScaleAbs(image, alpha=0.8, beta=-30)
        augmented.append(dark)
    
    if augment_type in ['contrast', 'all']:
        # Contrast adjustment
        high_contrast = cv2.convertScaleAbs(image, alpha=1.5, beta=0)
        augmented.append(high_contrast)
        low_contrast = cv2.convertScaleAbs(image, alpha=0.7, beta=0)
        augmented.append(low_contrast)
    
    if augment_type in ['rotation', 'all']:
        # Rotation
        h, w = image.shape[:2]
        center = (w // 2, h // 2)
        M = cv2.getRotationMatrix2D(center, 5, 1.0)
        rotated = cv2.warpAffine(image, M, (w, h))
        augmented.append(rotated)
    
    if augment_type in ['scale', 'all']:
        # Scale
        scaled_up = cv2.resize(image, None, fx=1.1, fy=1.1)
        scaled_down = cv2.resize(image, None, fx=0.9, fy=0.9)
        augmented.append(scaled_up)
        augmented.append(scaled_down)
    
    if augment_type in ['noise', 'all']:
        # Add noise (CCTV simulation)
        noise = np.random.randint(0, 50, image.shape, dtype=np.uint8)
        noisy = cv2.add(image, noise)
        augmented.append(noisy)
    
    return augmented

def compute_roc_curve(y_true, y_scores):
    """
    Compute ROC curve and suggest optimal threshold
    
    Args:
        y_true: True labels (0 or 1)
        y_scores: Similarity scores
    
    Returns:
        fpr, tpr, thresholds, optimal_threshold, auc_score
    """
    fpr, tpr, thresholds = roc_curve(y_true, y_scores)
    auc_score = auc(fpr, tpr)
    
    # Find optimal threshold (Youden's J statistic)
    optimal_idx = np.argmax(tpr - fpr)
    optimal_threshold = thresholds[optimal_idx]
    
    return fpr, tpr, thresholds, optimal_threshold, auc_score

def plot_roc_curve(fpr, tpr, auc_score, save_path='roc_curve.png'):
    """Plot and save ROC curve"""
    plt.figure(figsize=(8, 6))
    plt.plot(fpr, tpr, label=f'ROC Curve (AUC = {auc_score:.3f})')
    plt.plot([0, 1], [0, 1], 'k--', label='Random')
    plt.xlabel('False Positive Rate')
    plt.ylabel('True Positive Rate')
    plt.title('ROC Curve')
    plt.legend()
    plt.grid(True)
    plt.savefig(save_path)
    plt.close()
    print(f"ROC curve saved to {save_path}")

def calibrate_threshold(validation_data, model, device='cuda'):
    """
    Calibrate similarity threshold on validation set
    
    Args:
        validation_data: List of (query_embedding, track_embeddings, label) tuples
        model: ReID model
        device: Device
    
    Returns:
        Optimal threshold, ROC metrics
    """
    y_true = []
    y_scores = []
    
    print("Calibrating threshold on validation set...")
    for query_emb, track_embs, label in validation_data:
        # Average track embeddings
        avg_track_emb = average_embeddings(track_embs) if track_embs else None
        
        if avg_track_emb is not None:
            similarity = cosine_similarity(query_emb, avg_track_emb)
            y_scores.append(similarity)
            y_true.append(label)
    
    if len(y_true) == 0:
        print("⚠️  No validation data provided")
        return 0.78, None
    
    # Compute ROC
    fpr, tpr, thresholds, optimal_threshold, auc_score = compute_roc_curve(y_true, y_scores)
    
    print(f"✅ Threshold calibration complete:")
    print(f"   Optimal threshold: {optimal_threshold:.3f}")
    print(f"   AUC: {auc_score:.3f}")
    
    # Plot ROC curve
    plot_roc_curve(fpr, tpr, auc_score)
    
    return optimal_threshold, {
        'fpr': fpr,
        'tpr': tpr,
        'thresholds': thresholds,
        'auc': auc_score
    }




