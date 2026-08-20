from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from models import Item, ImageAnalysis
from schemas import ItemCreate, ItemResponse, ImageAnalysisResponse, BulkUploadResponse
from services.llava import llava_service
from services.ebay_api import ebay_service
from PIL import Image
import os
import uuid
import aiofiles

router = APIRouter()

UPLOAD_DIR = "data/images"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/analyze", response_model=ImageAnalysisResponse)
async def analyze_image(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """Upload and analyze a collectible image"""
    
    # Save uploaded image
    file_ext = file.filename.split(".")[-1] if "." in file.filename else "jpg"
    filename = f"{uuid.uuid4()}.{file_ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)
    
    async with aiofiles.open(filepath, 'wb') as f:
        content = await file.read()
        await f.write(content)
    
    # Open image for analysis
    image = Image.open(filepath)
    
    # Analyze with LLaVA
    analysis = await llava_service.analyze_collectible(image)
    
    # Get price estimate
    ebay_query = llava_service.generate_ebay_query(analysis)
    price_estimate = await ebay_service.get_sold_prices(
        ebay_query, 
        category=analysis.get("category")
    )
    
    # Save analysis record
    db_analysis = ImageAnalysis(
        image_path=filepath,
        raw_response=str(analysis),
        parsed_data=analysis,
        confidence=analysis.get("confidence", 0)
    )
    db.add(db_analysis)
    db.commit()
    
    return ImageAnalysisResponse(
        detected_item=analysis,
        price_estimate=price_estimate,
        image_url=f"/api/images/{filename}"
    )

@router.post("/analyze-and-create", response_model=ItemResponse)
async def analyze_and_create_item(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """Analyze image and automatically create inventory item"""
    
    # Save uploaded image
    file_ext = file.filename.split(".")[-1] if "." in file.filename else "jpg"
    filename = f"{uuid.uuid4()}.{file_ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)
    
    async with aiofiles.open(filepath, 'wb') as f:
        content = await file.read()
        await f.write(content)
    
    # Open image for analysis
    image = Image.open(filepath)
    
    # Analyze with LLaVA
    analysis = await llava_service.analyze_collectible(image)
    
    # Get price estimate
    ebay_query = llava_service.generate_ebay_query(analysis)
    price_estimate = await ebay_service.get_sold_prices(
        ebay_query,
        category=analysis.get("category")
    )
    
    # Create item from analysis
    item = Item(
        name=analysis.get("name", "Unknown Item"),
        category=analysis.get("category", "other"),
        condition=analysis.get("condition", "good"),
        year=int(analysis["year"]) if analysis.get("year") else None,
        publisher=analysis.get("publisher"),
        issue_number=analysis.get("issue_number"),
        description=analysis.get("condition_notes", ""),
        estimated_value=price_estimate.get("average_price"),
        image_url=f"/api/images/{filename}",
        ai_analysis=analysis,
        ebay_query=ebay_query,
        last_sold_price=price_estimate.get("average_price"),
        price_source=price_estimate.get("source", "unknown")
    )
    
    db.add(item)
    db.commit()
    db.refresh(item)
    
    return item

@router.post("/bulk-analyze", response_model=BulkUploadResponse)
async def bulk_analyze_images(
    files: List[UploadFile] = File(...),
    db: Session = Depends(get_db)
):
    """Bulk upload and analyze multiple images"""
    items_created = []
    errors = []
    
    for file in files:
        try:
            # Save uploaded image
            file_ext = file.filename.split(".")[-1] if "." in file.filename else "jpg"
            filename = f"{uuid.uuid4()}.{file_ext}"
            filepath = os.path.join(UPLOAD_DIR, filename)
            
            async with aiofiles.open(filepath, 'wb') as f:
                content = await file.read()
                await f.write(content)
            
            # Open image for analysis
            image = Image.open(filepath)
            
            # Analyze with LLaVA
            analysis = await llava_service.analyze_collectible(image)
            
            # Get price estimate
            ebay_query = llava_service.generate_ebay_query(analysis)
            price_estimate = await ebay_service.get_sold_prices(
                ebay_query,
                category=analysis.get("category")
            )
            
            # Create item
            item = Item(
                name=analysis.get("name", "Unknown Item"),
                category=analysis.get("category", "other"),
                condition=analysis.get("condition", "good"),
                year=int(analysis["year"]) if analysis.get("year") else None,
                publisher=analysis.get("publisher"),
                issue_number=analysis.get("issue_number"),
                description=analysis.get("condition_notes", ""),
                estimated_value=price_estimate.get("average_price"),
                image_url=f"/api/images/{filename}",
                ai_analysis=analysis,
                ebay_query=ebay_query,
                last_sold_price=price_estimate.get("average_price"),
                price_source=price_estimate.get("source", "unknown")
            )
            
            db.add(item)
            db.commit()
            db.refresh(item)
            items_created.append(item)
            
        except Exception as e:
            errors.append(f"{file.filename}: {str(e)}")
            db.rollback()
    
    return BulkUploadResponse(
        total_images=len(files),
        processed=len(items_created),
        items_created=items_created,
        errors=errors
    )

@router.get("/{filename}")
async def get_image(filename: str):
    """Get an uploaded image"""
    filepath = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="Image not found")
    return FileResponse(filepath)
