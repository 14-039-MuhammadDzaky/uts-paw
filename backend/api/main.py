from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from api.database import get_db
from api import models, schemas

app = FastAPI(
    title="UTS PAW API",
    description="REST API Katalog/Koleksi UTS dengan FastAPI & PostgreSQL",
    version="1.0.0",
)

# Izinkan akses dari Frontend React (Vite)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"message": "API UTS PAW berjalan dengan baik"}


# ==================== ENDPOINT CATEGORIES ====================
@app.get("/categories", response_model=List[schemas.CategoryResponse], tags=["Categories"])
def get_categories(db: Session = Depends(get_db)):
    return db.query(models.Category).all()


@app.post(
    "/categories",
    response_model=schemas.CategoryResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Categories"],
)
def create_category(category: schemas.CategoryCreate, db: Session = Depends(get_db)):
    existing = (
        db.query(models.Category)
        .filter(
            (models.Category.name == category.name)
            | (models.Category.slug == category.slug)
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Nama atau slug kategori sudah digunakan",
        )

    new_category = models.Category(**category.model_dump())
    db.add(new_category)
    db.commit()
    db.refresh(new_category)
    return new_category


# ==================== ENDPOINT ITEMS ====================
@app.get("/items", response_model=List[schemas.ItemResponse], tags=["Items"])
def get_items(category_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(models.Item)
    if category_id is not None:
        query = query.filter(models.Item.category_id == category_id)
    return query.order_by(models.Item.id.asc()).all()


@app.get("/items/{item_id}", response_model=schemas.ItemResponse, tags=["Items"])
def get_item_by_id(item_id: int, db: Session = Depends(get_db)):
    item = db.query(models.Item).filter(models.Item.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item tidak ditemukan")
    return item


@app.post(
    "/items",
    response_model=schemas.ItemResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Items"],
)
def create_item(item: schemas.ItemCreate, db: Session = Depends(get_db)):
    category = (
        db.query(models.Category)
        .filter(models.Category.id == item.category_id)
        .first()
    )
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Kategori dengan ID {item.category_id} tidak ditemukan",
        )

    new_item = models.Item(**item.model_dump())
    db.add(new_item)
    db.commit()
    db.refresh(new_item)
    return new_item


@app.put("/items/{item_id}", response_model=schemas.ItemResponse, tags=["Items"])
def update_item(
    item_id: int, item_update: schemas.ItemUpdate, db: Session = Depends(get_db)
):
    db_item = db.query(models.Item).filter(models.Item.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Item tidak ditemukan")

    update_data = item_update.model_dump(exclude_unset=True)

    if "category_id" in update_data:
        category = (
            db.query(models.Category)
            .filter(models.Category.id == update_data["category_id"])
            .first()
        )
        if not category:
            raise HTTPException(
                status_code=404,
                detail=f"Kategori dengan ID {update_data['category_id']} tidak ditemukan",
            )

    for key, value in update_data.items():
        setattr(db_item, key, value)

    db.commit()
    db.refresh(db_item)
    return db_item


@app.delete("/items/{item_id}", status_code=status.HTTP_200_OK, tags=["Items"])
def delete_item(item_id: int, db: Session = Depends(get_db)):
    db_item = db.query(models.Item).filter(models.Item.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Item tidak ditemukan")

    db.delete(db_item)
    db.commit()
    return {"message": f"Item dengan ID {item_id} berhasil dihapus"}