from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, JSON, Boolean, Enum
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from database import Base

class CategoryEnum(str, enum.Enum):
    COMICS = "comics"
    ACTION_FIGURE = "action_figure"
    TRADING_CARD = "trading_card"
    SPORTS_CARD = "sports_card"
    TECHNOLOGY = "technology"
    VIDEO_GAME = "video_game"
    OTHER = "other"

class ConditionEnum(str, enum.Enum):
    MINT = "mint"
    NEAR_MINT = "near_mint"
    VERY_FINE = "very_fine"
    FINE = "fine"
    VERY_GOOD = "very_good"
    GOOD = "good"
    POOR = "poor"

class Item(Base):
    __tablename__ = "items"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    category = Column(Enum(CategoryEnum), index=True)
    condition = Column(Enum(ConditionEnum))
    year = Column(Integer, nullable=True)
    publisher = Column(String, nullable=True)
    issue_number = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    
    # Pricing
    estimated_value = Column(Float, nullable=True)
    asking_price = Column(Float, nullable=True)
    last_sold_price = Column(Float, nullable=True)
    price_source = Column(String, nullable=True)
    
    # Metadata
    image_url = Column(String, nullable=True)
    ai_analysis = Column(JSON, nullable=True)
    ebay_query = Column(String, nullable=True)
    
    # Lot management
    lot_id = Column(Integer, ForeignKey("lots.id"), nullable=True)
    in_lot = Column(Boolean, default=False)
    
    # Status
    is_for_sale = Column(Boolean, default=True)
    is_sold = Column(Boolean, default=False)
    sold_price = Column(Float, nullable=True)
    sold_date = Column(DateTime, nullable=True)
    sold_to = Column(String, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    lot = relationship("Lot", back_populates="items")

class Lot(Base):
    __tablename__ = "lots"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    description = Column(Text, nullable=True)
    
    # Pricing
    individual_total = Column(Float, nullable=True)
    lot_price = Column(Float, nullable=True)
    discount_percent = Column(Float, nullable=True)
    
    # Status
    is_for_sale = Column(Boolean, default=True)
    is_sold = Column(Boolean, default=False)
    sold_price = Column(Float, nullable=True)
    sold_date = Column(DateTime, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    items = relationship("Item", back_populates="lot")

class PriceHistory(Base):
    __tablename__ = "price_history"

    id = Column(Integer, primary_key=True, index=True)
    item_id = Column(Integer, ForeignKey("items.id"), index=True)
    price = Column(Float)
    source = Column(String)
    query = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)

class ImageAnalysis(Base):
    __tablename__ = "image_analyses"

    id = Column(Integer, primary_key=True, index=True)
    item_id = Column(Integer, ForeignKey("items.id"), nullable=True)
    image_path = Column(String)
    raw_response = Column(Text)
    parsed_data = Column(JSON)
    confidence = Column(Float)
    created_at = Column(DateTime, default=datetime.utcnow)
