from datetime import datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, Field


# --- SCHEMA CATEGORY ---
class CategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    slug: str = Field(..., min_length=1, max_length=120)
    description: Optional[str] = None


class CategoryCreate(CategoryBase):
    pass


class CategoryResponse(CategoryBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# --- SCHEMA ITEM ---
class ItemBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=150)
    description: Optional[str] = None
    creator: Optional[str] = Field(None, max_length=120)
    release_year: Optional[int] = None
    price: Decimal = Field(default=Decimal("0.00"), ge=0)
    stock: int = Field(default=1, ge=0)
    image_url: Optional[str] = Field(None, max_length=255)
    category_id: int


class ItemCreate(ItemBase):
    pass


class ItemUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=150)
    description: Optional[str] = None
    creator: Optional[str] = Field(None, max_length=120)
    release_year: Optional[int] = None
    price: Optional[Decimal] = Field(None, ge=0)
    stock: Optional[int] = Field(None, ge=0)
    image_url: Optional[str] = Field(None, max_length=255)
    category_id: Optional[int] = None


class ItemResponse(ItemBase):
    id: int
    created_at: datetime
    updated_at: datetime
    category: Optional[CategoryResponse] = None

    class Config:
        from_attributes = True


# --- SCHEMA AI SARAN TUGAS ---
class SaranTugasIn(BaseModel):
    judul: str = Field(..., min_length=3, max_length=150)
    deskripsi: Optional[str] = Field(default="", max_length=2000)
    daftar_kategori: list[str] = Field(default_factory=list)


class SaranTugasOut(BaseModel):
    kategori_saran: str
    ringkasan_deskripsi: str
    keyakinan: float = Field(..., ge=0.0, le=1.0)