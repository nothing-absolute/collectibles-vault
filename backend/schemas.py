from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from enum import Enum

class CategoryEnum(str, Enum):
    COMICS = "comics"
    ACTION_FIGURE = "action_figure"
    TRADING_CARD = "trading_card"
    SPORTS_CARD = "sports_card"
    TECHNOLOGY = "technology"
    VIDEO_GAME = "video_game"
    OTHER = "other"

class ConditionEnum(str, Enum):
    MINT = "mint"
    NEAR_MINT = "near_mint"
    VERY_FINE = "very_fine"
    FINE = "fine"
    VERY_GOOD = "very_good"
    GOOD = "good"
    POOR = "poor"

class ItemBase(BaseModel):
    name: str
    category: CategoryEnum
    condition: ConditionEnum
    year: Optional[int] = None
    publisher: Optional[str] = None
    issue_number: Optional[str] = None
    description: Optional[str] = None
    estimated_value: Optional[float] = None
    asking_price: Optional[float] = None

class ItemCreate(ItemBase):
    pass

class ItemUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[CategoryEnum] = None
    condition: Optional[ConditionEnum] = None
    year: Optional[int] = None
    publisher: Optional[str] = None
    issue_number: Optional[str] = None
    description: Optional[str] = None
    estimated_value: Optional[float] = None
    asking_price: Optional[float] = None
    is_for_sale: Optional[bool] = None
    is_sold: Optional[bool] = None
    sold_price: Optional[float] = None
    lot_id: Optional[int] = None

class ItemResponse(ItemBase):
    id: int
    image_url: Optional[str] = None
    ai_analysis: Optional[dict] = None
    ebay_query: Optional[str] = None
    lot_id: Optional[int] = None
    in_lot: bool = False
    is_for_sale: bool = True
    is_sold: bool = False
    sold_price: Optional[float] = None
    sold_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class LotBase(BaseModel):
    name: str
    description: Optional[str] = None
    lot_price: Optional[float] = None

class LotCreate(LotBase):
    item_ids: List[int] = []

class LotResponse(LotBase):
    id: int
    individual_total: Optional[float] = None
    discount_percent: Optional[float] = None
    is_for_sale: bool = True
    is_sold: bool = False
    items: List[ItemResponse] = []
    created_at: datetime

    class Config:
        from_attributes = True

class ImageAnalysisResponse(BaseModel):
    item_id: Optional[int] = None
    detected_item: dict
    price_estimate: Optional[dict] = None
    image_url: str

class PriceEstimate(BaseModel):
    query: str
    average_price: float
    min_price: float
    max_price: float
    sold_count: int
    recent_sales: List[dict]

class BulkUploadResponse(BaseModel):
    total_images: int
    processed: int
    items_created: List[ItemResponse]
    errors: List[str]
