from sqlalchemy import Column, String, Boolean, DateTime, Integer, ForeignKey
from sqlalchemy.dialects.postgresql import UUID, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.session import Base


class Recipe(Base):
    __tablename__ = "recipes"

    id = Column(UUID(as_uuid=True), primary_key=True)
    organization_id = Column(UUID(as_uuid=True), ForeignKey("organizations.id", ondelete="RESTRICT"), nullable=False)
    location_id = Column(UUID(as_uuid=True), ForeignKey("locations.id", ondelete="RESTRICT"), nullable=True)
    name = Column(String(255), nullable=False)
    description = Column(String(2000), nullable=True)
    ingredients = Column(JSON, nullable=False)
    instructions = Column(JSON, nullable=False)
    servings = Column(Integer, default=1, nullable=False)
    prep_time = Column(Integer, nullable=True)
    cook_time = Column(Integer, nullable=True)
    difficulty = Column(String(20), nullable=True)
    tags = Column(JSON, default=list, nullable=False)
    is_shared = Column(Boolean, default=False, nullable=False)
    version = Column(Integer, default=1, nullable=False)
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    organization = relationship("Organization", back_populates="recipes")
    location = relationship("Location", back_populates="recipes")
    creator = relationship("User", foreign_keys=[created_by], backref="created_recipes")
