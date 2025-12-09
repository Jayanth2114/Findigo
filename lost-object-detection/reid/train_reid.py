"""
ReID Model Training with ResNet50 + Triplet Loss
Trains a person/object re-identification model for matching query objects
"""
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader, Dataset
from torchvision import transforms, models
import os
from PIL import Image
from tqdm import tqdm
import numpy as np
from pytorch_metric_learning import losses, miners

class ReIDDataset(Dataset):
    """Dataset for ReID training - expects folder structure: train/<instance_id>/images"""
    def __init__(self, root_dir, transform=None):
        self.root_dir = root_dir
        self.transform = transform
        self.images = []
        self.labels = []
        self.instance_to_label = {}
        
        # Load images from instance folders
        instance_folders = [d for d in os.listdir(root_dir) if os.path.isdir(os.path.join(root_dir, d))]
        for idx, instance_id in enumerate(sorted(instance_folders)):
            self.instance_to_label[instance_id] = idx
            instance_path = os.path.join(root_dir, instance_id)
            for img_file in os.listdir(instance_path):
                if img_file.lower().endswith(('.jpg', '.jpeg', '.png')):
                    self.images.append(os.path.join(instance_path, img_file))
                    self.labels.append(idx)
    
    def __len__(self):
        return len(self.images)
    
    def __getitem__(self, idx):
        img_path = self.images[idx]
        label = self.labels[idx]
        
        image = Image.open(img_path).convert('RGB')
        if self.transform:
            image = self.transform(image)
        
        return image, label

class ResNet50ReID(nn.Module):
    """ResNet50 backbone with 512-dim embedding"""
    def __init__(self, num_classes=None, embedding_dim=512):
        super(ResNet50ReID, self).__init__()
        # Load pretrained ResNet50
        resnet = models.resnet50(pretrained=True)
        
        # Remove final FC layer
        self.backbone = nn.Sequential(*list(resnet.children())[:-1])
        
        # Add custom embedding layer
        self.embedding = nn.Sequential(
            nn.Linear(2048, embedding_dim),
            nn.BatchNorm1d(embedding_dim),
            nn.ReLU(),
            nn.Dropout(0.5)
        )
        
        # Optional classification head (not used for inference, but helps training)
        if num_classes:
            self.classifier = nn.Linear(embedding_dim, num_classes)
        else:
            self.classifier = None
    
    def forward(self, x, return_embedding=True):
        # Extract features
        x = self.backbone(x)
        x = x.view(x.size(0), -1)  # Flatten
        
        # Get embedding
        embedding = self.embedding(x)
        embedding = nn.functional.normalize(embedding, p=2, dim=1)  # L2 normalize
        
        if return_embedding:
            return embedding
        
        if self.classifier:
            return self.classifier(embedding)
        return embedding

def get_augmentations():
    """Strong augmentations for ReID training"""
    return transforms.Compose([
        transforms.Resize((256, 128)),  # ReID standard size
        transforms.RandomHorizontalFlip(p=0.5),
        transforms.ColorJitter(brightness=0.3, contrast=0.3, saturation=0.3, hue=0.1),
        transforms.RandomRotation(10),
        transforms.RandomAffine(degrees=0, translate=(0.1, 0.1)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])

def train_reid(train_dir='../datasets/reid/train', 
               val_dir='../datasets/reid/val',
               epochs=30,
               batch_size=32,
               learning_rate=1e-4,
               embedding_dim=512,
               device='cuda' if torch.cuda.is_available() else 'cpu'):
    """Train ReID model"""
    
    print(f"Using device: {device}")
    
    # Datasets
    train_dataset = ReIDDataset(train_dir, transform=get_augmentations())
    val_dataset = ReIDDataset(val_dir, transform=transforms.Compose([
        transforms.Resize((256, 128)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ]))
    
    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True, num_workers=4)
    val_loader = DataLoader(val_dataset, batch_size=batch_size, shuffle=False, num_workers=4)
    
    num_classes = len(train_dataset.instance_to_label)
    print(f"Number of unique instances: {num_classes}")
    
    # Model
    model = ResNet50ReID(num_classes=num_classes, embedding_dim=embedding_dim).to(device)
    
    # Loss and miner for hard triplet mining
    triplet_loss = losses.TripletMarginLoss(margin=0.3)
    miner = miners.TripletMarginMiner(margin=0.3, type_of_triplets='hard')
    
    # Optimizer
    optimizer = optim.Adam(model.parameters(), lr=learning_rate, weight_decay=5e-4)
    scheduler = optim.lr_scheduler.StepLR(optimizer, step_size=10, gamma=0.1)
    
    # Training loop
    best_val_loss = float('inf')
    
    for epoch in range(epochs):
        model.train()
        train_loss = 0
        
        pbar = tqdm(train_loader, desc=f'Epoch {epoch+1}/{epochs}')
        for images, labels in pbar:
            images = images.to(device)
            labels = labels.to(device)
            
            optimizer.zero_grad()
            
            # Get embeddings
            embeddings = model(images, return_embedding=True)
            
            # Hard triplet mining
            triplets = miner(embeddings, labels)
            
            # Compute loss
            loss = triplet_loss(embeddings, labels, triplets)
            
            loss.backward()
            optimizer.step()
            
            train_loss += loss.item()
            pbar.set_postfix({'loss': loss.item()})
        
        scheduler.step()
        avg_train_loss = train_loss / len(train_loader)
        
        # Validation
        model.eval()
        val_loss = 0
        with torch.no_grad():
            for images, labels in val_loader:
                images = images.to(device)
                labels = labels.to(device)
                embeddings = model(images, return_embedding=True)
                triplets = miner(embeddings, labels)
                loss = triplet_loss(embeddings, labels, triplets)
                val_loss += loss.item()
        
        avg_val_loss = val_loss / len(val_loader)
        print(f'Epoch {epoch+1}: Train Loss: {avg_train_loss:.4f}, Val Loss: {avg_val_loss:.4f}')
        
        # Save best model
        if avg_val_loss < best_val_loss:
            best_val_loss = avg_val_loss
            torch.save({
                'model_state_dict': model.state_dict(),
                'embedding_dim': embedding_dim,
                'num_classes': num_classes
            }, 'reid_model.pth')
            print(f'✅ Saved best model (val_loss: {avg_val_loss:.4f})')
    
    print(f"\n✅ Training completed! Best validation loss: {best_val_loss:.4f}")
    print(f"Model saved to: reid_model.pth")
    return model

if __name__ == '__main__':
    print("="*50)
    print("ReID Model Training (ResNet50 + Triplet Loss)")
    print("="*50)
    print("\nMake sure you have:")
    print("1. Prepared dataset in datasets/reid/train/ and datasets/reid/val/")
    print("2. Each instance in its own folder with images")
    print("3. Installed all requirements")
    print("\nStarting training...\n")
    
    try:
        model = train_reid(epochs=30, learning_rate=1e-4)
        print("\n✅ Training completed successfully!")
    except Exception as e:
        print(f"\n❌ Training failed: {e}")
        import traceback
        traceback.print_exc()




